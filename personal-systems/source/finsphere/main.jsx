import React, { useState, useMemo, useDeferredValue } from "react";
import { createRoot } from "react-dom/client";
import { openVault, usd, backup } from "../vault.js";
import { classify, rules, group, dedup } from "./ledger.js";

const name = "finsphere-v1";
const demo = [
  "Whole Foods",
  "Amazon",
  "Starbucks",
  "Uber",
  "Kroger",
  "Target",
  "Netflix",
  "Chipotle",
  "Delta Airlines",
  "Shell",
  "Whole Foods",
  "Target",
].map((merchant, i) => ({
  merchant,
  id: i,
  card: ["Amex", "Apple Card", "Discover"][i % 3],
  date: "2026-12-" + (18 - i).toString().padStart(2, "0"),
  cents: [
    12340, 17899, 1230, 2134, 9460, 8245, 1599, 2200, 21200, 4420, 7520, 4523,
  ][i],
  category: classify(merchant),
}));
const options = [...Object.keys(rules), "Payment"].map((c) => (
  <option key={c}>{c}</option>
));
function Entry({ row: r, change, remove }) {
  return (
    <div className="item row">
      <div className="wide">
        <strong>{r.merchant}</strong>
        <div className="muted">
          {r.date} · {r.card}
        </div>
      </div>
      <select
        aria-label="Category"
        value={r.category}
        onChange={(e) => change({ ...r, category: e.target.value })}
      >
        {options}
      </select>
      <strong>{usd(r.cents)}</strong>
      <button onClick={remove} aria-label={"Remove " + r.merchant}>
        ×
      </button>
    </div>
  );
}
function App() {
  const [vault, setVault] = useState(),
    [rows, setRows] = useState(demo),
    [pending, setPending] = useState([]),
    [note, msg] = useState(""),
    [busy, setBusy] = useState(false);
  const [card, setCard] = useState(""),
    [month, setMonth] = useState(""),
    [query, search] = useState(""),
    [cat, setCat] = useState("");
  const q = useDeferredValue(query.toLowerCase());
  const view = useMemo(
    () =>
      rows
        .filter(
          (r) =>
            (!card || card === r.card) &&
            r.date.startsWith(month) &&
            r.merchant.toLowerCase().includes(q) &&
            (!cat || r.category === cat)
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [rows, q, month, card, cat]
  );
  const groups = group(view, "category"),
    shops = group(view, "merchant"),
    total = groups.reduce((s, [, v]) => s + v, 0),
    positive = groups.reduce((s, [, v]) => s + Math.max(v, 0), 0);
  const percent = positive ? Math.round((groups[0][1] * 100) / positive) : 0;
  function reset() {
    setCat("");
    search("");
    setCard("");
    setMonth("");
  }
  async function unlock(e) {
    e.preventDefault();
    try {
      const v = await openVault(
        name,
        e.target.pass.value,
        [],
        e.target.restore?.files[0]
      );
      setVault(v);
      setRows(v.data);
      reset();
      msg("");
    } catch {
      msg("Unable to open vault. Check passphrase and browser storage.");
    }
  }
  async function save(next) {
    try {
      if (vault) await vault.save(next);
      setRows(next);
      msg("");
      return true;
    } catch (e) {
      msg("Save failed. " + e.message);
      return false;
    }
  }
  async function ingest(e) {
    e.preventDefault();
    const f = e.target,
      files = [...f.filesInput.files],
      all = [],
      messages = [];
    setBusy(true);
    try {
      const { read } = await import("./pdf.js");
      for (const file of files) {
        try {
          const result = await read(
            file,
            f.nickname.value.trim(),
            f.period.value
          );
          all.push(...result.rows);
          messages.push(
            file.name +
              " • " +
              result.rows.length +
              " matched, " +
              result.skipped.length +
              " unparsed date lines."
          );
        } catch {
          messages.push(
            file.name + " could not be read. Use an unlocked text PDF."
          );
        }
      }
      const fresh = dedup(all, rows);
      setPending(fresh);
      msg(
        messages.join(" ") +
          " " +
          (all.length - fresh.length) +
          " repeated rows skipped. Verify dates, signs and totals against each original before saving."
      );
    } catch {
      msg("PDF reader unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="line">
        <h1>Spending overview</h1>
        <span className="tag">{vault ? "Personal vault" : "Sample data"}</span>
      </div>
      {!vault ? (
        <details>
          <summary>
            {localStorage.getItem(name)
              ? "Unlock personal vault"
              : "Create personal vault"}{" "}
            to import PDFs
          </summary>
          <p>
            Encrypted in this browser only. No password recovery. Clearing site
            data deletes your records.
          </p>
          <form className="row" onSubmit={unlock}>
            <input
              required
              type="password"
              name="pass"
              minLength={12}
              placeholder="12+ character passphrase"
            />
            {!localStorage.getItem(name) && (
              <label>
                Optional encrypted backup
                <input type="file" name="restore" accept=".vault" />
              </label>
            )}
            <button className="primary">Open vault</button>
          </form>
        </details>
      ) : (
        <>
          <div className="row">
            <button onClick={() => location.reload()}>Lock</button>
            <button onClick={() => backup(name)}>Encrypted backup</button>
          </div>
          <section>
            <h2>Import statements</h2>
            <p>
              Choose text PDFs from one card and closing month per batch. Use a
              nickname without account numbers.
            </p>
            <form className="row" onSubmit={ingest}>
              <label>
                Card
                <input
                  required
                  name="nickname"
                  placeholder="Blue Cash"
                  pattern=".*\S.*"
                />
              </label>
              <label>
                Closing month
                <input
                  name="period"
                  type="month"
                  required
                  defaultValue={new Date().toISOString().slice(0, 7)}
                />
              </label>
              <label className="wide">
                PDF statements
                <input
                  type="file"
                  accept=".pdf"
                  name="filesInput"
                  multiple
                  required
                />
              </label>
              <button disabled={busy || !!pending.length} className="primary">
                {busy ? "Reading…" : "Preview"}
              </button>
            </form>
            <details>
              <summary>Add a missing transaction</summary>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = e.target;
                  const r = {
                    id: crypto.randomUUID(),
                    merchant: f.shop.value,
                    date: f.day.value,
                    card: f.nick.value,
                    cents: Math.round(f.amount.value * 100),
                    category: classify(f.shop.value),
                  };
                  if (await save([r, ...rows])) {
                    reset();
                    f.reset();
                  }
                }}
                className="fields"
              >
                <label>
                  Date
                  <input type="date" name="day" required />
                </label>
                <label>
                  Card
                  <input name="nick" required />
                </label>
                <label>
                  Merchant
                  <input name="shop" required />
                </label>
                <label>
                  USD (negative for refunds)
                  <input type="number" name="amount" step=".01" required />
                </label>
                <button>Add</button>
              </form>
            </details>
          </section>
        </>
      )}
      {note && (
        <p className="warn" role="status">
          {note}
        </p>
      )}
      {!!pending.length && (
        <section>
          <h2>
            Review {pending.length} rows ·{" "}
            {usd(group(pending, "category").reduce((s, [, v]) => s + v, 0))}
          </h2>
          <p>
            Payments are excluded. Credits reduce spending. Check overlapping
            statements for duplicated purchases.
          </p>
          {pending.map((r) => (
            <Entry
              key={r.id}
              row={r}
              change={(v) => setPending(pending.map((x) => (x === r ? v : x)))}
              remove={() => setPending(pending.filter((x) => x !== r))}
            />
          ))}
          <div className="row">
            <button
              className="primary"
              onClick={async () => {
                if (await save([...rows, ...pending])) {
                  reset();
                  setPending([]);
                }
              }}
            >
              Confirm import
            </button>
            <button onClick={() => setPending([])}>Discard</button>
          </div>
        </section>
      )}
      <div className="row item">
        <select
          aria-label="Card"
          value={card}
          onChange={(e) => setCard(e.target.value)}
        >
          <option value="">All cards</option>
          {[...new Set(rows.map((r) => r.card))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input
          aria-label="Month"
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
        <input
          className="wide"
          value={query}
          placeholder="Search merchants"
          onChange={(e) => search(e.target.value)}
        />
        <button onClick={reset}>Reset {cat}</button>
      </div>
      <div className="grid">
        <div>
          <div className="hero">
            <small>NET SPENDING · USD</small>
            <h2>{usd(total)}</h2>
            <p>{view.length} transactions · Card payments excluded</p>
            {positive > 0 && (
              <strong>
                {groups[0][0]} leads at {usd(groups[0][1])}
              </strong>
            )}
          </div>
          <section>
            <h2>Where you shop</h2>
            {shops.slice(0, 6).map(([k, v]) => (
              <div className="line item" key={k}>
                <button onClick={() => search(k)}>{k}</button>
                <strong>{usd(v)}</strong>
              </div>
            ))}
            {!shops.length && "No purchases in this view."}
          </section>
        </div>
        <section>
          <h2>Category breakdown</h2>
          {!!positive && (
            <>
              <div
                className="ring"
                style={{
                  background:
                    "conic-gradient(#234ccb " + percent + "%,#eaf1ff 0)",
                }}
              >
                <strong>{percent}%</strong>
              </div>
              <p style={{ textAlign: "center" }}>
                {groups[0][0]} share of positive category totals
              </p>
            </>
          )}
          {groups.map(([k, v], i) => (
            <div key={k}>
              <div className="line">
                <button
                  className="tag"
                  onClick={() => setCat(cat === k ? "" : k)}
                >
                  {k}
                </button>
                <strong>{usd(v)}</strong>
              </div>
              <div className="bar">
                <div
                  style={{
                    width:
                      (positive ? (100 * Math.max(0, v)) / positive : 0) + "%",
                    background: ["#234ccb", "#16a390", "#ffad55", "#9262d3"][
                      i % 4
                    ],
                  }}
                />
              </div>
            </div>
          ))}
        </section>
      </div>
      <section>
        <h2>Transactions</h2>
        {view.map((r) => (
          <Entry
            key={r.id}
            row={r}
            change={(v) => save(rows.map((x) => (x === r ? v : x)))}
            remove={() =>
              confirm("Delete this transaction?") &&
              save(rows.filter((x) => x !== r))
            }
          />
        ))}
      </section>
    </>
  );
}
createRoot(document.getElementById("app")).render(<App />);
