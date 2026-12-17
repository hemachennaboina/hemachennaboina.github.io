export const rules = {
  Groceries: /kroger|whole foods|meijer|aldi|trader joe|costco|grocery|market/i,
  Dining:
    /cafe|diner|restaurant|doordash|uber eats|coffee|starbucks|pizza|grill|chipotle/i,
  Shopping: /amazon|amzn|target|walmart|temu|nordstrom|uniqlo/i,
  Transport: /uber|lyft|shell|exxon|parking|fuel|transit/i,
  Subscriptions: /netflix|spotify|hulu|icloud|apple\.com\/bill/i,
  Travel: /delta air|hotel|hilton|airbnb|airlines/i,
  Health: /pharmacy|clinic|cvs|walgreens|hospital/i,
  Bills: /utility|electric|internet|verizon|comcast/i,
  Other: /$^/,
};
export function classify(s) {
  if (
    /payment (received|thank you)|autopay|automatic payment|online payment|payment - thank/i.test(
      s
    )
  )
    return "Payment";
  return Object.keys(rules).find((k) => rules[k].test(s)) || "Other";
}
export function parse(line, card, period) {
  const m = line
    .trim()
    .match(
      /^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?\s+(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\s+)?(.+?)\s+([(\-$\s]*[\d,]+\.\d{2}\)?-?)\s*(CR)?$/i
    );
  if (!m) return;
  const [, month, day, y, merchant, value, cr] = m;
  const year = y
    ? y.length === 2
      ? "20" + y
      : y
    : String(+period.slice(0, 4) - (+month > +period.slice(5) ? 1 : 0));
  const date = year + "-" + month.padStart(2, "0") + "-" + day.padStart(2, "0");
  if (
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    return;
  const cents =
    Number(value.replace(/\D/g, "")) * (cr || /[-(]/.test(value) ? -1 : 1);
  if (!Number.isSafeInteger(cents)) return;
  return { date, merchant, card, cents, category: classify(merchant) };
}
export function group(rows, key) {
  const totals = new Map();
  for (const r of rows)
    if (r.category !== "Payment")
      totals.set(r[key], (totals.get(r[key]) || 0) + r.cents);
  return [...totals].sort((a, b) => b[1] - a[1]);
}
export function dedup(rows, saved) {
  const seen = new Set(saved.map((r) => r.id));
  return rows.filter((r) => !seen.has(r.id) && seen.add(r.id));
}
export function lines(items) {
  const groups = [];
  for (const item of items.filter((i) => i.str?.trim())) {
    const y = item.transform[5];
    let g = groups.find((r) => Math.abs(r.y - y) < 2.3);
    if (!g) {
      g = { y, parts: [] };
      groups.push(g);
    }
    g.parts.push(item);
  }
  return groups
    .sort((a, b) => b.y - a.y)
    .map((g) =>
      g.parts
        .sort((a, b) => a.transform[4] - b.transform[4])
        .map((i) => i.str.trim())
        .join(" ")
    );
}
