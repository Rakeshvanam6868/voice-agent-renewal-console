import { useEffect, useMemo, useRef, useState } from "react";
import { calls, type CallScript, type Outcome, type Stage } from "./data/calls";
import { useCallStream, type CallState } from "./hooks/useCallStream";

const STAGES: { key: Stage; label: string }[] = [
  { key: "placed", label: "Call placed" },
  { key: "connected", label: "Connected" },
  { key: "intent", label: "Intent captured" },
  { key: "link", label: "Payment link sent" },
  { key: "renewed", label: "Renewed" },
];

const OUTCOME_LABEL: Record<Outcome, string> = {
  "in-progress": "Live",
  renewed: "Renewed",
  escalated: "Escalated to human",
  callback: "Callback booked",
};

// Baseline for the day, before the three live calls on screen.
const BASELINE = { placed: 1284, connected: 1037, renewed: 412, escalated: 38 };

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export default function App() {
  const [runKey, setRunKey] = useState(0);
  const [selectedId, setSelectedId] = useState(calls[0]!.id);

  // One live stream per call, so the list shows every call's status at once.
  const states = [
    useCallStream(calls[0]!, runKey),
    useCallStream(calls[1]!, runKey),
    useCallStream(calls[2]!, runKey),
  ];
  const byId = new Map(calls.map((c, i) => [c.id, states[i]!]));
  const selected = calls.find((c) => c.id === selectedId)!;
  const selectedState = byId.get(selectedId)!;

  const kpis = useMemo(() => {
    const live = states.reduce(
      (acc, s) => ({
        placed: acc.placed + (s.stages.includes("placed") ? 1 : 0),
        connected: acc.connected + (s.stages.includes("connected") ? 1 : 0),
        renewed: acc.renewed + (s.outcome === "renewed" ? 1 : 0),
        escalated: acc.escalated + (s.outcome === "escalated" ? 1 : 0),
      }),
      { placed: 0, connected: 0, renewed: 0, escalated: 0 },
    );
    const t = {
      placed: BASELINE.placed + live.placed,
      connected: BASELINE.connected + live.connected,
      renewed: BASELINE.renewed + live.renewed,
      escalated: BASELINE.escalated + live.escalated,
    };
    return { ...t, rate: (t.renewed / t.connected) * 100 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [states.map((s) => `${s.stages.length}${s.outcome}`).join()]);

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>Policy Renewal Agent</h1>
          <p className="sub">Live operations console · Insurance renewals</p>
        </div>
        <button className="replay" onClick={() => setRunKey((k) => k + 1)}>
          Replay calls
        </button>
      </header>

      <section className="kpis" aria-label="Today">
        <Kpi label="Calls placed today" value={kpis.placed.toLocaleString("en-IN")} />
        <Kpi label="Connected" value={kpis.connected.toLocaleString("en-IN")} />
        <Kpi label="Renewals confirmed" value={kpis.renewed.toLocaleString("en-IN")} />
        <Kpi label="Renewal rate (connected)" value={kpis.rate.toFixed(1) + "%"} />
        <Kpi label="Escalated to humans" value={kpis.escalated.toLocaleString("en-IN")} />
      </section>

      <main className="grid">
        <nav className="panel calls" aria-label="Calls">
          <h2>Calls in progress</h2>
          <ul>
            {calls.map((call) => (
              <CallRow
                key={call.id}
                call={call}
                state={byId.get(call.id)!}
                active={call.id === selectedId}
                onSelect={() => setSelectedId(call.id)}
              />
            ))}
          </ul>
        </nav>

        <Transcript call={selected} state={selectedState} />

        <aside className="side">
          <section className="panel">
            <h2>Compliance checks</h2>
            {selectedState.checks.length === 0 ? (
              <p className="muted">Waiting for the first checkpoint…</p>
            ) : (
              <ul className="checks">
                {selectedState.checks.map((c) => (
                  <li key={c}>
                    <span className="tick" aria-hidden="true">✓</span>
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel">
            <h2>Renewal journey</h2>
            <ol className="funnel">
              {STAGES.map((s) => {
                const done = selectedState.stages.includes(s.key);
                return (
                  <li key={s.key} className={done ? "done" : ""}>
                    <span className="dot" aria-hidden="true" />
                    {s.label}
                    <span className="sr-only">{done ? " (done)" : " (pending)"}</span>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="panel">
            <h2>Policy</h2>
            <dl className="policy">
              <dt>Customer</dt>
              <dd>{selected.customer}</dd>
              <dt>Policy</dt>
              <dd>{selected.policy}</dd>
              <dt>Premium</dt>
              <dd>{inr(selected.premium)}</dd>
              <dt>Due in</dt>
              <dd>{selected.dueInDays} days</dd>
            </dl>
          </section>
        </aside>
      </main>

      <footer className="foot">
        Concept demo by Rakesh Vanam. Not affiliated with Desible.ai: customers, policies
        and numbers are made up. Events stream through a real SSE parser from a mock backend.
      </footer>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="kpi">
      <span className="kpi-value">{value}</span>
      <span className="kpi-label">{label}</span>
    </div>
  );
}

function CallRow({
  call,
  state,
  active,
  onSelect,
}: {
  call: CallScript;
  state: CallState;
  active: boolean;
  onSelect: () => void;
}) {
  const last = state.utterances.at(-1);
  return (
    <li>
      <button className={`call ${active ? "active" : ""}`} onClick={onSelect} aria-current={active}>
        <span className="call-head">
          <strong>{call.customer}</strong>
          <span className={`status ${state.outcome}`}>{OUTCOME_LABEL[state.outcome]}</span>
        </span>
        <span className="call-meta">
          {call.id} · {call.language} · {inr(call.premium)}
        </span>
        <span className="call-last">{last ? last.text || "…" : "Dialling…"}</span>
      </button>
    </li>
  );
}

function Transcript({ call, state }: { call: CallScript; state: CallState }) {
  const linesRef = useRef<HTMLDivElement>(null);
  const lastText = state.utterances.at(-1)?.text;

  // Keep the newest words in view by scrolling only the transcript box, never the page.
  useEffect(() => {
    const box = linesRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [state.utterances.length, lastText]);

  const sentiment = state.utterances
    .map((u) => u.sentiment)
    .filter((s): s is number => s !== null);

  return (
    <section className="panel transcript" aria-label={`Transcript for ${call.customer}`}>
      <div className="transcript-head">
        <h2>
          Live transcript <span className="muted">· {call.customer}</span>
        </h2>
        {state.outcome === "in-progress" ? (
          <span className="live">
            <span className="pulse" aria-hidden="true" /> Streaming
          </span>
        ) : (
          <span className={`status ${state.outcome}`}>{state.note}</span>
        )}
      </div>

      <div className="sentiment" aria-label="Customer sentiment over the call">
        {sentiment.map((s, i) => (
          <span
            key={i}
            className={s >= 0.3 ? "pos" : s <= -0.3 ? "neg" : "neu"}
            style={{ height: `${20 + Math.abs(s) * 60}%` }}
          />
        ))}
        <span className="sentiment-label">Customer sentiment</span>
      </div>

      <div className="lines" ref={linesRef} aria-live="polite">
        {state.utterances.map((u) => (
          <div key={u.id} className={`line ${u.speaker}`}>
            <span className="who">{u.speaker === "agent" ? "AI agent" : call.customer}</span>
            <p>{u.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
