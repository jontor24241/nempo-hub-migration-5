"""Checks the built (Vercel) site looks right on desktop and phone.

Usage: python3 scripts/check-look/check_vercel_look.py [base-url]
Default base URL: https://www.nempogarut.com. Exits 1 when a check fails.
"""
import asyncio, sys
from playwright.async_api import async_playwright, expect

BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://www.nempogarut.com").rstrip("/")
SIZES = {"desktop": (1280, 900), "ponsel": (390, 844)}
REMOVED_LOGIN_TEXT = ["Login khusus admin GGS", "Password diminta lagi", "Isi CMS:"]
fails: list[str] = []

def check(ok: bool, msg: str):
    print(("OK   " if ok else "GAGAL ") + msg)
    if not ok: fails.append(msg)

async def team_card(page, label):
    await page.goto(BASE + "/")
    title = page.locator(".nempo-creator-team__title")
    await expect(title).to_be_visible(timeout=30000)
    s = await title.evaluate("e => { const c = getComputedStyle(e); return { w: +c.fontWeight, size: parseFloat(c.fontSize) } }")
    check(s["w"] >= 700, f"[{label}] judul kartu tim tebal (font-weight {s['w']})")
    check(s["size"] >= 20, f"[{label}] judul kartu tim cukup besar ({s['size']}px)")
    btn = page.locator(".nempo-creator-team__contact")
    c = await btn.evaluate("e => { const c = getComputedStyle(e); return [c.color, c.backgroundColor] }")
    check(c[0] != c[1], f"[{label}] tulisan tombol hubungi terlihat ({c[0]} di atas {c[1]})")
    gap = await page.locator(".nempo-creator-team__track").first.evaluate("e => parseFloat(getComputedStyle(e).columnGap) || 0")
    check(gap > 0, f"[{label}] ada jarak antar foto tim ({gap}px)")
    await page.locator(".nempo-creator-team").screenshot(path=f"/tmp/look-team-{label}.png")

async def ggs_login(page, label):
    await page.goto(BASE + "/ggs-hair-studio/admin")
    await expect(page.get_by_role("heading", name="Admin GGS Hair Studio")).to_be_visible(timeout=30000)
    pw = page.get_by_label("Password")
    await expect(pw).to_be_visible()
    box = await pw.bounding_box()
    vw = page.viewport_size["width"]
    check(box is not None and box["x"] >= 0 and box["x"] + box["width"] <= vw, f"[{label}] kolom password muat di layar")
    for t in REMOVED_LOGIN_TEXT:
        check(await page.get_by_text(t).count() == 0, f"[{label}] teks '{t}' tidak tampil")
    wide = await page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
    check(wide, f"[{label}] halaman login tidak melebar ke samping")
    await page.screenshot(path=f"/tmp/look-ggs-login-{label}.png")

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for label, (w, h) in SIZES.items():
            page = await browser.new_page(viewport={"width": w, "height": h}, is_mobile=label == "ponsel")
            await team_card(page, label)
            await ggs_login(page, label)
            await page.close()
        await browser.close()
    print(f"\n{len(fails)} pemeriksaan gagal" if fails else "\nSemua pemeriksaan lulus")
    sys.exit(1 if fails else 0)

asyncio.run(main())
