import assert from "node:assert/strict";
import test from "node:test";
import { moveItem } from "./reorder.ts";

test("moveItem memindahkan item tanpa mengubah array asal", () => {
  const source = [1, 2, 3];
  assert.deepEqual(moveItem(source, 0, 2), [2, 3, 1]);
  assert.deepEqual(source, [1, 2, 3]);
  assert.equal(moveItem(source, -1, 2), source);
});
