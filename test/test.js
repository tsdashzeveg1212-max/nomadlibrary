// math.test.js
import test from "node:test";
import assert from "node:assert";

function add(a, b) {
  return a + b;
}

test("adds two numbers", () => {
  assert.strictEqual(add(2, 3), 5);
});
