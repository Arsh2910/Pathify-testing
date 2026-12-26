import test from "node:test";
import assert from "node:assert/strict";
import User from "../src/models/User.model";

test("password reset codes are six-digit cryptographically generated values", () => {
  const user = new User({ email: "reset-test@example.com" });
  const code = user.createPasswordResetToken();

  assert.match(code, /^\d{6}$/);
  assert.notEqual(user.passwordResetToken, code);
  assert.match(user.passwordResetToken || "", /^[a-f0-9]{64}$/);
  assert.ok(user.passwordResetExpires instanceof Date);
  const remaining = user.passwordResetExpires!.getTime() - Date.now();
  assert.ok(remaining > 14 * 60 * 1000 && remaining <= 15 * 60 * 1000);
});
