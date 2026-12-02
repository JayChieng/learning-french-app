import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createContentCache } from "../../src/services/contentCache.ts";

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};

const makeCache = () =>
  createContentCache("content", "timestamp", 60_000, Array.isArray);

beforeEach(() => storage.clear());

test("shares concurrent requests and reuses persisted data after reload", async () => {
  let calls = 0;
  const load = async () => {
    calls += 1;
    return ["lesson"];
  };
  const cache = makeCache();
  assert.deepEqual(await Promise.all([cache.get(load), cache.get(load)]), [
    ["lesson"],
    ["lesson"],
  ]);
  assert.deepEqual(await makeCache().get(load), ["lesson"]);
  assert.equal(calls, 1);
});

test("reloads expired or invalid cached content", async () => {
  storage.set("content", JSON.stringify(["old"]));
  storage.set("timestamp", String(Date.now() - 60_000));
  assert.deepEqual(await makeCache().get(async () => ["new"]), ["new"]);

  storage.set("content", JSON.stringify({ invalid: true }));
  assert.deepEqual(await makeCache().get(async () => ["valid"]), ["valid"]);
});

test("invalidation prevents an old pending request from overwriting fresh data", async () => {
  const cache = makeCache();
  let finishOld;
  const old = cache.get(() => new Promise((resolve) => { finishOld = resolve; }));
  cache.clear();
  assert.deepEqual(await cache.get(async () => ["new"]), ["new"]);
  finishOld(["old"]);
  assert.deepEqual(await old, ["old"]);
  assert.deepEqual(await makeCache().get(async () => ["unexpected"]), ["new"]);
});

test("a failed request can be retried", async () => {
  const cache = makeCache();
  await assert.rejects(cache.get(async () => { throw new Error("offline"); }), /offline/);
  assert.deepEqual(await cache.get(async () => ["recovered"]), ["recovered"]);
});

test("keeps an in-memory cache when browser storage is unavailable", async () => {
  const originalStorage = globalThis.localStorage;
  const originalWarn = console.warn;
  globalThis.localStorage = {
    getItem() { throw new Error("storage blocked"); },
    setItem() { throw new Error("storage blocked"); },
    removeItem() { throw new Error("storage blocked"); },
  };
  console.warn = () => {};
  try {
    let calls = 0;
    const cache = makeCache();
    const load = async () => { calls += 1; return ["lesson"]; };
    await cache.get(load);
    await cache.get(load);
    assert.equal(calls, 1);
  } finally {
    globalThis.localStorage = originalStorage;
    console.warn = originalWarn;
  }
});
