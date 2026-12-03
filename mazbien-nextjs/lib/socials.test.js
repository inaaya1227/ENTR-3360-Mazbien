import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SOCIAL_LINKS } from "./socials.js";

test("every social link is a real https address", () => {
  assert.ok(SOCIAL_LINKS.length > 0);
  for (const link of SOCIAL_LINKS) {
    assert.notEqual(link.href, "#");
    assert.equal(link.href.startsWith("https://"), true);
  }
});

test("the home page does not leave a placeholder social href", () => {
  const source = readFileSync(new URL("../app/page.js", import.meta.url), "utf8");
  assert.equal(source.includes('href="#"'), false);
  assert.equal(source.includes("SOCIAL_LINKS"), true);
});
