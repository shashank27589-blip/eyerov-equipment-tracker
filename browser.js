import { chromium } from "playwright-core";
import assert from "node:assert/strict";
process.loadEnvFile("backend/.env");
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
const shot = (p, name) =>
  p.screenshot({ path: "docs/screenshots/" + name + ".png", fullPage: true });
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const name = "Survey Camera " + Date.now().toString().slice(-5);
try {
  const pages = [];
  for (let i = 0; i < 2; i++) {
    const p = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    p.setDefaultTimeout(9000);
    pages.push(p);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (
        m.type() === "error" &&
        !/favicon|401|ERR_INTERNET_DISCONNECTED|WebSocket|ERR_NETWORK_CHANGED/.test(
          m.text(),
        )
      )
        errors.push(m.text());
    });
    await p.goto("http://localhost:5173");
    await p.locator("[name=email]").waitFor();
    if (!i) await shot(p, "login");
    await p.fill("[name=email]", process.env.DEMO_EMAIL);
    if (!i) {
      await p.fill("[name=password]", "wrong");
      await click(p, "Sign in");
      await p.getByText("Incorrect email or password").waitFor();
    }
    await p.fill("[name=password]", process.env.DEMO_PASSWORD);
    await click(p, "Sign in");
    await p.getByText("● Live").waitFor();
    await p.locator("tbody tr").first().waitFor();
  }
  const [a, b] = pages;
  const row = (p) => p.locator("tr").filter({ hasText: name });
  const count = async (key) =>
    Number(await b.locator('[data-count="' + key + '"]').innerText());
  const total = await count("Total Equipment"),
    op = await count("Operational"),
    maintenance = await count("Under Maintenance");
  await shot(a, "dashboard");
  await click(a, "Add equipment");
  await a.fill("[name=name]", "  ");
  await click(a, "Save");
  await a.getByText("Name cannot be blank").waitFor();
  await a.fill("[name=name]", name);
  await a.selectOption("[name=type]", "Camera");
  await click(a, "Cancel");
  await click(a, "Add equipment");
  await a.fill("[name=name]", name);
  await a.selectOption("[name=type]", "Camera");
  await shot(a, "add");
  await click(a, "Save");
  await row(b).waitFor();
  assert.equal(await count("Total Equipment"), total + 1);
  assert.equal(await count("Operational"), op + 1);
  await a.reload();
  await click(a, "Edit " + name);
  await a.selectOption("[name=status]", "Under Maintenance");
  await shot(a, "edit");
  await click(a, "Save");
  for (const p of pages) {
    await row(p)
      .getByText(/Under Maintenance/)
      .waitFor();
    assert.equal(await row(p).count(), 1);
  }
  assert.equal(await count("Under Maintenance"), maintenance + 1);
  assert.equal(await count("Operational"), op);
  await shot(a, "sender");
  await shot(b, "receiver");
  await b.setViewportSize({ width: 390, height: 844 });
  await shot(b, "mobile");
  assert.ok(
    await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await b.fill("[aria-label=Search]", name);
  await b.selectOption('[aria-label="Filter type"]', "Camera");
  assert.equal(await b.locator("tbody tr").count(), 1);
  await b.selectOption('[aria-label="Filter status"]', "Offline");
  assert.equal(await b.locator("tbody tr").count(), 0);
  await click(b, "Clear filters");
  await b.context().setOffline(true);
  await b.getByText(/Disconnected/).waitFor({ timeout: 50000 });
  await click(a, "Edit " + name);
  await a.selectOption("[name=status]", "Offline");
  await click(a, "Save");
  await row(a)
    .getByText(/Offline/)
    .waitFor();
  await b.context().setOffline(false);
  await b.getByText("● Live").waitFor();
  await row(b)
    .getByText(/Offline/)
    .waitFor();
  await click(a, "Delete " + name);
  await click(a, "Delete");
  for (const p of pages) {
    await row(p).waitFor({ state: "detached" });
    await click(p, "Log out");
    await p.reload();
    await p.locator("[name=email]").waitFor();
  }
  assert.deepEqual(errors, []);
  console.log("Two contexts passed", total);
} finally {
  await browser.close();
}
