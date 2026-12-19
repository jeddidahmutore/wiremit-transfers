// Screenshots of every page of the Flutter web build, driven through
// Flutter's accessibility tree. The API must be running with the seed data.
// Usage: node tool/screenshots.mjs http://localhost:8080 docs/screenshots
import { chromium } from "playwright";

const [base, out] = process.argv.slice(2);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(context) {
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "networkidle" });
  await wait(4000);
  // Turn on Flutter's semantics tree so widgets can be found by their text.
  await page.evaluate(() => {
    const p = document.querySelector("flt-semantics-placeholder");
    if (p) p.click();
  });
  await wait(1500);
  return page;
}

async function tap(page, pattern) {
  const candidates = [
    page.getByRole("button", { name: pattern }),
    page.getByText(pattern),
    page.getByLabel(pattern),
  ];
  for (const c of candidates) {
    if ((await c.count()) > 0) {
      await c.first().click();
      await wait(1800);
      return true;
    }
  }
  console.log("not found:", pattern);
  return false;
}

async function shot(page, name) {
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log("saved", name);
}

const browser = await chromium.launch();
const phone = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 });

let page = await open(phone);
await shot(page, "01_transfers");

// Scroll down to the transfer list, then filter it to pending transfers.
await page.mouse.move(206, 600);
await page.mouse.wheel(0, 900);
await wait(1500);
await tap(page, /^Pending$/);
await shot(page, "02_transfer_list");
await page.close();

page = await open(phone);
if (await tap(page, /Send money/)) {
  await shot(page, "03_new_transfer");
  if (await tap(page, /USD 100\b/)) {
    await wait(1500);
    await shot(page, "04_fee_quote");
    if (await tap(page, /^Send USD/)) {
      await wait(1500);
      await shot(page, "05_transfer_created");
      await tap(page, /Back to transfers/);
    }
  }
}
if (await tap(page, /tap to cancel/)) await shot(page, "06_cancel_transfer");
await page.close();

const desktop = await browser.newContext({ viewport: { width: 1366, height: 860 }, deviceScaleFactor: 1 });
page = await open(desktop);
await shot(page, "07_desktop_layout");

await browser.close();
