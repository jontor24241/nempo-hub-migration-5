// Owner request: a WhatsApp popup for Home Service on the GGS site — a floating WhatsApp bubble
// that opens an invitation card with a green button (shared order form → WhatsApp) and a link to
// /home-service. Shown on every visitor page, never on the admin page (that page is a separate
// route outside this app). Runs after patch-order-form.mjs, which provides openGgsOrder.
// Usage: node patch-popup-wa-home-service.mjs <ggs-visit app dir>
import fs from "node:fs";
import path from "node:path";
const app = process.argv[2];
fs.copyFileSync(new URL("./ggs-home-service-wa-popup.tsx", import.meta.url), path.join(app, "src/ggs-home-service-wa-popup.tsx"));

const file = path.join(app, "src/App.tsx");
let s = fs.readFileSync(file, "utf8");
const swap = (from, to) => {
  if (!s.includes(from)) throw new Error(`patch-popup-wa-home-service: not found: ${from.slice(0, 70)}`);
  s = s.replace(from, to);
};

swap("import { GgsOrderSheet, openGgsOrder } from './ggs-order-sheet';\n",
  "import { GgsOrderSheet, openGgsOrder } from './ggs-order-sheet';\nimport { GgsHomeServiceWaPopup } from './ggs-home-service-wa-popup';\n");
swap("      <GgsOrderSheet />\n", "      <GgsOrderSheet />\n      <GgsHomeServiceWaPopup />\n");
fs.writeFileSync(file, s);

const css = path.join(app, "src/homepage.css");
const marker = "/* GGS Home Service WhatsApp popup (patch-popup-wa-home-service.mjs) */";
const c = fs.readFileSync(css, "utf8");
if (!c.includes(marker)) fs.writeFileSync(css, c + `
${marker}
.ggs-hs-wa { position: fixed; right: 22px; bottom: 22px; z-index: 40; display: flex; flex-direction: column; align-items: flex-end; }
.ggs-hs-wa__bubble { position: relative; display: grid; width: 58px; height: 58px; place-items: center; border: 0; border-radius: 50%; background: #128c7e; color: #fff8ed; box-shadow: 0 12px 26px rgb(9 78 68 / 32%); cursor: pointer; transition: transform .2s, background .2s; }
.ggs-hs-wa__bubble:hover { transform: translateY(-2px); background: #0f7a6d; }
.ggs-hs-wa__bubble::before { position: absolute; inset: 0; border-radius: 50%; border: 2px solid rgb(18 140 126 / 55%); content: ''; animation: ggs-hs-wa-pulse 2.4s ease-out infinite; }
.ggs-hs-wa__card { width: min(330px, calc(100vw - 36px)); overflow: hidden; border: 1px solid var(--clearer-line); border-radius: 16px; background: var(--clearer-paper); box-shadow: 0 22px 48px rgb(38 37 32 / 22%); animation: ggs-hs-wa-in .28s ease-out both; }
.ggs-hs-wa__head { display: flex; align-items: center; gap: 10px; padding: 12px 10px 12px 14px; background: linear-gradient(120deg, #0b5d52, #128c7e); color: #fff8ed; }
.ggs-hs-wa__mark { display: grid; width: 34px; height: 34px; flex: none; place-items: center; border-radius: 50%; background: rgb(255 248 237 / 16%); }
.ggs-hs-wa__who { display: grid; min-width: 0; flex: 1; gap: 2px; }
.ggs-hs-wa__who strong { font-size: 14px; font-weight: 700; letter-spacing: .01em; }
.ggs-hs-wa__who span { display: flex; align-items: center; gap: 6px; font-size: 11px; color: rgb(255 248 237 / 82%); }
.ggs-hs-wa__who i { width: 7px; height: 7px; flex: none; border-radius: 50%; background: #7ef29a; }
.ggs-hs-wa__close { display: grid; width: 30px; height: 30px; flex: none; place-items: center; border: 0; border-radius: 50%; background: transparent; color: #fff8ed; font-size: 22px; line-height: 1; cursor: pointer; }
.ggs-hs-wa__close:hover { background: rgb(255 248 237 / 14%); }
.ggs-hs-wa__body { padding: 14px; }
.ggs-hs-wa__say { margin: 0; padding: 12px 14px; border: 1px solid #cdeadd; border-radius: 12px; background: #eaf8f1; color: var(--clearer-ink); font-size: 14px; line-height: 1.65; }
.ggs-hs-wa__say strong { font-weight: 700; }
.ggs-hs-wa__cta { display: flex; width: 100%; min-height: 48px; align-items: center; justify-content: center; gap: 9px; margin-top: 12px; border: 0; border-radius: 10px; background: #128c7e; color: #fff8ed; font-size: 15px; font-weight: 700; cursor: pointer; transition: background .2s, transform .2s; }
.ggs-hs-wa__cta:hover { background: #0f7a6d; transform: translateY(-1px); }
.ggs-hs-wa__link { display: flex; margin-top: 10px; align-items: center; justify-content: center; gap: 6px; color: var(--clearer-muted); font-size: 13px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.ggs-hs-wa__link:hover { color: var(--clearer-accent); }
@keyframes ggs-hs-wa-pulse { 0% { transform: scale(1); opacity: .8; } 70% { transform: scale(1.55); opacity: 0; } 100% { transform: scale(1.55); opacity: 0; } }
@keyframes ggs-hs-wa-in { from { opacity: 0; transform: translateY(14px) scale(.97); } to { opacity: 1; transform: none; } }
@media (max-width: 680px), (max-width: 1180px) and (orientation: portrait) {
  .ggs-hs-wa { right: 14px; bottom: calc(84px + env(safe-area-inset-bottom, 0px)); }
  .ggs-hs-wa__card { width: min(320px, calc(100vw - 28px)); }
}
@media (prefers-reduced-motion: reduce) {
  .ggs-hs-wa__bubble::before, .ggs-hs-wa__card { animation: none; }
  .ggs-hs-wa__bubble:hover, .ggs-hs-wa__cta:hover { transform: none; }
}
`);
console.log("GGS Home Service WhatsApp popup added");
