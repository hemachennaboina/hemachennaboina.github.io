import "zone.js";
import "@angular/compiler";
import {
  enableProdMode,
  Component,
  signal,
  computed,
  ChangeDetectionStrategy,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { ReactiveFormsModule, FormBuilder, Validators } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { openVault, backup, usd } from "../vault.js";
import { cost, calendar, summary } from "./cost.js";
import template from "./view.html";
const name = "carefolio-v1";
const local = (d) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
const day = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(10, 30);
  return local(d);
};
const blank = {
  id: "",
  date: "",
  provider: "",
  reason: "",
  location: "",
  diagnosis: "",
  medications: "",
  labs: "",
  notes: "",
  status: "Scheduled",
  allowed: 0,
  deductible: 0,
  copay: 0,
  rate: 0,
  billed: 0,
  insurer: 0,
  patient: 0,
  paid: 0,
  claim: "",
  attachment: "",
};
const samples = [
  {
    id: "sample",
    display: "Demo patient",
    allergies: "",
    dob: "",
    visits: [
      {
        ...blank,
        id: "a",
        date: day(9),
        provider: "Sample provider A",
        reason: "Annual checkup",
        location: "Demo clinic",
        allowed: 210,
        copay: 25,
      },
      {
        ...blank,
        id: "b",
        date: day(-16),
        provider: "Sample provider B",
        reason: "Physical therapy",
        status: "Claim pending",
        allowed: 180,
        deductible: 50,
        rate: 20,
        paid: 30,
        billed: 245,
        notes: "",
      },
      {
        ...blank,
        id: "c",
        date: day(-48),
        provider: "Sample provider C",
        reason: "Eye exam",
        diagnosis: "",
        status: "Processed",
        allowed: 200,
        copay: 40,
        patient: 35,
        billed: 275,
        insurer: 165,
        paid: 20,
      },
    ],
  },
];
class Care {
  people = signal(samples);
  selected = signal("sample");
  current = computed(() => this.people().find((p) => p.id === this.selected()));
  totals = computed(() => summary(this.current()?.visits || []));
  filter = signal("All");
  query = signal("");
  list = computed(() =>
    [...(this.current()?.visits || [])]
      .filter(
        (v) =>
          (this.filter() === "All" || this.filter() === v.status) &&
          [
            v.provider,
            v.reason,
            v.notes,
            v.diagnosis,
            v.labs,
            v.medications,
            v.location,
          ]
            .join(" ")
            .toLowerCase()
            .includes(this.query().toLowerCase())
      )
      .sort((a, b) =>
        a.status === b.status && a.status === "Scheduled"
          ? a.date.localeCompare(b.date)
          : a.status === "Scheduled"
          ? -1
          : b.status === "Scheduled"
          ? 1
          : b.date.localeCompare(a.date)
      )
  );
  statuses = ["Scheduled", "Visited", "Claim pending", "Processed"];
  fields = [
    ["allowed", "Expected allowed amount"],
    ["copay", "Copay"],
    ["deductible", "Deductible remaining"],
    ["rate", "Coinsurance (%)"],
    ["billed", "Provider billed"],
    ["insurer", "Plan paid"],
    ["patient", "EOB patient responsibility"],
    ["paid", "Already paid by you"],
  ];
  fb = new FormBuilder();
  form = this.fb.nonNullable.group(blank);
  profile = this.fb.nonNullable.group({ display: "", dob: "", allergies: "" });
  draft = signal(cost(blank));
  editor = signal("");
  message = signal("");
  busy = signal(false);
  vault = null;
  usd = usd;
  cost = cost;
  exists = !!localStorage.getItem(name);
  constructor() {
    for (const [k] of this.fields)
      this.form
        .get(k)
        .setValidators([
          Validators.required,
          Validators.min(0),
          Validators.max(k === "rate" ? 100 : 1e9),
        ]);
    this.form.valueChanges.subscribe((v) => this.draft.set(cost(v)));
  }
  async unlock(pass, restore) {
    try {
      this.vault = await openVault(name, pass.value, [], restore.files[0]);
      pass.value = "";
      this.people.set(this.vault.data);
      this.choose(this.people()[0]?.id || "");
      if (!this.current()) this.editProfile(false);
    } catch {
      this.message.set(
        "Cannot open vault. Verify passphrase and browser storage."
      );
    }
  }
  choose(id) {
    this.selected.set(id);
    this.editor.set("");
    this.query.set("");
    this.filter.set("All");
    this.message.set("");
  }
  editProfile(existing) {
    this.profile.reset(
      existing ? this.current() : { display: "", dob: "", allergies: "" }
    );
    this.editor.set(existing ? "profile" : "new");
  }
  async commit(data, id) {
    this.busy.set(true);
    try {
      if (this.vault) await this.vault.save(data);
      this.people.set(data);
      this.choose(id);
    } catch (e) {
      this.message.set(
        "Could not save. Check storage space or remove the attachment. " +
          e.message
      );
    } finally {
      this.busy.set(false);
    }
  }
  saveProfile() {
    const p = this.profile.getRawValue();
    if (!p.display.trim()) return;
    if (this.editor() === "new") {
      const id = crypto.randomUUID();
      this.commit([...this.people(), { ...p, id, visits: [] }], id);
    } else
      this.commit(
        this.people().map((x) => (x === this.current() ? { ...x, ...p } : x)),
        this.selected()
      );
  }
  edit(v) {
    this.form.reset(v || { ...blank, date: day(1) });
    this.editor.set("visit");
    this.message.set("");
    window.scrollTo(0, 0);
  }
  visits(next) {
    return this.commit(
      this.people().map((p) =>
        p === this.current() ? { ...p, visits: next } : p
      ),
      this.selected()
    );
  }
  async saveVisit(input) {
    const v = this.form.getRawValue();
    if (
      this.form.invalid ||
      !v.date ||
      !v.reason.trim() ||
      !v.provider.trim()
    ) {
      this.message.set("Complete the visit details and check amounts.");
      return;
    }
    if ((v.status === "Scheduled") !== v.date > local(new Date())) {
      this.message.set(
        "Use Scheduled for future visits and a visit or claim status for past dates."
      );
      return;
    }
    if (input.files.length) {
      const file = input.files[0];
      if (file.size > 1000000 || file.type !== "application/pdf") {
        this.message.set("Attach a PDF up to 1 MB.");
        return;
      }
      this.busy.set(true);
      try {
        v.attachment = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.onerror = reject;
          r.readAsDataURL(file);
        });
      } catch {
        this.message.set("Cannot read attachment.");
        return;
      } finally {
        this.busy.set(false);
      }
    }
    v.id = v.id || crypto.randomUUID();
    await this.visits([
      ...this.current().visits.filter((x) => x.id !== v.id),
      v,
    ]);
  }
  remove(v) {
    if (confirm("Remove this visit and its document?"))
      this.visits(this.current().visits.filter((x) => x !== v));
  }
  download(v) {
    const a = document.createElement("a");
    a.download = v.attachment ? "visit.pdf" : "appointment.ics";
    a.href =
      v.attachment ||
      URL.createObjectURL(new Blob([calendar(v)], { type: "text/calendar" }));
    a.click();
    if (!v.attachment) setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }
  event(v) {
    this.download({ ...v, attachment: "" });
  }
  lock() {
    location.reload();
  }
  backup() {
    backup(name);
  }
}
Component({
  selector: "care-app",
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template,
})(Care);
enableProdMode();
bootstrapApplication(Care).catch((e) => {
  document.getElementById("app").textContent = "Could not load Carefolio.";
  console.error(e);
});

