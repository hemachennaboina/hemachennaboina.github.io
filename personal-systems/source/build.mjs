import { mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = require("esbuild");
await mkdir("dist", { recursive: true });
for (const file of ["index.html", "style.css"])
  await copyFile(file, "dist/" + file);
await copyFile(
  require.resolve("pdfjs-dist/build/pdf.worker.min.mjs"),
  "dist/pdf.worker.min.mjs"
);
for (const name of ["FinSphere", "InterviewOS", "Carefolio"]) {
  const dir = name.toLowerCase(),
    care = name === "Carefolio";

  await build({
    nodePaths:
      process.env.NODE_PATH?.split(process.platform === "win32" ? ";" : ":") ||
      [],
    loader: { ".html": "text" },
    entryPoints: [dir + "/main." + (care ? "js" : "jsx")],
    bundle: true,
    format: "esm",
    splitting: true,
    outdir: "dist/" + dir,
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "info",
  });
  const shell =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    name +
    '</title><link rel="stylesheet" href="../style.css"><body class="' +
    dir +
    '"><main><header><a href="../" title="All projects"><i></i>' +
    name +
    '</a><small>LOCAL WORKSPACE</small></header><div id="app"><care-app>Opening ' +
    name +
    '…</care-app></div></main><script type="module" src="./main.js"></script></body></html>';
  await writeFile("dist/" + dir + "/index.html", shell);
  if (process.argv.includes("--portable")) {
    const worker = await readFile("dist/pdf.worker.min.mjs", "utf8");
    const { outputFiles } = await build({
      entryPoints: [dir + "/main." + (care ? "js" : "jsx")],
      loader: { ".html": "text" },
      nodePaths:
        process.env.NODE_PATH?.split(
          process.platform === "win32" ? ";" : ":"
        ) || [],
      bundle: true,
      write: false,
      format: "iife",
      minify: true,
      define: {
        "process.env.NODE_ENV": '"production"',
        PDF_SOURCE: name === "FinSphere" ? JSON.stringify(worker) : "null",
      },
    });
    const css = await readFile("style.css", "utf8");
    const js = outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
    await writeFile(
      "dist/" + name + ".html",
      shell
        .replace(
          '<link rel="stylesheet" href="../style.css">',
          () => "<style>" + css + "</style>"
        )
        .replace('href="../"', 'href="./' + name + '.html"')
        .replace('title="All projects"', 'title="Reload"')
        .replace(
          '<script type="module" src="./main.js"></script>',
          () => "<script>" + js + "</script>"
        )
    );
  }
}
