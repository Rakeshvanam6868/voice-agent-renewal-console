# Policy Renewal Agent: live console (concept)

A concept operations console for an AI voice agent that handles insurance policy renewals, built as a proof of work for Desible.ai. It isn't affiliated with Desible.ai, and every customer, policy and number in it is made up.

## What it shows
- **Three calls streaming at once** (English, Hindi, Kannada), each with a live status: Live → Renewed / Escalated to human / Callback booked.
- **Live transcript:** words arrive token by token, as they would from a speech-to-text plus LLM pipeline.
- **Compliance checks** as the call meets them: AI disclosure, recording consent, identity verification, escalation rule.
- **Renewal journey funnel:** call placed → connected → intent captured → payment link sent → renewed.
- **Customer sentiment** per utterance, and **KPIs** that update when calls finish.

## How it works
- `src/lib/mockServer.ts` stands in for `GET /api/calls/:id/stream`. It emits real SSE frames (`utterance`, `token`, `compliance`, `stage`, `end`) and **splits frames at random byte offsets** to imitate real network chunking.
- `src/lib/sse.ts` is a proper SSE parser: it buffers partial chunks, handles multi-line `data:`, comments and CRLF. That's the part naive `split("\n\n")` implementations get wrong in production.
- `src/hooks/useCallStream.ts` folds the event stream into UI state with a reducer and cancels cleanly when you switch calls or unmount (AbortController + `stream.cancel()`).
- Swapping the mock for a real backend is one line: `openCallStream(call)` → `(await fetch(url)).body`.

## Run
```bash
npm install
npm run dev
```

Built with React 19, TypeScript and Vite. No UI library.
