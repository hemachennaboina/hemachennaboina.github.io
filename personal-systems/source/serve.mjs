import http from "node:http";
import { readFile } from "node:fs/promises";
http
  .createServer(async (req, res) => {
    let path = new URL(req.url, "http://localhost").pathname;
    if (path.endsWith("/")) path += "index.html";
    try {
      if (!/^\/[\w.\-/]+$/.test(path) || path.includes("..")) throw Error();
      const data = await readFile("dist" + path);
      res.setHeader(
        "Content-Type",
        path.endsWith(".css")
          ? "text/css"
          : path.endsWith("js")
          ? "text/javascript"
          : "text/html; charset=utf-8"
      );
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173/"));
