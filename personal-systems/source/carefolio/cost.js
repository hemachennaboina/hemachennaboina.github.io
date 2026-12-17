export const cents = (n) => Math.round(Number(n || 0) * 100);
export function cost(v) {
  const allowed = cents(v.allowed);
  const copay = Math.min(allowed, cents(v.copay));
  const deductible = Math.min(allowed - copay, cents(v.deductible));
  const share = Math.round(
    ((allowed - copay - deductible) * Number(v.rate)) / 100
  );
  const estimate = copay + deductible + share;
  const final = v.status === "Processed";
  const responsibility = final ? cents(v.patient) : estimate;
  return {
    estimate,
    share,
    deductible,
    copay,
    responsibility,
    remaining: responsibility - cents(v.paid),
    delta: responsibility - estimate,
    final,
  };
}
export function summary(visits) {
  return visits.reduce(
    (out, v) => {
      const c = cost(v);
      out.paid += cents(v.paid);
      if (v.status === "Scheduled") out.upcoming++;
      if (c.final) out.balance += Math.max(0, c.remaining);
      else out.projected += Math.max(0, c.remaining);
      return out;
    },
    { paid: 0, upcoming: 0, balance: 0, projected: 0 }
  );
}
export function calendar(v) {
  const dt = v.date.replace(/[-:]/g, "").slice(0, 13) + "00";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Carefolio//Appointments//EN",
    "BEGIN:VEVENT",
    "UID:" + v.id + "@carefolio",
    "DTSTAMP:" +
      new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
      "Z",
    "DTSTART:" + dt,
    "DURATION:PT30M",
    "SUMMARY:Medical appointment",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
