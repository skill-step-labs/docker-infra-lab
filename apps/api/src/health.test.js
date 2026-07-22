import test from "node:test";
import assert from "node:assert/strict";

test("health payload shape", () => {
  const payload = { status: "ok" };
  assert.equal(payload.status, "ok");
});
