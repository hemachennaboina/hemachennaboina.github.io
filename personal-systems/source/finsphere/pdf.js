import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/build/pdf.mjs";
import { lines, parse } from "./ledger.js";
GlobalWorkerOptions.workerSrc =
  typeof PDF_SOURCE !== "undefined"
    ? URL.createObjectURL(new Blob([PDF_SOURCE], { type: "text/javascript" }))
    : new URL("../pdf.worker.min.mjs", location.href).href;
export async function read(file, card, period) {
  const data = await file.arrayBuffer();
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", data))
  ).join("-");
  const doc = await getDocument({ data, isEvalSupported: false }).promise;
  const rows = [],
    skipped = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      lines(content.items).forEach((s, j) => {
        const r = parse(s, card, period);
        if (r) rows.push({ ...r, id: [hash, i, j].join(":") });
        else if (/^\d{1,2}[/-]/.test(s)) skipped.push(s);
      });
    }
  } finally {
    await doc.destroy();
  }
  return { rows, skipped };
}
