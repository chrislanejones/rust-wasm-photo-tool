import assert from "node:assert/strict";
import { test } from "node:test";
import { withoutTags } from "../../shared/i18n/without-tags.ts";

test("tags go and the words stay, even when taking one out leaves another", () => {
  assert.equal(withoutTags("Press <key>M</key> to talk"), "Press M to talk");
  assert.equal(withoutTags("a <<b>script>b</<b>script>"), "a b");
  assert.equal(withoutTags("3 < 4 and 5 > 2"), "3 < 4 and 5 > 2");
});
