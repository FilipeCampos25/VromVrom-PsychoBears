// Optional real-browser verification with Node built-ins only. No production dependencies.
// CHROME_PATH can select another Chromium executable. Screenshots go to ignored .tmp/.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile, mkdtemp, rm } from "node:fs/promises";
import { resolve, extname, sep, join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";

const root = resolve(import.meta.dirname, "..");
const prefix = "/VromVrom-PsychoBears";
const mime = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".ttf": "font/ttf", ".css": "text/css", ".png": "image/png" };
let breakRoad = false;
const server = createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, "http://local").pathname);
    if (path.startsWith(`${prefix}/`)) path = path.slice(prefix.length);
    if (breakRoad && path.endsWith("/road/1.png")) { res.writeHead(404).end(); return; }
    if (path.endsWith("/")) path += "index.html";
    const file = resolve(root, `.${path}`);
    if (!file.startsWith(root + sep)) throw new Error("Outside root");
    res.setHeader("Content-Type", mime[extname(file)] ?? "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    res.end(await readFile(file));
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(join(tmpdir(), "vrom-browser-"));
const chrome = spawn(process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
], { windowsHide: true, stdio: "ignore" });
let launchError;
chrome.on("error", (error) => { launchError = error; });
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
let socket;
try {
  let port;
  for (let i = 0; i < 100; i++) {
    if (launchError) throw launchError;
    try { port = (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]; break; }
    catch { await delay(100); }
  }
  assert.ok(port, "Chrome started");
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r, reject) => { socket.onopen = r; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map();
  let failures = [], imageRequests = [];
  socket.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) {
      const item = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) item.reject(new Error(JSON.stringify(msg.error))); else item.resolve(msg.result);
    } else {
      if (msg.method === "Runtime.exceptionThrown" ||
          (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") ||
          (msg.method === "Network.responseReceived" && msg.params.response.status >= 400)) failures.push(msg);
      if (msg.method === "Network.requestWillBeSent" && msg.params.type === "Image" && /\.png/.test(msg.params.request.url)) imageRequests.push(msg.params.request.url);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const waitFor = async (expression) => {
    for (let i = 0; i < 150; i++) { if (await evaluate(expression)) return; await delay(100); }
    throw new Error(`Timeout: ${expression}`);
  };
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await mkdir(join(root, ".tmp"), { recursive: true });
  for (const [width, height] of [[1280, 800], [390, 844], [900, 320]]) {
    failures = []; imageRequests = [];
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `${origin}${prefix}/tests/browser.html?capture` });
    await waitFor("document.documentElement.dataset.snapshot === 'opening' || document.documentElement.dataset.result");
    const opening = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(join(root, ".tmp", "opening-" + width + ".png"), Buffer.from(opening.data, "base64"));
    await evaluate("window.nextCapture?.()");
    await waitFor("document.documentElement.dataset.snapshot === 'audio' || document.documentElement.dataset.result");
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "j", code: "KeyJ" });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "j", code: "KeyJ" });
    await evaluate("window.nextCapture?.()");
    const capture = async (name) => {
      await waitFor("document.documentElement.dataset.result || document.documentElement.dataset.snapshot === '" + name + "'");
      if (await evaluate("!!document.documentElement.dataset.result")) return;
      const screenshot = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(root, ".tmp", name + "-" + width + ".png"), Buffer.from(screenshot.data, "base64"));
      await evaluate("window.nextCapture()");
    };
    for (const name of ["boss", "victory", "pause"]) await capture(name);
    await waitFor("Boolean(document.documentElement.dataset.result)");
    const result = await evaluate("({status:document.documentElement.dataset.result, text:document.querySelector('#results').textContent})");
    assert.equal(result.status, "pass", result.text);
    console.log("Measured FPS:", await evaluate("document.documentElement.dataset.fps"));
    const gallery = await evaluate("document.querySelector('#direction-gallery').toDataURL().split(',')[1]");
    await writeFile(join(root, ".tmp", "directions.png"), Buffer.from(gallery, "base64"));
    const roadGallery = await evaluate("document.querySelector('#road-gallery').toDataURL().split(',')[1]");
    await writeFile(join(root, ".tmp", "road-variants.png"), Buffer.from(roadGallery, "base64"));
    if (await evaluate("Boolean(document.querySelector('#enemy-gallery'))")) {
      const enemies = await evaluate("document.querySelector('#enemy-gallery').toDataURL().split(',')[1]");
      await writeFile(join(root, ".tmp", "enemies.png"), Buffer.from(enemies, "base64"));
    }
    assert.equal(failures.length, 0, JSON.stringify(failures));
    assert.equal(imageRequests.length, 35);
    console.log(`${width}x${height}: ${result.text.split('\n').at(-1)} No console/HTTP errors; 35 image requests.`);
  }
  for (const base of ["", prefix]) {
    failures = []; imageRequests = [];
    await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `${origin}${base}/` });
    await waitFor("document.activeElement.matches('.start')");
    await evaluate("document.fonts.ready.then(()=>true)");
    const sizes = [[320, 568], [390, 844], [900, 320], [1366, 768], [1920, 1080], [2560, 1080], [1280, 800]];
    const checkTV = async (width, height) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      const view = await evaluate(`(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect();
        const frame = box(".tv-set"), screen = box("#game-canvas");
        const visible = box(document.querySelector(".main-menu").hidden ? ".game-stage" : ".start");
        return {
          width: screen.width, height: screen.height, x: screen.x, y: screen.y,
          fits: box(".tv-trim").bottom <= innerHeight + .1 && screen.x > 0 && screen.y > 0 &&
            document.documentElement.scrollWidth === innerWidth && document.documentElement.scrollHeight === innerHeight,
          aligned: [visible, frame].every(r => ["width", "height", "x", "y"].every(k => Math.abs(r[k] - screen[k]) < .05))
        };
      })()`);
      assert.ok(view.fits && view.aligned, JSON.stringify({ width, height, view }));
      assert.ok(Math.abs(view.width / view.height - 16 / 9) < .001);
      assert.ok(Math.abs(view.x * 2 + view.width - width) < .1 && Math.abs(view.y * 2 + view.height - height) < .1);
      assert.ok(view.width <= 1536 && view.height <= 864);
      if (width >= 1920 && height >= 1080) assert.deepEqual([view.width, view.height], [1536, 864]);
    };
    for (const size of sizes) await checkTV(...size);
    const readFX = () => evaluate("document.querySelector('.title-fx').toDataURL()");
    const checkMotion = async value => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value }] });
      await delay(180);
      const before = await readFX();
      await delay(260);
      const changed = before !== await readFX();
      assert.equal(changed, value === "no-preference", "Title animation follows reduced-motion");
    };
    await checkMotion("reduce");
    await checkMotion("no-preference");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.start img')).imageRendering"), "pixelated");
    await evaluate("document.querySelector('.help').click()");
    const guideFX = await readFX();
    await delay(200);
    assert.equal(await readFX(), guideFX, "Instructions pause the title effects");
    await evaluate("document.querySelector('.instructions button').click()");
    if (base) {
      await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await delay(100);
      const mobile = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(root, ".tmp", "title-mobile.png"), Buffer.from(mobile.data, "base64"));
      await checkTV(1280, 800);
    }
    console.log("TV and title tested in seven sizes, motion and reduced-motion passed.");
    const title = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(join(root, ".tmp", "title.png"), Buffer.from(title.data, "base64"));
    for (const type of ["keyDown", "keyUp"]) {
      await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: type === "keyDown" ? "\r" : "" });
    }
    await waitFor("document.querySelector('.rampage-hud:not([hidden])') && performance.getEntriesByType('resource').filter(r=>r.initiatorType==='img').length === 35");
    await send("Input.dispatchKeyEvent", { type: "keyDown", code: "KeyM", key: "m" });
    await send("Input.dispatchKeyEvent", { type: "keyUp", code: "KeyM", key: "m" });
    assert.equal(await evaluate("document.querySelector('.title-tools button:last-child').getAttribute('aria-pressed')"), "false");
    await send("Input.dispatchKeyEvent", { type: "keyDown", code: "KeyM", key: "m" });
    await send("Input.dispatchKeyEvent", { type: "keyUp", code: "KeyM", key: "m" });
    assert.equal(await evaluate("document.querySelector('.title-tools button:last-child').getAttribute('aria-pressed')"), "true");
    assert.ok(await evaluate("document.fonts.check('18px Pixelify')"));
    await delay(500);
    const first = await evaluate("document.querySelector('canvas').toDataURL()");
    await delay(1000);
    assert.notEqual(await evaluate("document.querySelector('canvas').toDataURL()"), first, "Actual bootstrap animates");
    for (const [width, height] of sizes) {
      await checkTV(width, height);
      const geometry = await evaluate("(()=>{const c=document.querySelector('canvas'),r=c.getBoundingClientRect();return {w:c.width,h:c.height,ratio:r.width/r.height,x:r.x,y:r.y,right:r.right,bottom:r.bottom,centerX:r.x+r.width/2,centerY:r.y+r.height/2}})()");
      assert.equal(geometry.w, 1920); assert.equal(geometry.h, 1080);
      assert.ok(Math.abs(geometry.ratio - 16 / 9) < 0.01);
      assert.ok(geometry.x >= 0 && geometry.y >= 0 && geometry.right <= width && geometry.bottom <= height);
      assert.ok(Math.abs(geometry.centerX - width / 2) < 1 && Math.abs(geometry.centerY - height / 2) < 1);
      assert.ok(await evaluate(`(() => {
        const frame = document.querySelector('.rampage-frame').getBoundingClientRect();
        const portrait = document.querySelector('.rampage-portrait').getBoundingClientRect();
        const track = document.querySelector('.rampage-track').getBoundingClientRect();
        return frame.x === ${geometry.x} && frame.y === ${geometry.y} &&
          Math.abs(frame.width / frame.height - 3) < .01 &&
          Math.abs(portrait.width / frame.width - .156) < .001 &&
          Math.abs(track.width / frame.width - .382) < .001;
      })()`), "Live resize keeps the HUD attached to its canvas and overlays proportional");
    }
    const capture = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(join(root, ".tmp", base ? "environment-prefix.png" : "environment.png"), Buffer.from(capture.data, "base64"));
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowUp", code: "ArrowUp" });
    await delay(1000);
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowUp", code: "ArrowUp" });
    const upperLane = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(join(root, ".tmp", base ? "upper-lane-prefix.png" : "upper-lane.png"), Buffer.from(upperLane.data, "base64"));
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space" });
    await delay(350);
    const shooting = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(join(root, ".tmp", base ? "shooting-prefix.png" : "shooting.png"), Buffer.from(shooting.data, "base64"));
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space" });
    assert.equal(failures.length, 0, JSON.stringify(failures));
    await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 2 });
    const touch = (type, touchPoints) => send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", [{ x: 310, y: 370, id: 1 }]);
    await touch("touchMove", [{ x: 310, y: 460, id: 1 }]);
    await delay(300);
    const turbo = await evaluate("(()=>{const r=document.querySelector('.turbo').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
    await touch("touchStart", [{ x: 310, y: 460, id: 1 }, { ...turbo, id: 2 }]);
    await waitFor("document.querySelector('.turbo').textContent !== 'TURBO'");
    await touch("touchEnd", []);
    await send("Emulation.setTouchEmulationEnabled", { enabled: false });
    const escape = async () => {
      for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape" });
    };
    await escape();
    await waitFor("!document.querySelector('.game-paused').hidden");
    await escape();
    await waitFor("document.querySelector('.game-paused').hidden");
    console.log("Keyboard, mute, multi-touch turbo and pause passed.");
    assert.equal(failures.length, 0, JSON.stringify(failures));
    assert.equal(imageRequests.length, 35, "No image requests during animation or resize");
    console.log(`Bootstrap ${base || '/'}: animation, live resize, centering, logical size, relative paths and network passed.`);
  }
  breakRoad = true;
  await send("Page.navigate", { url: `${origin}/` });
  await waitFor("Boolean(document.querySelector('[role=alert]'))");
  assert.match(await evaluate("document.querySelector('[role=alert]').textContent"), /road.*road\/1\.png/);
  console.log("Missing road: visible error identifies resource (expected HTTP/console error).");
  await send("Browser.close").catch(() => {});
} finally {
  socket?.close(); chrome.kill(); server.close();
  await delay(500);
  // Only remove the exact temporary profile returned by mkdtemp.
  await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch(() => {});
}
