// Checks WCAG AA contrast for every text/background token pair we use.
// Usage: node scripts/contrast.mjs
import fs from "node:fs";
const css = fs.readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const block = (sel) => {
  const i = css.indexOf(sel);
  const s = css.slice(i, css.indexOf("}", i));
  return Object.fromEntries([...s.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
};
const light = block(":root {");
const dark = { ...light, ...block(':root[data-theme="dark"]') };
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// [text, background, minimum]
const pairs = [
  ["ink", "paper", 4.5], ["ink-2", "paper", 4.5], ["ink-3", "paper", 4.5],
  ["ink", "paper-raised", 4.5], ["ink-2", "paper-raised", 4.5], ["ink-3", "paper-raised", 4.5],
  ["ink-3", "paper-sunk", 4.5],
  ["on-emerald", "emerald", 4.5], ["emerald", "paper", 4.5],
  ["hibiscus", "paper-raised", 4.5], ["danger", "paper", 4.5],
  ["on-marigold", "marigold", 4.5], ["ink", "marigold-soft", 4.5],
  ["on-cover", "cover", 4.5], ["on-cover-2", "cover", 4.5],
  ...["prophecy","word","scripture","dream","vision","prayer","meditation","testimony","other"].flatMap((t) => [["type-" + t, "paper", 4.5], ["type-" + t, "paper-raised", 4.5]]),
  ["rule-strong", "paper-raised", 3.0], ["emerald", "paper-raised", 3.0],
];
let failed = 0;
for (const [name, theme] of [["light", light], ["dark", dark]]) {
  for (const [t, b, min] of pairs) {
    const r = ratio(theme[t], theme[b]);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`${ok ? "pass" : "FAIL"}  ${name.padEnd(5)} ${t} on ${b}: ${r.toFixed(2)} (needs ${min})`);
  }
}
process.exit(failed ? 1 : 0);
