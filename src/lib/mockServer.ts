import type { CallScript, Step } from "../data/calls";

const encoder = new TextEncoder();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function frame(event: string, data: unknown) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

/**
 * Stands in for `fetch("/api/calls/:id/stream")`. Emits the same SSE frames a voice
 * agent backend would: utterance start, word-by-word tokens, compliance checks,
 * funnel stage changes, and the final outcome. Frames are deliberately split at
 * random byte offsets so the client parser has to handle partial chunks.
 */
export function openCallStream(call: CallScript, speed = 1): ReadableStream<Uint8Array> {
  let cancelled = false;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = async (bytes: Uint8Array) => {
        const cut = Math.floor(Math.random() * bytes.length);
        controller.enqueue(bytes.slice(0, cut));
        await wait(5);
        controller.enqueue(bytes.slice(cut));
      };

      await send(encoder.encode(": connected\n\n"));
      for (const [index, step] of call.steps.entries()) {
        if (cancelled) return;
        await emitStep(step, index, send, speed, () => cancelled);
      }
      if (!cancelled) controller.close();
    },
    cancel() {
      cancelled = true;
    },
  });
}

async function emitStep(
  step: Step,
  index: number,
  send: (bytes: Uint8Array) => Promise<void>,
  speed: number,
  isCancelled: () => boolean,
) {
  if (step.kind === "say") {
    await send(frame("utterance", { id: index, speaker: step.speaker, sentiment: step.sentiment ?? null }));
    for (const word of step.text.split(" ")) {
      if (isCancelled()) return;
      await send(frame("token", { id: index, text: word + " " }));
      await wait((step.speaker === "agent" ? 55 : 80) / speed);
    }
    await wait(450 / speed);
  } else if (step.kind === "check") {
    await send(frame("compliance", { label: step.label }));
    await wait(250 / speed);
  } else if (step.kind === "stage") {
    await send(frame("stage", { stage: step.stage }));
  } else {
    await send(frame("end", { outcome: step.outcome, note: step.note }));
  }
}
