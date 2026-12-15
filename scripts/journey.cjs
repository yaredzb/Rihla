const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
require("node:fs").mkdirSync("screens", { recursive: true });
const port = 8127,
  url = "http://127.0.0.1:" + port;
const service = spawn(
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python",
  ["-m", "uvicorn", "api.main:app", "--port", String(port)],
  {
    env: {
      ...process.env,
      RIHLA_DB: path.join("screens", randomUUID() + ".sqlite"),
      OPENAI_API_KEY: "",
    },
    windowsHide: true,
    stdio: "inherit",
  },
);
(async () => {
  let browser;
  try {
    browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || "msedge",
      headless: true,
    });
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.setDefaultTimeout(12000);
    for (let i = 0; i < 40; i++) {
      try {
        if ((await fetch(url)).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 500));
    }
    await page.goto(url);
    const text = (s) => page.getByText(s, { exact: true }).first();
    const shot = async (name) => {
      await page.waitForTimeout(500);
      await page.screenshot({ path: "screens/" + name + ".jpg" });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        name + " overflows",
      );
    };
    await text("Plan my journey").waitFor();
    await page.setViewportSize({ width: 1440, height: 960 });
    await shot("desktop");
    await text("Profile").click();
    await shot("profile-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("profile-mobile");
    await text("Edit profile").click();
    await page.getByLabel("Display name").fill("Aisha Ali");
    await page.getByLabel("Travellers").fill("4");
    await page.getByLabel("Planning priority").selectOption({label:"Most convenient"});
    await text("Save changes").click();
    await page.getByLabel("Save Al Mirfa",{exact:true}).click();
    await page.reload();
    await text("Aisha Ali").waitFor();
    await text("4 travellers").waitFor();
    await page.getByLabel("Unsave Al Mirfa",{exact:true}).waitFor();
    await text("Add to journey").click();
    assert.equal(await page.getByLabel("Travellers").inputValue(),"4");
    await text("Explore").click();
    await shot("mobile");
    await page.getByLabel("Next destination").click();
    await shot("dunes");
    await text("Market").click();
    await shot("market");
    await text("Add to basket").click();
    await text("Journey").click();
    await page.locator("input[type=file]").setInputFiles({
      name: "list.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("2 kg dates\n1 tent"),
    });
    await text("Check suggestions").waitFor();
    await page.locator(".review input[type=checkbox]").first().check();
    await text("Apply reviewed details").click();
    await text("Load sample trip").click();
    await text("Continue to checkout").waitFor();
    await page.locator(".option", { hasText: "Best value" }).click();
    await text("Continue to checkout").waitFor();
    await page.locator(".option", { hasText: "Community first" }).click();
    await text("Continue to checkout").waitFor();
    await page.locator("#results").scrollIntoViewIfNeeded();
    await shot("route");
    await text("Continue to checkout").click();
    await text("Confirm demo order").click();
    await text("Order confirmed").waitFor();
    await shot("profile-order");
    await text("Track order").click();
    await text("Repeat with current prices").waitFor();
    const state = async () => await (await fetch(url + "/api/state")).json();
    const order = (await state()).orders[0];
    assert(order.plan.items.length >= 4);
    assert(new Set(order.plan.items.map((i) => i.vendor)).size > 1);
    await page.locator("footer").getByText("Business").click();
    await page
      .getByLabel("Select business")
      .selectOption(order.plan.items[0].vendor);
    await text("Mark preparing").click();
    await text("Mark ready").waitFor();
    await shot("business");
    await page.locator("footer").getByText("Supply").click();
    await page.getByLabel("Add product").selectOption("dates");
    await text("Schedule current list").click();
    await text("Approve quote").click();
    await text("Order confirmed").waitFor();
    await shot("supply");
    assert.equal((await state()).orders.length, 2);
    await page.reload();
    await text("Order confirmed").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Passed mobile visitor, upload, checkout, supplier, supply approval and persistence",
    );
  } finally {
    await browser?.close();
    service.kill();
  }
})();
