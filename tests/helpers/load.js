const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function findSrc() {
  const candidates = [
    path.join(__dirname, "..", "..", "src"),
    path.join(__dirname, "..", "..", "app", "src", "main", "assets"),
  ];
  return candidates.find((p) => fs.existsSync(p) && fs.existsSync(path.join(p, "gheymat-domain.js")));
}

function readModule(name) {
  const src = findSrc();
  if (!src) throw new Error("src modules not found");
  const file = path.join(src, name.endsWith(".js") ? name : name + ".js");
  return fs.readFileSync(file, "utf8");
}

function loadModules(ids) {
  const ctx = vm.createContext({ console: console, setTimeout: setTimeout, clearTimeout: clearTimeout });
  (ids || []).forEach((id) => {
    const file = id.endsWith(".js") ? id : id + ".js";
    vm.runInContext(readModule(file), ctx);
  });
  return { ctx };
}

function loadUi() {
  const src = findSrc();
  const ctx = vm.createContext({ console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, document: {}, window: {} });
  vm.runInContext(readModule("ui.js"), ctx);
  return { ctx };
}

module.exports = { findSrc, readModule, loadModules, loadUi };
