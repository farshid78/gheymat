const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function extract(html, id) {
  const tag = '<script id="' + id + '">';
  const i = html.indexOf(tag);
  const j = html.indexOf("</script>", i);
  return html.slice(i + tag.length, j);
}

function load() {
  const candidates = [
    path.join(__dirname, "..", "app", "src", "main", "assets", "index.html"),
    path.join(__dirname, "..", "index.html"),
    path.join(__dirname, "..", "gheymat", "index.html")
  ];
  const htmlPath = candidates.find(function (p) { return fs.existsSync(p); });
  if (!htmlPath) throw new Error("index.html not found");
  const html = fs.readFileSync(htmlPath, "utf8");
  const ctx = vm.createContext({ console: console, URL: URL, location: { href: "http://localhost/" }, localStorage: { _s: {}, setItem: function(k,v){this._s[k]=v;}, getItem: function(k){return this._s[k]||null;}, removeItem: function(k){delete this._s[k];} } });
  vm.runInContext(extract(html, "gheymat-security"), ctx);
  return ctx;
}

test("escapeHtml", () => {
  const ctx = load();
  const S = ctx.Gheymat.Security;
  assert.equal(S.escapeHtml("<b>x</b>"), "&lt;b&gt;x&lt;/b&gt;");
});

test("sanitizeText strips control chars and truncates", () => {
  const ctx = load();
  const S = ctx.Gheymat.Security;
  var out = S.sanitizeText("ab\u0000c", 2);
  assert.equal(out, "ab");
});

test("isValidUrl", () => {
  const ctx = load();
  const S = ctx.Gheymat.Security;
  assert.equal(S.isValidUrl("https://example.com"), true);
  assert.equal(S.isValidUrl("javascript:alert(1)"), false);
});

test("redact", () => {
  const ctx = load();
  const S = ctx.Gheymat.Security;
  var r = S.redact({ name: "x", password: "secret", nested: { token: "t" } });
  assert.equal(r.password, "[REDACTED]");
  assert.equal(r.nested.token, "[REDACTED]");
  assert.equal(r.name, "x");
});

test("validateInput", () => {
  const ctx = load();
  const S = ctx.Gheymat.Security;
  var r = S.validateInput("", { required: true });
  assert.equal(r.ok, false);
  var r2 = S.validateInput("hello", { required: true, minLength: 3 });
  assert.equal(r2.ok, true);
});

test("secureStore blocks sensitive", () => {
  const ctx = load();
  const S = ctx.Gheymat.Security;
  assert.equal(S.secureStore("password", "x"), false);
  assert.equal(S.secureStore("foo", "bar"), true);
  assert.equal(S.secureLoad("foo"), "bar");
});