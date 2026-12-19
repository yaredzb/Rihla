// Records the front-page walkthrough from the real app.
//   node scripts/record.cjs wide      node scripts/record.cjs phone
// Build the site first. Frames go to screens/, results to web/public/video/.
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const kind = process.argv[2] === "phone" ? "phone" : "wide";
const phone = kind === "phone";
const view = phone
  ? { width: 390, height: 700, scale: 2, strip: 190, bitrate: 1.1e6 }
  : { width: 1280, height: 720, scale: 1.25, strip: 100, bitrate: 2.4e6 };
const port = phone ? 8152 : 8151;
const url = "http://127.0.0.1:" + port;
const temp = path.join("screens", "video-" + kind);
fs.rmSync(temp, { recursive: true, force: true });
fs.mkdirSync(temp, { recursive: true });
fs.mkdirSync("web/public/video", { recursive: true });
const service = spawn(
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python",
  ["-m", "uvicorn", "api.main:app", "--port", String(port)],
  {
    env: { ...process.env, RIHLA_DB: path.join(temp, "demo.sqlite") },
    windowsHide: true,
    stdio: "ignore",
  },
);

const request =
  "Family of five visiting Liwa for three days, AED 1500. " +
  "Date palm grove, Liwa heritage walk, forts of the Liwa crescent and Tel Moreeb.\n" +
  "2 kg dates, 1 tent, 3 packs water, 5 chicken machboos";

// Runs in the browser: draws each frame with its caption and encodes H.264.
async function encode({
  frames,
  captions,
  length,
  width,
  height,
  strip,
  bitrate,
  phone,
}) {
  const FPS = 30;
  const canvas = new OffscreenCanvas(width, height + strip);
  const g = canvas.getContext("2d", { alpha: false });
  const css = getComputedStyle(document.documentElement);
  const serif = css.getPropertyValue("--serif") || "serif";
  const sans = getComputedStyle(document.body).fontFamily;
  await document.fonts.ready;
  const chunks = [];
  let description, failed;
  const encoder = new VideoEncoder({
    output: (c, meta) => {
      const data = new Uint8Array(c.byteLength);
      c.copyTo(data);
      chunks.push({ data, key: c.type === "key", at: c.timestamp });
      if (meta?.decoderConfig?.description)
        description = new Uint8Array(meta.decoderConfig.description);
    },
    error: (e) => (failed = e),
  });
  encoder.configure({
    codec: "avc1.640029",
    width,
    height: height + strip,
    bitrate,
    framerate: FPS,
    avc: { format: "avc" },
  });
  const wrap = (text, room) => {
    const lines = [""];
    for (const word of text.split(" ")) {
      const next = (lines[lines.length - 1] + " " + word).trim();
      if (g.measureText(next).width > room) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    return lines;
  };
  const caption = ({ step, title, text }) => {
    g.fillStyle = "#123743";
    g.fillRect(0, height, width, strip);
    g.textBaseline = "middle";
    const pad = phone ? 36 : 50;
    const line = phone ? 38 : 34;
    let x = pad;
    const middle = height + strip / 2;
    if (step) {
      const r = phone ? 34 : 27;
      g.fillStyle = "#f3f3ef";
      g.beginPath();
      g.arc(x + r, phone ? height + 58 : middle, r, 0, 7);
      g.fill();
      g.fillStyle = "#123743";
      g.textAlign = "center";
      g.font = `700 ${phone ? 34 : 28}px ${sans}`;
      g.fillText(step, x + r, (phone ? height + 58 : middle) + 2);
      g.textAlign = "left";
      x += r * 2 + 20;
    }
    g.fillStyle = "#f3f3ef";
    g.font = `500 ${phone ? 44 : 40}px ${serif}`;
    if (phone) {
      g.fillText(title, x, height + 58);
      g.font = `400 29px ${sans}`;
      wrap(text, width - pad * 2).forEach((l, i) =>
        g.fillText(l, pad, height + 115 + i * line),
      );
    } else {
      g.fillText(title, x, middle);
      x += g.measureText(title).width + 34;
      g.font = `400 26px ${sans}`;
      g.fillText(text, x, middle + 2);
      if (x + g.measureText(text).width > width - 20)
        throw Error("Caption too long: " + text);
    }
  };
  const samples = [];
  let f = 0,
    c = 0,
    drawn = "",
    held = 0,
    keyed = -99,
    image,
    loaded = -1;
  const total = Math.round(length * FPS);
  for (let n = 0; n < total; n++) {
    const now = n / FPS;
    while (frames[f + 1] <= now) f++;
    while (captions[c + 1]?.at <= now) c++;
    const id = f + "/" + c;
    // Unchanged pictures are stored once and held, which keeps the file small.
    if (id === drawn && n - held < FPS) continue;
    if (loaded !== f) {
      image?.close();
      image = await createImageBitmap(
        await (await fetch("/__frame/" + f)).blob(),
      );
      loaded = f;
    }
    g.drawImage(image, 0, 0, width, height);
    caption(captions[c]);
    const frame = new VideoFrame(canvas, {
      timestamp: Math.round((n * 1e6) / FPS),
    });
    const key = n - keyed >= FPS * 2;
    encoder.encode(frame, { keyFrame: key });
    frame.close();
    if (key) keyed = n;
    samples.push(n);
    drawn = id;
    held = n;
    if (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 4));
  }
  await encoder.flush();
  if (failed) throw failed;
  if (chunks.length !== samples.length) throw Error("Lost frames");
  if (chunks.some((x, i) => i && x.at <= chunks[i - 1].at))
    throw Error("Reordered");

  // Minimal MP4 container, index first so playback can start while loading.
  const u32 = (...v) =>
    v.flatMap((x) => [
      (x >>> 24) & 255,
      (x >>> 16) & 255,
      (x >>> 8) & 255,
      x & 255,
    ]);
  const u16 = (...v) => v.flatMap((x) => [(x >> 8) & 255, x & 255]);
  const str = (s) => [...s].map((x) => x.charCodeAt(0));
  const zero = (n) => Array(n).fill(0);
  const box = (name, ...parts) => {
    const body = parts.flat();
    return [...u32(body.length + 8), ...str(name), ...body];
  };
  const H = height + strip;
  const matrix = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
  const spans = samples.map((n, i) => (samples[i + 1] ?? total) - n);
  const moov = (offset) =>
    box(
      "moov",
      box(
        "mvhd",
        u32(0, 0, 0, FPS, total, 0x10000),
        u16(0x100, 0),
        zero(8),
        matrix,
        zero(24),
        u32(2),
      ),
      box(
        "trak",
        box(
          "tkhd",
          u32(3, 0, 0, 1, 0, total),
          zero(8),
          u16(0, 0, 0, 0),
          matrix,
          u32(width * 65536, H * 65536),
        ),
        box(
          "mdia",
          box("mdhd", u32(0, 0, 0, FPS, total), u16(0x55c4, 0)),
          box("hdlr", u32(0, 0), str("vide"), zero(12), str("video\0")),
          box(
            "minf",
            box("vmhd", u32(1), zero(8)),
            box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
            box(
              "stbl",
              box(
                "stsd",
                u32(0, 1),
                box(
                  "avc1",
                  zero(6),
                  u16(1),
                  zero(16),
                  u16(width, H),
                  u32(0x480000, 0x480000, 0),
                  u16(1),
                  zero(32),
                  u16(24, 0xffff),
                  box("avcC", [...description]),
                ),
              ),
              box(
                "stts",
                u32(0, spans.length, ...spans.flatMap((s) => [1, s])),
              ),
              box(
                "stss",
                u32(
                  0,
                  chunks.filter((x) => x.key).length,
                  ...chunks.flatMap((x, i) => (x.key ? [i + 1] : [])),
                ),
              ),
              box("stsc", u32(0, 1, 1, chunks.length, 1)),
              box(
                "stsz",
                u32(0, 0, chunks.length, ...chunks.map((x) => x.data.length)),
              ),
              box("stco", u32(0, 1, offset)),
            ),
          ),
        ),
      ),
    );
  const ftyp = box("ftyp", str("isom"), u32(512), str("isomiso2avc1mp41"));
  const start = ftyp.length + moov(0).length + 8;
  const size = chunks.reduce((a, x) => a + x.data.length, 0);
  const blob = new Blob([
    new Uint8Array([...ftyp, ...moov(start), ...u32(size + 8), ...str("mdat")]),
    ...chunks.map((x) => x.data),
  ]);
  return new Promise((done) => {
    const r = new FileReader();
    r.onload = () => done(r.result.split(",")[1]);
    r.readAsDataURL(blob);
  });
}

(async () => {
  let browser;
  try {
    for (let i = 0; i < 60; i++) {
      try {
        if ((await fetch(url + "/api/health")).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 400));
    }
    browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || "msedge",
      headless: true,
    });
    const context = await browser.newContext({
      viewport: { width: view.width, height: view.height },
      deviceScaleFactor: view.scale,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(url);
    await page.getByText("Plan my trip", { exact: true }).first().waitFor();
    await page.waitForLoadState("networkidle");
    // The video should not show its own player.
    await page.addStyleTag({ content: ".walk{visibility:hidden}" });
    // A drawn pointer, because recordings do not include the real one.
    await page.evaluate(
      ({ phone, x, y }) => {
        const dot = document.createElement("div");
        dot.id = "pointer";
        dot.innerHTML = phone
          ? ""
          : '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M2 2v22l6-5 4 9 4-2-4-8h8z" fill="#102934" stroke="#fff" stroke-width="2"/></svg>';
        dot.style.cssText =
          "position:fixed;z-index:9999;left:0;top:0;pointer-events:none;transition:transform .55s cubic-bezier(.4,0,.2,1);" +
          `transform:translate(${x}px,${y}px);` +
          (phone
            ? "width:38px;height:38px;margin:-19px;border-radius:50%;background:#933c3755;border:2px solid #fff;opacity:0"
            : "");
        document.documentElement.append(dot);
      },
      { phone, x: view.width * 0.6, y: view.height * 0.75 },
    );
    const pause = (ms) => page.waitForTimeout(ms);
    const captions = [];
    const say = (step, title, text) =>
      captions.push({ at: Date.now() / 1000, step, title, text });
    // Scroll smoothly until the element sits a given distance from the top.
    const scroll = async (locator, top, ms = 900) => {
      await locator.first().evaluate(
        (el, { top, ms }) =>
          new Promise((done) => {
            const from = scrollY;
            const to = Math.max(0, from + el.getBoundingClientRect().top - top);
            const start = performance.now();
            const tick = (now) => {
              const k = Math.min(1, (now - start) / ms);
              window.scrollTo({
                top:
                  from +
                  (to - from) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2),
                behavior: "instant",
              });
              if (k < 1) requestAnimationFrame(tick);
              else done();
            };
            requestAnimationFrame(tick);
          }),
        { top, ms },
      );
    };
    const click = async (locator) => {
      const el = locator.first();
      await el.waitFor();
      const box = await el.boundingBox();
      if (box.y < 60 || box.y + box.height > view.height - 130)
        await scroll(el, view.height * 0.45, 600);
      const b = await el.boundingBox();
      const x = b.x + Math.min(b.width / 2, 120);
      const y = b.y + Math.min(b.height / 2, 40);
      await page.evaluate(
        ({ x, y, phone }) => {
          const p = document.getElementById("pointer");
          if (phone) p.style.opacity = 1;
          p.style.transform = `translate(${x}px,${y}px)`;
        },
        { x, y, phone },
      );
      await pause(620);
      await page.evaluate(
        ({ x, y }) => {
          const ring = document.createElement("div");
          ring.style.cssText = `position:fixed;z-index:9998;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;border:3px solid #933c37;pointer-events:none`;
          document.documentElement.append(ring);
          ring
            .animate(
              [
                { transform: "scale(.3)", opacity: 1 },
                { transform: "scale(1.3)", opacity: 0 },
              ],
              420,
            )
            .finished.then(() => ring.remove());
        },
        { x, y },
      );
      await pause(120);
      await page.mouse.click(x, y);
      if (phone)
        await page.evaluate(() =>
          setTimeout(
            () => (document.getElementById("pointer").style.opacity = 0),
            250,
          ),
        );
    };
    const button = (name) => page.getByRole("button", { name });

    const cdp = await context.newCDPSession(page);
    const frames = [];
    let still = 0; // the moment used for the picture before playing
    cdp.on("Page.screencastFrame", (e) => {
      fs.writeFileSync(
        path.join(temp, frames.length + ".jpg"),
        Buffer.from(e.data, "base64"),
      );
      frames.push(e.metadata.timestamp);
      cdp
        .send("Page.screencastFrameAck", { sessionId: e.sessionId })
        .catch(() => {});
    });
    await cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 92,
      maxWidth: view.width * view.scale,
      maxHeight: view.height * view.scale,
    });

    // ---- The story
    say("", "RIHLA", "Plan an Al Dhafra trip and shop from local businesses");
    await pause(2800);
    await click(button("Plan my trip"));
    say("1", "Describe", "Say where you’re going and what you need");
    const area = page.getByLabel("Trip description");
    await area.waitFor();
    await pause(500);
    await click(area);
    await page.keyboard.type(request, { delay: 14 });
    await pause(700);
    await click(button(/^Continue/));
    await page.waitForURL(/check/);
    say("2", "Check", "See what RIHLA understood and fix anything");
    await pause(1800);
    await scroll(
      page.getByText("Shopping list", { exact: true }),
      phone ? 90 : 110,
      1200,
    );
    await pause(1900);
    await click(button("Compare plans"));
    say("3", "Compare", "Pick a full plan by price or local spending");
    await page.locator("#plan-options button").first().waitFor();
    await page.locator(".itinerary").waitFor({ state: "attached" });
    await pause(900);
    await scroll(page.locator("#plan-options"), phone ? 70 : 190, 900);
    await pause(1600);
    await click(page.locator("#plan-options").getByText(/Community first/i));
    await page
      .locator('#plan-options [aria-pressed="true"]')
      .filter({ hasText: /Community first/i })
      .first()
      .waitFor({ timeout: 4000 });
    still = Date.now() / 1000 + 1;
    await pause(2200);
    await scroll(page.locator("#plan-route"), 60, 1100);
    say("3", "Compare", "See your route, with the pickup on the way");
    await pause(1800);
    await scroll(page.locator(".itinerary"), phone ? 60 : 50, 1100);
    say("3", "Compare", "Follow the trip day by day");
    await pause(2400);
    await click(
      phone
        ? button(/^Checkout|^Continue to checkout/)
        : button(/Continue to checkout|^Checkout/),
    );
    await click(button(/Confirm demo order/));
    await page.waitForURL(/collect/);
    say("4", "Collect", "Know where to pick up, and who you supported");
    await page.getByText("Where to collect").waitFor();
    await pause(2600);
    if (phone) {
      await scroll(page.getByText("Who you supported"), 80, 1400);
      await pause(2200);
    }
    say(
      "",
      "Your turn",
      phone
        ? "Choose Plan my trip to start"
        : "Choose Plan my trip to start, or explore the example first",
    );
    await pause(2200);
    // ----
    const end = Date.now() / 1000;
    await cdp.send("Page.stopScreencast");
    assert.deepEqual(errors, []);

    const zero = captions[0].at;
    const studio = await context.newPage();
    await studio.route("**/__frame/*", (r) =>
      r.fulfill({
        contentType: "image/jpeg",
        path: path.join(temp, r.request().url().split("/").pop() + ".jpg"),
      }),
    );
    await studio.goto(url);
    await studio.getByText("Plan my trip", { exact: true }).first().waitFor();
    const data = await studio.evaluate(encode, {
      frames: frames.map((t) => t - zero),
      captions: captions.map((c) => ({ ...c, at: c.at - zero })),
      length: end - zero,
      width: view.width * view.scale,
      height: view.height * view.scale,
      strip: view.strip,
      bitrate: view.bitrate,
      phone,
    });
    const file = `web/public/video/rihla-${kind}.mp4`;
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    const index = Math.max(
      0,
      frames.findLastIndex((t) => t <= still),
    );
    fs.copyFileSync(
      path.join(temp, index + ".jpg"),
      `web/public/video/rihla-${kind}.jpg`,
    );
    console.log(
      kind,
      (end - zero).toFixed(1) + " s",
      frames.length + " frames",
      (fs.statSync(file).size / 1e6).toFixed(2) + " MB",
      captions.map((c) => c.title + "@" + (c.at - zero).toFixed(1)).join(" "),
    );
  } finally {
    await browser?.close();
    service.kill();
  }
})().catch((e) => {
  console.error(kind, e);
  process.exitCode = 1;
});
