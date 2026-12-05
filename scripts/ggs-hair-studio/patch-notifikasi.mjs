// Owner request: the header notification panel invites visitors to the discounts and Home Service pages.
// Usage: node patch-notifikasi.mjs <ggs-visit app dir>
import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2];
const file = path.join(dir, "src/App.tsx");
let s = fs.readFileSync(file, "utf8");
const old = "<p>Belum ada notifikasi baru.</p>";
if (!s.includes(old)) throw new Error("patch-notifikasi: empty notification text not found");
s = s.replace(old, `<div className="ggs-notif-list">
                  <Link href="/diskon" className="ggs-notif-item" onClick={() => setHeaderPanel(null)} data-testid="notif-diskon">
                    <span className="ggs-notif-icon" aria-hidden="true">%</span>
                    <span><b>Promo &amp; diskon sedang berjalan</b><small>Cek potongan harga terbaru sebelum kehabisan.</small></span>
                  </Link>
                  <Link href="/home-service" className="ggs-notif-item" onClick={() => setHeaderPanel(null)} data-testid="notif-home-service">
                    <span className="ggs-notif-icon" aria-hidden="true">⌂</span>
                    <span><b>Home Service GGS</b><small>Treatment & potong rambut langsung di rumah Anda.</small></span>
                  </Link>
                </div>`);
fs.writeFileSync(file, s);
const css = path.join(dir, "src/homepage.css");
fs.appendFileSync(css, `
.ggs-notif-list { display: grid; gap: 8px; margin-top: 12px; }
.ggs-notif-item { display: flex; gap: 12px; align-items: flex-start; padding: 11px 12px; border: 1px solid var(--clearer-line); color: inherit; text-decoration: none; transition: border-color .2s, background .2s; }
.ggs-notif-item:hover, .ggs-notif-item:focus-visible { border-color: var(--clearer-accent); background: #f4eee5; }
.ggs-notif-icon { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: var(--clearer-accent); color: #fff; font-weight: 800; font-size: 15px; }
.ggs-notif-item b { display: block; font-size: 13px; }
.ggs-notif-item small { display: block; margin-top: 3px; color: var(--clearer-muted); font-size: 12px; line-height: 1.45; }
@media (max-width: 640px) { #header-notifications-panel { position: fixed; top: 76px; left: 18px; right: 18px; width: auto; } }
`);
