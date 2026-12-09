const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function findHtml() {
  const candidates = [
    path.join(__dirname, "..", "..", "app", "src", "main", "assets", "index.html"),
    path.join(__dirname, "..", "..", "index.html"),
    path.join(__dirname, "..", "..", "gheymat", "index.html")
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function extract(html, id) {
  const re = new RegExp('<script id="' + id + '">([\s\S]*?)</script>');
  const m = html.match(re);
  if (!m) throw new Error("script block not found: " + id);
  return m[1];
}

function loadModules(ids) {
  const htmlPath = findHtml();
  if (!htmlPath) throw new Error("index.html not found");
  const html = fs.readFileSync(htmlPath, "utf8");
  const ctx = vm.createContext({ console: console, setTimeout: setTimeout, clearTimeout: clearTimeout });
  (ids || []).forEach((id) => vm.runInContext(extract(html, id), ctx));
  return { ctx, htmlPath };
}

module.exports = { findHtml, extract, loadModules };
