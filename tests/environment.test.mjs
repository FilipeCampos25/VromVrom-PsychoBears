import test from "node:test";
import assert from "node:assert/strict";
import { ScrollingLayer } from "../src/components/ScrollingLayer.js";
import { BackgroundScroller } from "../src/world/BackgroundScroller.js";
import { Environment } from "../src/world/Environment.js";
import { environmentConfig } from "../src/config/environmentConfig.js";
import { readFileSync } from "node:fs";

const images = {
  buildings: { naturalWidth: 1920, naturalHeight: 1080 },
  road: { naturalWidth: 1672, naturalHeight: 941 },
  "road-trees": { naturalWidth: 1671, naturalHeight: 941 },
  "road-lamp-off": { naturalWidth: 1671, naturalHeight: 941 },
  snow: { naturalWidth: 1672, naturalHeight: 941 },
};
const assets = { getImage: (id) => images[id] };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test("offsets: equal elapsed time at 30, 60 and 144 FPS over many cycles", () => {
  const results = [30, 60, 144].map((hz) => {
    const env = new Environment(assets);
    for (let frame = 0; frame < hz * 200; frame++) env.update(1 / hz);
    return env.layers.map(({ offsetX, offsetY }) => [offsetX, offsetY]);
  });
  for (const result of results.slice(1)) result.forEach((offset, i) => offset.forEach((value, axis) => near(value, results[0][i][axis])));
});

test("layers: independent speeds, shared image, uniform scales and bounded offsets", () => {
  const env = new Environment(assets);
  const [buildings, far, road, snow] = env.layers;
  assert.equal(far.image, snow.image);
  near(far.width / far.height, images.snow.naturalWidth / images.snow.naturalHeight);
  env.update(1);
  near(buildings.offsetX, 1830); near(road.offsetX, 1170);
  near(far.offsetX, 23); near(far.offsetY, 142);
  near(snow.offsetX, 1491); near(snow.offsetY, 401);
  env.update(100000);
  for (const layer of env.layers) {
    assert.ok(layer.offsetX >= 0 && layer.offsetX < layer.width);
    if (layer.repeatY) assert.ok(layer.offsetY >= 0 && layer.offsetY < layer.height);
  }
});

test("multiplier: changes all velocities together, zero freezes, bad input rejected", () => {
  const env = new Environment(assets);
  env.setSpeedMultiplier(2); env.update(0.5);
  near(env.road.layer.offsetX, 1170);
  env.setSpeedMultiplier(0);
  const before = env.layers.map((l) => [l.offsetX, l.offsetY]);
  env.update(100);
  assert.deepEqual(env.layers.map((l) => [l.offsetX, l.offsetY]), before);
  assert.throws(() => env.setSpeedMultiplier(-1));
  assert.throws(() => env.setSpeedMultiplier(Infinity));
  assert.throws(() => env.update(NaN));
  assert.throws(() => new ScrollingLayer(null, { id: "bad", assetId: "missing" }), /missing/);
});

function recorder(width = 1920, height = 1080) {
  const calls = [];
  return { calls, canvas: { width, height }, context: { globalAlpha: 1, save() {}, restore() {} },
    drawImage(...args) { calls.push(args); } };
}

test("tiling: shared integer edges cover viewport on both axes, including fractional scales", () => {
  const scroller = new BackgroundScroller();
  for (const offset of [0, 0.1, 469.49, 470.49, 470.5, 835.99, 836, -10000]) {
    const layer = new ScrollingLayer(images.snow, { id: "snow", scale: 0.5, repeatY: true,
      x: 23.2, y: -9.1, offsetX: offset, offsetY: offset });
    for (const [w, h] of [[1920, 1080], [3840, 2160], [390, 844]]) {
      const renderer = recorder(w, h); scroller.render(layer, renderer);
      const rows = Map.groupBy(renderer.calls, (call) => call[2]);
      let lastBottom;
      for (const [top, calls] of rows) {
        assert.ok(Number.isInteger(top));
        if (lastBottom !== undefined) assert.equal(top, lastBottom);
        else assert.ok(top <= 0);
        let lastRight;
        for (const [, left, , width, height] of calls) {
          assert.ok(Number.isInteger(left));
          if (lastRight !== undefined) assert.equal(left, lastRight);
          else assert.ok(left <= 0);
          lastRight = left + width; lastBottom = top + height;
        }
        assert.ok(lastRight >= w);
      }
      assert.ok(lastBottom >= h);
    }
  }
});

test("tiling: full wrap preserves visible tiles without reset jumps", () => {
  const scroller = new BackgroundScroller();
  const layer = new ScrollingLayer(images.snow, { id: "snow", repeatY: true, speedX: -1672, speedY: 941 });
  const before = recorder(); scroller.render(layer, before);
  for (let i = 0; i < 100; i++) scroller.update(layer, 1);
  const after = recorder(); scroller.render(layer, after);
  assert.deepEqual(after.calls, before.calls);
});

test("render order: entity slot, snow toggle, visibility and nonrepeating layers", () => {
  const env = new Environment(assets);
  const renderer = recorder();
  env.renderBehindEntities(renderer);
  renderer.calls.push(["entities"]);
  env.renderInFrontOfEntities(renderer);
  assert.deepEqual(renderer.calls.map((c) => c[0]).filter((v, i, a) => v !== a[i - 1]),
    [images.buildings, images.snow, images.road, "entities", images.snow]);
  env.setSnowEnabled(false); renderer.calls.length = 0;
  env.renderBehindEntities(renderer); env.renderInFrontOfEntities(renderer);
  assert.ok(renderer.calls.every((c) => c[0] !== images.snow));
  renderer.calls.length = 0;
  const layer = new ScrollingLayer(images.road, { id: "single", repeatX: false });
  env.scroller.render(layer, renderer); assert.equal(renderer.calls.length, 1);
  layer.visible = false; env.scroller.render(layer, renderer); assert.equal(renderer.calls.length, 1);
  assert.deepEqual(env.road.getPlayableBounds(), environmentConfig.roadBounds);
});

function seededRandom(seed = 53) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

test("road manifest: actual PNG dimensions match fixtures, with original one-pixel width difference", () => {
  for (const id of Object.values(environmentConfig.roadVariants.assetIds)) {
    const entry = environmentConfig.assets.find((asset) => asset.id === id);
    const data = readFileSync(new URL(`../${entry.src}`, import.meta.url));
    assert.equal(data.readUInt32BE(16), images[id].naturalWidth);
    assert.equal(data.readUInt32BE(20), images[id].naturalHeight);
  }
});

test("road selection: weighted rejection, no immediate repeat and standard most frequent", () => {
  const { road } = new Environment(assets, environmentConfig, seededRandom());
  const counts = { standard: 0, trees: 0, lampOff: 0 };
  for (let i = 0; i < 20000; i++) {
    assert.notEqual(road.segments[0].id, road.segments[1].id);
    counts[road.segments[0].id]++;
    road.update((road.segments[0].width + 0.001 - road.distance) / 750, 1);
    assert.equal(road.segments.length, 2);
  }
  // Rejection conditions the weights: stationary proportions are ~45.16/27.42/27.42.
  assert.ok(Math.abs(counts.standard / 20000 - 0.4516) < 0.015);
  assert.ok(counts.standard > counts.trees && counts.standard > counts.lampOff);
  assert.ok(Math.abs(counts.trees - counts.lampOff) < 600);
});

test("road queue: same sequence and positions across FPS, large deltas and freeze", () => {
  const environments = [30, 60, 144, 0].map((hz) => {
    const env = new Environment(assets, environmentConfig, seededRandom());
    if (hz) for (let frame = 0; frame < hz * 200; frame++) env.update(1 / hz);
    else env.update(200);
    return env;
  });
  for (const env of environments.slice(1)) {
    assert.equal(env.road.segmentNumber, environments[0].road.segmentNumber);
    assert.deepEqual(env.road.segments.map((s) => s.id), environments[0].road.segments.map((s) => s.id));
    near(env.road.distance, environments[0].road.distance);
  }
  const env = environments[0];
  const before = env.road.getDebugSegments();
  env.setSpeedMultiplier(0); env.update(100);
  assert.deepEqual(env.road.getDebugSegments(), before);
});

test("road rendering: variable widths share edges; textures survive wrap and wide viewports", () => {
  const env = new Environment(assets, environmentConfig, seededRandom());
  env.update(1);
  for (const viewport of [1920, 7680, 390, 3840]) {
    const renderer = recorder(viewport);
    env.road.render(renderer, env.scroller);
    let right;
    for (const [image, x, y, width, height] of renderer.calls) {
      if (right !== undefined) assert.equal(x, right);
      else assert.ok(x <= 0);
      assert.equal(y, 0);
      assert.equal(height, Math.round(941 * env.road.layer.scale));
      assert.ok(Object.values(images).includes(image));
      right = x + width;
    }
    assert.ok(right >= viewport);
  }
  const next = env.road.segments[1];
  const remaining = env.road.segments[0].width - env.road.distance;
  env.update((remaining + 0.25) / 750);
  assert.equal(env.road.segments[0], next);
  near(env.road.distance, 0.25);
  const renderer = recorder();
  env.road.render(renderer, env.scroller);
  const first = renderer.calls.slice(); renderer.calls.length = 0;
  env.road.render(renderer, env.scroller);
  assert.deepEqual(renderer.calls, first, "render does not reroll existing segments");
});

test("road settings: disabled fallback, optional repeats, configurable weights and invalid weights", () => {
  const config = (overrides) => ({ ...environmentConfig,
    roadVariants: { ...environmentConfig.roadVariants, ...overrides } });
  const disabled = new Environment(assets, config({ enabled: false }), () => { throw new Error("Unexpected random call"); });
  disabled.update(10);
  const renderer = recorder(); disabled.road.render(renderer, disabled.scroller);
  assert.ok(renderer.calls.every(([image]) => image === images.road));
  const repeated = new Environment(assets, config({ preventImmediateRepeat: false }), () => 0);
  assert.equal(repeated.road.segments[1].id, "standard");
  const changed = new Environment(assets, config({ weights: { standard: 0, trees: 1, lampOff: 1 } }), seededRandom());
  for (let i = 0; i < 100; i++) {
    changed.update(3);
    assert.ok(changed.road.segments.every((s) => s.id !== "standard"));
  }
  for (const weights of [{ standard: 1, trees: 0, lampOff: 0 }, { standard: -1 }, { standard: NaN }]) {
    assert.throws(() => new Environment(assets, config({ weights })), /weight/i);
  }
});
