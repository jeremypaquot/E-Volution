const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadCalculations() {
  const store = new Map();
  const sandbox = {
    console,
    Map,
    JSON,
    Date,
    sessionStorage: { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) },
    document: { querySelector: () => null, createElement: () => ({}), addEventListener: () => {} },
    MutationObserver: class { observe() {} },
    measured: () => [],
    fmt: value => String(value),
    user: null,
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "static", "dashboard-insights.js"), "utf8"), sandbox);
  return sandbox.EvolutionDashboard.weightProgress;
}

const progress = loadCalculations();
const rows = values => values.map(([date, weight], id) => ({ id: id + 1, date, weight }));
const unlocked = result => Array.from(result.trophies).filter(trophy => trophy.unlockedAt).map(trophy => trophy.kg);

test("un nouvel utilisateur n'a ni trophée ni vitesse", () => {
  const result = progress(rows([["2026-01-01", 90]]));
  assert.deepEqual(unlocked(result), []);
  assert.equal(result.speed, null);
});

test("une perte de 1 kg débloque uniquement le premier trophée", () => {
  const result = progress(rows([["2026-01-01", 90], ["2026-01-15", 89]]));
  assert.deepEqual(unlocked(result), [1]);
  assert.equal(result.trophies[0].unlockedAt, "2026-01-15");
  assert.equal(result.speed.weekly, 0.5);
  assert.ok(Math.abs(result.speed.monthly - 2.174107142857143) < 0.000001);
});

test("une perte de 6 kg débloque les paliers -1 et -5", () => {
  const result = progress(rows([["2026-01-01", 90], ["2026-02-12", 84]]));
  assert.deepEqual(unlocked(result), [1, 5]);
});

test("une perte de 12 kg débloque les paliers -1, -5 et -10", () => {
  const result = progress(rows([["2026-01-01", 90], ["2026-03-26", 78]]));
  assert.deepEqual(unlocked(result), [1, 5, 10]);
});

test("un trophée reste débloqué après une reprise de poids", () => {
  const result = progress(rows([
    ["2026-01-01", 90],
    ["2026-02-01", 79],
    ["2026-03-01", 84],
  ]));
  assert.deepEqual(unlocked(result), [1, 5, 10]);
  assert.equal(result.trophies.find(trophy => trophy.kg === 10).unlockedAt, "2026-02-01");
  assert.equal(result.loss, 6);
});
