const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 960 } });
    p.on("pageerror", console.error);
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 120));
    });
    await p.goto("http://127.0.0.1:8010");
    await p.waitForSelector(".hero", { timeout: 10000 });
    await p.evaluate(() => document.fonts.ready);
    for (const [width, height] of [
      [1440, 960],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(800);
      await p.screenshot({
        path: "screens/home" + width + ".jpg",
        quality: 86,
      });
    }
    await p.getByText("Plan my journey").click();
    await p.getByText("Load sample trip").click();
    await p.setViewportSize({ width: 1350, height: 960 });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: "screens/plan.jpg", quality: 82 });
  } finally {
    await b.close();
  }
})();
