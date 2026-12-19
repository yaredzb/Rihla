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
      GEMINI_API_KEY: "",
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
    await text("Plan my trip").waitFor();
    await page.setViewportSize({ width: 1440, height: 960 });
    await shot("desktop");
    // On every slide the headline stays clear of the menu.
    for (let i = 0; i < 5; i++) {
      assert(
        await page.evaluate(
          () =>
            document.querySelector(".caption.pitch").getBoundingClientRect()
              .top >=
            document.querySelector("header").getBoundingClientRect().bottom,
        ),
        "headline overlaps the menu on slide " + (i + 1),
      );
      await page.getByLabel("Next destination").click();
    }
    // The walkthrough starts by itself once it scrolls into view.
    assert.equal(await page.locator("video").count(), 0);
    await page.locator(".walk-frame").scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => document.querySelector("video")?.currentTime > 0.5,
    );
    // Explore stays short, with everything one click away.
    const places = page.locator("#discover article");
    assert.equal(await places.count(), 11);
    // The row moves by itself, and the arrow moves it on request.
    const row = page.locator(".reel-row");
    await page.mouse.move(5, 5);
    await row.scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => document.querySelector(".reel-row").scrollLeft > 100,
    );
    const before = await row.evaluate((e) => e.scrollLeft);
    await page.getByLabel("Next places").click();
    await page.waitForFunction(
      (x) => document.querySelector(".reel-row").scrollLeft > x + 100,
      before,
    );
    await page.locator("#discover .tabs").getByText("Oasis").click();
    assert((await places.count()) < 11);
    await text("See the whole year").click();
    await text("Al Dhafra Watersports Festival").waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await text("Profile").click();
    await shot("profile-desktop");
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("profile-mobile");
    await text("Edit profile").click();
    await page.getByLabel("Display name").fill("Aisha Ali");
    await page.getByLabel("Travellers").fill("4");
    await page
      .getByLabel("Planning priority")
      .selectOption({ label: "Most convenient" });
    await text("Save changes").click();
    await page.getByLabel("Save Al Mirfa", { exact: true }).click();
    await page.reload();
    await text("Aisha Ali").waitFor();
    await text("4 travellers").waitFor();
    await page.getByLabel("Unsave Al Mirfa", { exact: true }).waitFor();
    await text("Add to journey").click();
    assert.equal(await page.getByLabel("Travellers").inputValue(), "4");
    await text("Explore").click();
    await shot("mobile");
    await page.getByLabel("Next destination").click();
    await shot("dunes");
    await text("Market").click();
    await shot("market");
    await text("Add to basket").click();
    // Anything already picked joins the trip; the list adds to it.
    await text("Continue").click();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await text("Tell us about your trip").waitFor();
    await page.locator("input[type=file]").setInputFiles({
      name: "list.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("2 kg dates\n1 tent\ncharcoal"),
    });
    await text("Check your trip").waitFor();
    await text("You wrote “1 tent”").waitFor();
    await text("None of these").click();
    await shot("check");
    const draft = () =>
      page.evaluate(() => JSON.parse(localStorage["rihla-v1"]).trip);
    const mine = await draft();
    assert(mine.lines.some((l) => l.item === "tent" && l.qty === 1));
    assert(!mine.lines.some((l) => l.item === "coffee"));
    // The example must never touch the visitor's own draft.
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await text("See an example").click();
    await text("Each card is a complete plan").waitFor();
    await shot("example");
    await text("Explore").click();
    await text("Plan my trip").waitFor();
    assert.deepEqual(await draft(), mine);
    await text("See an example").click();
    await text("Skip tips").click();
    await text("Continue to checkout").waitFor();
    await page.locator(".option", { hasText: "Best value" }).click();
    await text("Continue to checkout").waitFor();
    await page.locator(".option", { hasText: "Community first" }).click();
    await text("Continue to checkout").waitFor();
    await shot("route");
    // Three days read as three days, and a shared link restores the same trip.
    assert.equal(await page.locator(".itinerary section").count(), 3);
    const link = await page.evaluate(async () => {
      let copied = "";
      navigator.clipboard.writeText = async (s) => void (copied = s);
      navigator.share = undefined;
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("Share this trip"))
        .click();
      await new Promise((r) => setTimeout(r, 100));
      return copied;
    });
    const maps = await page.locator(".trip-links a").getAttribute("href");
    assert(
      maps.startsWith("https://www.google.com/maps/dir/?api=1&origin=24."),
    );
    const guest = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    guest.on("pageerror", (e) => errors.push(String(e)));
    await guest.goto(link);
    await guest.getByText("Shared trip").waitFor();
    await guest.locator(".itinerary section").nth(2).waitFor();
    const sent = await draft();
    const got = await guest.evaluate(
      () => JSON.parse(localStorage["rihla-v1"]).trip,
    );
    assert.deepEqual(
      got.lines.map((l) => [l.item, l.qty]),
      sent.lines.map((l) => [l.item, l.qty]),
    );
    assert.deepEqual(
      [got.stops, got.days, got.budget, got.weights],
      [sent.stops, sent.days, sent.budget, sent.weights],
    );
    await guest.goto(url + "/#Trip/broken");
    await guest
      .getByText("This trip link isn’t complete.", { exact: false })
      .waitFor();
    await guest.close();
    await text("Continue to checkout").click();
    await text("Confirm demo order").click();
    await text("Your order is confirmed").waitFor();
    await text("Where to collect").waitFor();
    await shot("collect");
    assert.deepEqual(await draft(), mine);
    await text("Track this order").click();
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
    await text("Make this a repeat order").click();
    await text("Schedule this list").click();
    await text("Approve quote").click();
    await text("See deliveries").click();
    await text("Order confirmed").waitFor();
    await shot("supply");
    // Each portal link opens its own section and marks itself.
    for (const [portal, links] of [
      [
        "Business",
        { Catalogue: "Catalogue", Sales: "Sales", Orders: "Orders to prepare" },
      ],
      [
        "Supply",
        {
          "Repeat orders": "Repeat orders",
          "Local impact": "Local impact",
          "New order": "New order",
          Deliveries: "Deliveries",
        },
      ],
    ]) {
      await page.locator("footer").getByText(portal).click();
      for (const [link, title] of Object.entries(links)) {
        await page.locator("nav").getByText(link, { exact: true }).click();
        await page.locator("h1", { hasText: title }).waitFor();
        assert.equal(
          await page.locator("nav [aria-current]").innerText(),
          link,
        );
      }
    }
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
