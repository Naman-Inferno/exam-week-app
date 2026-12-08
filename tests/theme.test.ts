import assert from "node:assert/strict";
import test from "node:test";
import { isAutoNightHour, resolveTheme } from "../lib/theme";

test("resolveTheme respects explicit high-contrast and night regardless of system or auto-night", () => {
  assert.equal(
    resolveTheme({ theme: "high-contrast", prefersDark: true, autoNightEnabled: true, autoNightHour: 22, currentHour: 23 }),
    "high-contrast",
  );
  assert.equal(
    resolveTheme({ theme: "night", prefersDark: false, autoNightEnabled: false, autoNightHour: 22, currentHour: 12 }),
    "night",
  );
});

test("resolveTheme follows prefersDark when theme is system", () => {
  assert.equal(resolveTheme({ theme: "system", prefersDark: true }), "night");
  assert.equal(resolveTheme({ theme: "system", prefersDark: false }), "light");
  assert.equal(resolveTheme({ theme: undefined, prefersDark: true }), "night");
});

test("resolveTheme keeps explicit light unless auto-night is active", () => {
  assert.equal(resolveTheme({ theme: "light", prefersDark: true }), "light");
  assert.equal(
    resolveTheme({ theme: "light", prefersDark: false, autoNightEnabled: true, autoNightHour: 22, currentHour: 23 }),
    "night",
  );
  assert.equal(
    resolveTheme({ theme: "light", prefersDark: false, autoNightEnabled: true, autoNightHour: 22, currentHour: 14 }),
    "light",
  );
});

test("isAutoNightHour handles evening-to-morning wrap-around", () => {
  assert.equal(isAutoNightHour(22, 22), true);
  assert.equal(isAutoNightHour(1, 22), true);
  assert.equal(isAutoNightHour(5, 22), true);
  assert.equal(isAutoNightHour(6, 22), false);
  assert.equal(isAutoNightHour(21, 22), false);
});
