import React, { useEffect, useReducer, useState } from "react";
import { createRoot } from "react-dom/client";
import { bank, review, coach } from "./coach.js";

const init = {
  index: 0,
  answer: "",
  elapsed: 0,
  running: false,
  feedback: "",
  follow: "",
  busy: false,
};
function reducer(s, a) {
  if (a.tick) return s.running ? { ...s, elapsed: s.elapsed + 1 } : s;
  if (a.reset) return { ...init, index: a.index };
  return { ...s, ...a };
}
const time = (t) =>
  [Math.floor(t / 60), t % 60].map((n) => String(n).padStart(2, "0")).join(":");
function App() {
  const [s, send] = useReducer(reducer, init);
  const [history, setHistory] = useState(() =>
    JSON.parse(localStorage.getItem("io-practice") || "[]")
  );
  const [track, prompt, keys, follow] = bank[s.index],
    question = s.follow || prompt;
  const list = bank
    .map((r, i) => (r[0] === track ? i : -1))
    .filter((i) => i >= 0);
  const [ai, status] = useState("Checking device");
  useEffect(() => {
    globalThis.LanguageModel?.availability?.()
      .then(status)
      .catch(() => status("unavailable"));
    if (!globalThis.LanguageModel) status("unavailable");
    const id = setInterval(() => send({ tick: true }), 1000);
    return () => clearInterval(id);
  }, []);
  async function finish(useAI) {
    send({ busy: true, running: false });
    const { hit, miss } = review(s.answer, keys);
    let text =
      "Checklist · Topic mentions only, not a correctness grade.\nMentioned — " +
      (hit.join(", ") || "none") +
      "\nReview — " +
      (miss.join(", ") || "explain a failure case and trade-offs") +
      "\n\n" +
      follow;
    if (useAI)
      try {
        text =
          "On-device AI review\n" + (await coach(question, s.answer, keys));
      } catch {
        text = "AI could not start. " + text;
      }
    const item = {
      question,
      answer: s.answer,
      text,
      elapsed: s.elapsed,
      track,
      date: new Date().toLocaleString(),
    };
    const next = [item, ...history].slice(0, 50);
    setHistory(next);
    try {
      localStorage.setItem("io-practice", JSON.stringify(next));
    } catch {
      text += "\nHistory storage full. Review saved for this session only.";
    }
    send({ feedback: text, busy: false });
  }
  function jump(index) {
    send({ reset: true, index });
  }
  return (
    <>
      <div className="line">
        <h1>Interview studio</h1>
        <span className="tag">{history.length} saved rounds</span>
      </div>
      <div className="row">
        {[...new Set(bank.map((r) => r[0]))].map((t) => (
          <button
            disabled={s.busy}
            className={track === t ? "primary" : ""}
            key={t}
            onClick={() => jump(bank.findIndex((r) => r[0] === t))}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="grid" style={{ gridTemplateColumns: "2fr 1fr" }}>
        <div>
          <div className="hero">
            <div className="line">
              <small>
                {track.toUpperCase()} /{" "}
                {s.follow
                  ? "FOLLOW-UP"
                  : "QUESTION " +
                    (list.indexOf(s.index) + 1) +
                    " OF " +
                    list.length}
              </small>
              <button
                disabled={s.busy}
                onClick={() => send({ running: !s.running })}
              >
                {time(s.elapsed)} · {s.running ? "Pause" : "Start timer"}
              </button>
            </div>
            <h2 style={{ fontSize: 25, lineHeight: 1.4 }}>{question}</h2>
          </div>
          <section>
            <div className="line">
              <h2>Your answer</h2>
              <span className="muted">
                {s.answer.trim().split(/\s+/).filter(Boolean).length} words
              </span>
            </div>
            <textarea
              aria-label="Your answer"
              style={{ fontFamily: "monospace", minHeight: 235 }}
              disabled={s.busy}
              value={s.answer}
              maxLength={8000}
              onChange={(e) => send({ answer: e.target.value, feedback: "" })}
              placeholder="Explain your approach or write code here…"
            />
            <p>
              Answers and reviews stay in this browser as plain text. Omit
              confidential information.
            </p>
            <div className="row">
              <button
                className="primary"
                disabled={!s.answer.trim() || s.busy || ai === "unavailable"}
                onClick={() => finish(true)}
              >
                {s.busy
                  ? "Reviewing…"
                  : ai === "downloadable"
                  ? "Download AI & review"
                  : "AI review"}
              </button>
              <button
                disabled={s.busy || !s.answer.trim()}
                onClick={() => finish(false)}
              >
                Check concepts
              </button>
              <button
                disabled={s.busy}
                onClick={() =>
                  jump(list[(list.indexOf(s.index) + 1) % list.length])
                }
              >
                Next →
              </button>
            </div>
          </section>
          {s.feedback && (
            <section aria-live="polite">
              <h2>Feedback</h2>
              <pre>{s.feedback}</pre>
              {!s.follow && (
                <button
                  onClick={() =>
                    send({
                      follow:
                        s.feedback.startsWith("On-device") &&
                        s.feedback.trim().endsWith("?")
                          ? s.feedback.trim().split("\n").pop()
                          : follow,
                      answer: "",
                      elapsed: 0,
                      feedback: "",
                    })
                  }
                >
                  Practice follow-up
                </button>
              )}
            </section>
          )}
        </div>
        <aside>
          <section>
            <small>COACH</small>
            <h2>On-device AI</h2>
            <p>
              {ai === "unavailable"
                ? "This browser has no available language model. Use the concept checklist for keyword feedback."
                : "Model status · " + ai}
            </p>
            <details>
              <summary>Reveal discussion points</summary>
              <p>{keys.split(",").join(" · ").replaceAll("|", " / ")}</p>
            </details>
          </section>
          <section>
            <h2>Practice log</h2>
            {!history.length && (
              <p>Submit your first answer to compare attempts here.</p>
            )}
            {history.map((h, i) => (
              <details key={i}>
                <summary>
                  {h.track} · {time(h.elapsed)}
                  <br />
                  <span className="muted">{h.date}</span>
                </summary>
                <strong>{h.question}</strong>
                <pre>{h.answer}</pre>
                <pre>{h.text}</pre>
              </details>
            ))}
            {!!history.length && (
              <button
                onClick={() => {
                  if (confirm("Clear all saved rounds?")) {
                    localStorage.removeItem("io-practice");
                    setHistory([]);
                  }
                }}
              >
                Clear log
              </button>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
createRoot(document.getElementById("app")).render(<App />);
