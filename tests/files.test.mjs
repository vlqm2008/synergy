import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { ROOT } from "./helpers/server.mjs";

const read = (path) => readFileSync(join(ROOT, path), "utf8");
const PAGES = ["index.html", "workspace.html", "field/credits.html"];

for (const page of PAGES) {
  test(`${page} only points at files that exist`, () => {
    const targets = [...read(page).matchAll(/\s(?:src|href|poster)="([^"]+)"/g)]
      .map(([, target]) => target)
      .filter((target) => !/^(https?:|mailto:|data:|#)/.test(target))
      .map((target) => target.split(/[?#]/)[0]);
    assert.ok(targets.length > 0);
    assert.deepEqual(targets.filter((target) => !existsSync(join(ROOT, dirname(page), target))), []);
  });
}

test("English and Vietnamese have the same texts, and the page uses no unknown one", () => {
  const [, en, vi] = read("js/i18n.js").split(/^\s*(?:"?en"?|"?vi"?)\s*:\s*\{/m);
  const keys = (block) => new Set([...block.matchAll(/^\s*"([a-z][\w.]*)":/gim)].map(([, key]) => key));
  const [english, vietnamese] = [keys(en), keys(vi)];
  assert.ok(english.size > 100);
  assert.deepEqual([...english].filter((key) => !vietnamese.has(key)), [], "missing in Vietnamese");
  assert.deepEqual([...vietnamese].filter((key) => !english.has(key)), [], "missing in English");
  const used = [...read("index.html").matchAll(/data-i18n(?:-html|-aria)?="([^"]+)"/g)].map(([, key]) => key);
  assert.deepEqual(used.filter((key) => !english.has(key)), [], "used but not defined");
});
