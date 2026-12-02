import { useEffect, useReducer } from "react";
import type { CallScript, Outcome, Speaker, Stage } from "../data/calls";
import { openCallStream } from "../lib/mockServer";
import { parseSSE } from "../lib/sse";

export type Utterance = { id: number; speaker: Speaker; text: string; sentiment: number | null };

export type CallState = {
  utterances: Utterance[];
  checks: string[];
  stages: Stage[];
  outcome: Outcome;
  note: string | null;
  startedAt: number;
  endedAt: number | null;
};

type Action =
  | { type: "reset" }
  | { type: "utterance"; id: number; speaker: Speaker; sentiment: number | null }
  | { type: "token"; id: number; text: string }
  | { type: "compliance"; label: string }
  | { type: "stage"; stage: Stage }
  | { type: "end"; outcome: Exclude<Outcome, "in-progress">; note: string };

const initial = (): CallState => ({
  utterances: [],
  checks: [],
  stages: [],
  outcome: "in-progress",
  note: null,
  startedAt: Date.now(),
  endedAt: null,
});

function reducer(state: CallState, action: Action): CallState {
  switch (action.type) {
    case "reset":
      return initial();
    case "utterance":
      return {
        ...state,
        utterances: [
          ...state.utterances,
          { id: action.id, speaker: action.speaker, text: "", sentiment: action.sentiment },
        ],
      };
    case "token":
      return {
        ...state,
        utterances: state.utterances.map((u) =>
          u.id === action.id ? { ...u, text: u.text + action.text } : u,
        ),
      };
    case "compliance":
      return { ...state, checks: [...state.checks, action.label] };
    case "stage":
      return state.stages.includes(action.stage)
        ? state
        : { ...state, stages: [...state.stages, action.stage] };
    case "end":
      return { ...state, outcome: action.outcome, note: action.note, endedAt: Date.now() };
  }
}

/** Subscribes to one call's event stream and folds the SSE messages into UI state. */
export function useCallStream(call: CallScript, runKey: number, speed = 1): CallState {
  const [state, dispatch] = useReducer(reducer, undefined, initial);

  useEffect(() => {
    const controller = new AbortController();
    const stream = openCallStream(call, speed);
    dispatch({ type: "reset" });

    (async () => {
      for await (const message of parseSSE(stream, controller.signal)) {
        const data = JSON.parse(message.data);
        dispatch({ type: message.event, ...data } as Action);
      }
    })().catch(() => {
      /* stream cancelled on unmount or call switch */
    });

    return () => {
      controller.abort();
      stream.cancel().catch(() => {});
    };
  }, [call, runKey, speed]);

  return state;
}
