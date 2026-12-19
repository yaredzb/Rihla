// Records the "How RIHLA works" film from the real app.
//
//   node scripts/record-walkthrough.mjs            build, serve, record, encode
//   node scripts/record-walkthrough.mjs --no-build reuse the last build
//   node scripts/record-walkthrough.mjs --debug    also save a screenshot per step
//
// Needs: Python venv in ../.venv, Ollama with RIHLA_LOCAL_MODEL (for the agent step),
// Playwright's Chromium, and ffmpeg on PATH. A fresh API and database are used every
// time, so the recording never touches real data. Output: public/film/walkthrough.mp4,
// public/film/poster.jpg and public/film/walkthrough.json (chapters + captions).
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const root = path.resolve(app, "..");
const args = new Set(process.argv.slice(2));
const API_PORT = 8019;
const WEB_PORT = 3219;
const BASE = `http://127.0.0.1:${WEB_PORT}`;
const work = mkdtempSync(path.join(tmpdir(), "rihla-film-"));
const frames = path.join(work, "frames");
mkdirSync(frames);

const children = [];
function run(cmd, argv, opts) {
  const p = spawn(cmd, argv, { stdio: "inherit", windowsHide: true, shell: process.platform === "win32", ...opts });
  children.push(p);
  return p;
}
async function waitFor(url, ms = 90_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const env = { ...process.env, RIHLA_API: `http://127.0.0.1:${API_PORT}` };
run(path.join(root, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python"), ["-m", "uvicorn", "api.main:app", "--port", String(API_PORT)], {
  cwd: root,
  shell: false,
  env: { ...process.env, RIHLA_DB: path.join(work, "film.sqlite"), RIHLA_BUSINESS_INVITE: "" },
});
if (!args.has("--no-build")) {
  const b = spawnSync("npx", ["next", "build"], { cwd: app, env, stdio: "inherit", shell: true });
  if (b.status) throw new Error("Build failed");
}
run("npx", ["next", "start", "-p", String(WEB_PORT)], { cwd: app, env });

// ---------------------------------------------------------------- recording state
const marks = []; // { at, chapter?, caption? }
const cuts = []; // [from, to] in seconds — waiting time removed from the film
const now = () => Date.now() / 1000;
const chapter = (id, caption) => marks.push({ at: now(), chapter: id, caption });
const caption = (text) => marks.push({ at: now(), caption: text });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let shot = 0;

let page;
let mouse = { x: 640, y: 360 };

async function debug(label) {
  if (args.has("--debug")) await page.screenshot({ path: path.join(app, "scripts", `.debug-${String(++shot).padStart(2, "0")}-${label}.png`) });
}

/** Glide the (drawn) cursor to an element and click it, like a person would. */
async function click(locator, { wait = 450, hover = 250 } = {}) {
  await locator.waitFor({ state: "visible", timeout: 20_000 });
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  const to = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(to.x, to.y, { steps: Math.max(12, Math.round(Math.hypot(to.x - mouse.x, to.y - mouse.y) / 18)) });
  mouse = to;
  await pause(hover);
  await page.mouse.down();
  await pause(70);
  await page.mouse.up();
  await pause(wait);
}
async function type(locator, text, delay = 45) {
  await click(locator, { wait: 150 });
  await locator.pressSequentially(text, { delay });
  await pause(300);
}
/** Scroll the page smoothly by dy pixels. */
async function scroll(dy, ms = 900) {
  const n = Math.max(8, Math.round(ms / 30));
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, dy / n);
    await pause(ms / n);
  }
}
/** Time spent waiting on the network or the model is cut from the film. */
async function cut(fn) {
  const from = now();
  await fn();
  cuts.push([from + 0.4, now() - 0.2]);
}
async function go(url) {
  await page.goto(BASE + url, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
  await page.mouse.move(mouse.x, mouse.y);
}

try {
  await waitFor(`http://127.0.0.1:${API_PORT}/api/state`);
  await waitFor(BASE);

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, reducedMotion: "no-preference" });
  // A visible cursor and click ripple: headless video has neither.
  await context.addInitScript(() => {
    const css = `#film-cursor{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transition:none;will-change:transform}
      #film-cursor svg{filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
      .film-ripple{position:fixed;z-index:2147483646;pointer-events:none;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;
        background:rgba(122,30,46,.28);border:2px solid rgba(122,30,46,.55);animation:film-r .5s ease-out forwards}
      @keyframes film-r{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}
      nextjs-portal{display:none!important}`;
    const install = () => {
      if (document.getElementById("film-cursor")) return;
      const s = document.createElement("style");
      s.textContent = css;
      document.head.appendChild(s);
      const c = document.createElement("div");
      c.id = "film-cursor";
      c.innerHTML = `<svg width="22" height="26" viewBox="0 0 22 26"><path d="M2 2l17 10.5-7.6 1.6L15.5 23l-3.3 1.5-4.1-8.9L2 20.6z" fill="#fff" stroke="#1b1b1b" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
      document.documentElement.appendChild(c);
      const pos = JSON.parse(sessionStorage.getItem("film-cursor") || "[640,360]");
      c.style.transform = `translate(${pos[0]}px,${pos[1]}px)`;
      addEventListener("mousemove", (e) => {
        c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
        sessionStorage.setItem("film-cursor", JSON.stringify([e.clientX, e.clientY]));
      }, true);
      addEventListener("mousedown", (e) => {
        const r = document.createElement("div");
        r.className = "film-ripple";
        r.style.left = e.clientX + "px";
        r.style.top = e.clientY + "px";
        document.documentElement.appendChild(r);
        setTimeout(() => r.remove(), 600);
      }, true);
    };
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", install);
    else install();
  });
  page = await context.newPage();

  // Frames come straight from Chrome's screencast, so text stays sharp.
  const cdp = await context.newCDPSession(page);
  const shots = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    const file = path.join(frames, `${String(shots.length).padStart(5, "0")}.jpg`);
    writeFileSync(file, Buffer.from(data, "base64"));
    shots.push({ file, at: metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });

  // Warm every page once so the recording shows no first-load delays.
  for (const u of ["/", "/discover", "/trip", "/account", "/bookings", "/business", "/business/register"]) await go(u);
  await go("/");
  await page.evaluate(() => localStorage.clear());
  await go("/");
  await pause(800);

  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const started = now();

  // ------------------------------------------------------------ 1. Ask or pick a place
  chapter("plan", "Start on Explore: ask the AI agent, or browse");
  await pause(1600);
  const composer = page.getByRole("textbox").first();
  caption("Describe your day in your own words");
  await type(composer, "A Liwa day for four: the date palm grove and the forts, with lunch");
  await click(page.getByRole("button", { name: "Send to RIHLA" }), { wait: 600 });
  caption("The AI agent searches, prices the route and proposes a plan");
  await cut(() => page.getByText("Proposed trip").last().waitFor({ timeout: 180_000 }));
  await pause(900);
  await debug("agent");
  const drawer = page.getByRole("dialog");
  await drawer.getByText("Proposed trip").last().scrollIntoViewIfNeeded();
  await pause(2200);
  caption("Nothing changes until you apply it");
  await click(drawer.getByRole("button", { name: /apply/i }).last(), { wait: 1200 });
  await debug("applied");
  await page.keyboard.press("Escape");
  await pause(600);

  caption("Or explore every place on the map");
  await click(page.getByRole("link", { name: "Discover", exact: true }).first(), { wait: 400 });
  await page.waitForURL("**/discover**");
  await cut(() => page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {}));
  await pause(1800);
  await debug("discover");
  await click(page.getByRole("button", { name: "Coast", exact: true }).first(), { wait: 1600 });
  const card = page.getByRole("button", { name: /Mirfa fishing harbour|Al Mirfa/ }).first();
  await click(card, { wait: 1800 });
  caption("Each place suggests what pairs well with it — often a family business");
  await debug("place");
  await scroll(320, 1100);
  await pause(1600);
  await scroll(-320, 700);

  // ------------------------------------------------------------ 2. Build the day
  chapter("trip", "My trip: your places first, then what to bring");
  await click(page.getByRole("link", { name: /My trip/ }).first(), { wait: 400 });
  await page.waitForURL("**/trip**");
  await pause(1800);
  await debug("trip");
  await scroll(420, 1200);
  caption("RIHLA suggests supplies for those places, from local suppliers on your route");
  await pause(1500);
  const want = page.locator("#want");
  await want.scrollIntoViewIfNeeded();
  await type(want, "honey");
  await pause(900);
  await debug("honey");
  await click(page.getByRole("button", { name: /^Add/ }).first(), { wait: 900 });
  caption("Plan it: the route, timings, pickups and the full cost");
  const plan = page.getByRole("button", { name: /Plan my route/ }).first();
  await click(plan, { wait: 300 });
  await cut(() => page.locator("#itinerary").waitFor({ timeout: 60_000 }));
  await pause(600);
  await page.locator("#itinerary").scrollIntoViewIfNeeded();
  await pause(2200);
  await debug("plan");
  await scroll(500, 1400);
  await pause(1400);

  // ------------------------------------------------------------ 3. Book, follow, rate
  chapter("book", "Book it: sign in once, pay at pickup");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await pause(800);
  await click(page.getByRole("link", { name: /Sign in to book/ }).first(), { wait: 300 });
  await page.waitForURL("**/account**");
  await pause(900);
  await click(page.getByRole("tab", { name: "Create account" }), { wait: 400 });
  await type(page.locator("#r-name"), "Mariam", 70);
  await type(page.locator("#r-email"), "mariam@example.com", 25);
  await type(page.locator("#r-password"), "liwa-film-2026", 20);
  await click(page.locator("form").filter({ has: page.locator("#r-name") }).locator("button[type=submit]"), { wait: 300 });
  await cut(() => page.waitForURL("**/trip**", { timeout: 20_000 }).catch(() => page.waitForURL("**/bookings**")));
  if (page.url().includes("/bookings")) await go("/trip");
  await pause(1200);
  if (!(await page.getByRole("button", { name: /Book this trip/ }).count())) {
    await click(page.getByRole("button", { name: /Plan my route/ }).first(), { wait: 300 });
    await cut(() => page.getByRole("button", { name: /Book this trip/ }).first().waitFor({ timeout: 60_000 }));
  }
  await debug("signed-in");
  await click(page.getByRole("button", { name: /Book this trip/ }).first(), { wait: 1600 });
  await debug("checkout");
  await click(page.getByRole("button", { name: /Confirm/ }).last(), { wait: 300 });
  await cut(() => page.getByText("Your trip is booked").waitFor({ timeout: 30_000 }));
  await pause(1600);
  caption("Follow each supplier as they prepare your order");
  await click(page.getByRole("link", { name: /Track my booking/ }).or(page.getByRole("button", { name: /Track my booking/ })).first(), { wait: 300 });
  await page.waitForURL("**/bookings**");
  await pause(2400);
  await debug("bookings");
  caption("Rate the places and family businesses you visit");
  await click(page.getByRole("button", { name: /^Rate / }).first(), { wait: 900 });
  await click(page.getByRole("radio", { name: /5/ }).or(page.getByRole("button", { name: /5 stars?/i })).first(), { wait: 400 });
  await type(page.locator("#rate-comment"), "Warm welcome and a delicious home-cooked lunch.", 22);
  await click(page.getByRole("button", { name: /Post|Save|Submit/ }).last(), { wait: 1400 });
  await debug("rated");

  // ------------------------------------------------------------ 4. Businesses
  chapter("business", "Run a family business? Put it on the map");
  await click(page.getByRole("button", { name: /Mariam|Account/ }).first(), { wait: 500 });
  await click(page.getByRole("menuitem", { name: /Sign out/ }), { wait: 600 });
  await go("/business/register");
  await pause(1500);
  await debug("register");
  // Claim the listing Mariam just ordered from, so its orders appear in the workspace.
  await click(page.getByText("Claim an existing listing"), { wait: 500 });
  await click(page.getByRole("combobox").filter({ hasText: "Choose a listing" }), { wait: 500 });
  await click(page.getByRole("option", { name: /Mirfa Family Kitchen/ }), { wait: 700 });
  await click(page.getByRole("button", { name: /Next|Continue/ }).last(), { wait: 900 });
  caption("Drop a pin where visitors can find you, and add a phone number");
  await debug("location");
  const map = page.locator(".maplibregl-canvas").first();
  if (await map.count()) {
    const b = await map.boundingBox();
    await page.mouse.move(b.x + b.width * 0.42, b.y + b.height * 0.62, { steps: 20 });
    await pause(200);
    await page.mouse.down();
    await page.mouse.up();
    await pause(900);
  }
  await type(page.locator("#ph"), "+971 50 123 4567", 40);
  await click(page.getByRole("button", { name: /Next|Continue/ }).last(), { wait: 800 });
  await type(page.locator("#on"), "Aisha", 70);
  await type(page.locator("#oe"), "mirfakitchen@example.com", 25);
  await type(page.locator("#op"), "liwa-grove-2026", 20);
  await click(page.getByRole("button", { name: /Create my workspace/ }), { wait: 300 });
  await cut(() => page.waitForURL(/\/business(\?|$)/, { timeout: 20_000 }));
  await pause(1600);
  await debug("workspace");
  caption("New orders arrive in the workspace — move them along as you prepare them");
  const ws = (name) => page.getByRole("navigation", { name: "Workspace" }).getByRole("button", { name });
  await click(ws(/Orders/), { wait: 1500 });
  await debug("orders");
  const advance = page.getByRole("button", { name: /Start preparing/ }).first();
  if (await advance.count()) await click(advance, { wait: 1600 });
  caption("Keep stock and customers up to date in one place");
  await click(ws(/Customers/), { wait: 1800 });
  await click(ws(/Inventory/), { wait: 2000 });
  await debug("customers");

  // ------------------------------------------------------------ end
  // Closing remark: back to Explore, then an end card over it.
  chapter("end");
  await go("/");
  await pause(1400);
  await page.evaluate(() => {
    const card = document.createElement("div");
    card.style.cssText =
      "position:fixed;inset:0;z-index:2147483640;display:grid;place-items:center;text-align:center;opacity:0;transition:opacity .9s ease;" +
      "background:radial-gradient(ellipse at 50% 35%, color-mix(in oklab, var(--garnet) 70%, transparent), transparent 62%), var(--ink);color:var(--paper)";
    card.innerHTML = `
      <div style="transform:translateY(10px);transition:transform 1.2s ease" id="film-end">
        <img src="/icon.svg" alt="" style="width:84px;height:84px;margin:0 auto 22px;border-radius:22px;box-shadow:0 18px 40px rgba(0,0,0,.35)">
        <p style="font-family:Amiri,serif;font-size:30px;color:var(--opal);margin:0">رحلة سعيدة</p>
        <h1 style="font-family:var(--font-serif);font-size:54px;line-height:1.1;margin:10px 0 0;font-weight:500">Your day out in Al Dhafra<br>starts with one place.</h1>
        <p style="font-family:var(--font-sans);font-size:19px;margin:18px auto 0;max-width:620px;color:color-mix(in oklab, var(--paper) 75%, transparent)">
          Plan it with the AI agent, book from the families along your route, and rate where you went.</p>
        <p style="font-family:var(--font-sans);font-size:15px;letter-spacing:.28em;text-transform:uppercase;margin-top:30px;color:var(--copper)">Start planning on RIHLA</p>
      </div>`;
    document.body.appendChild(card);
    requestAnimationFrame(() => {
      card.style.opacity = "1";
      card.querySelector("#film-end").style.transform = "none";
    });
  });
  await pause(5200);

  await cdp.send("Page.stopScreencast");
  await pause(300);
  await browser.close();

  // ---------------------------------------------------------- encode
  // Map wall-clock time to film time, removing the cut ranges.
  const filmTime = (t) => {
    let removed = 0;
    for (const [a, b] of cuts) if (b > a) removed += Math.max(0, Math.min(t, b) - a);
    return t - started - removed;
  };
  const inCut = (t) => cuts.some(([a, b]) => t > a && t < b);
  const kept = shots.filter((s) => s.at >= started && !inCut(s.at));
  const end = now();
  const lines = ["ffconcat version 1.0"];
  kept.forEach((s, i) => {
    const next = kept[i + 1] ? filmTime(kept[i + 1].at) : filmTime(end);
    lines.push(`file '${s.file.replace(/\\/g, "/")}'`, `duration ${Math.max(0.001, next - filmTime(s.at)).toFixed(3)}`);
  });
  lines.push(`file '${kept.at(-1).file.replace(/\\/g, "/")}'`);
  writeFileSync(path.join(work, "list.ffconcat"), lines.join("\n"));
  const out = path.join(app, "public", "film");
  mkdirSync(out, { recursive: true });
  const ff = spawnSync(
    "ffmpeg",
    ["-y", "-f", "concat", "-safe", "0", "-i", path.join(work, "list.ffconcat"), "-vf", "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p",
      "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-tune", "stillimage", "-movflags", "+faststart", "-an", path.join(out, "walkthrough.mp4")],
    { stdio: "inherit" },
  );
  if (ff.status) throw new Error("ffmpeg failed");
  spawnSync("ffmpeg", ["-y", "-ss", "1", "-i", path.join(out, "walkthrough.mp4"), "-frames:v", "1", "-q:v", "3", path.join(out, "poster.jpg")], { stdio: "inherit" });

  const total = filmTime(end);
  const timeline = marks.map((m) => ({ ...m, at: +filmTime(m.at).toFixed(2) }));
  const chapters = timeline.filter((m) => m.chapter).map((m, i, all) => ({ id: m.chapter, start: m.at, end: all[i + 1]?.at ?? +total.toFixed(2) }));
  const captions = timeline.filter((m) => m.caption).map((m) => ({ at: m.at, text: m.caption }));
  writeFileSync(
    path.join(out, "walkthrough.json"),
    JSON.stringify({ duration: +total.toFixed(2), chapters, captions }, null, 2) + "\n",
  );
  console.log(`Film: ${total.toFixed(1)} s, ${kept.length} frames, ${cuts.length} waits removed`);
} finally {
  for (const c of children) {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(c.pid), "/T", "/F"], { stdio: "ignore" });
    else c.kill();
  }
  rmSync(work, { recursive: true, force: true });
}
