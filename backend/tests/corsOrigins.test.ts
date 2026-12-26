import test from "node:test";
import assert from "node:assert/strict";
import { getAllowedOrigins, isAllowedOrigin } from "../src/utils/corsOrigins";

test("production CORS accepts only configured origins", () => {
  const allowed = getAllowedOrigins({
    NODE_ENV: "production",
    CLIENT_URL: "https://app.example.com/",
    CORS_ORIGINS: "https://admin.example.com, https://preview.example.com",
  });
  assert.equal(allowed.has("https://app.example.com"), true);
  assert.equal(allowed.has("https://admin.example.com"), true);
  assert.equal(allowed.has("https://preview.example.com"), true);
  assert.equal(allowed.has("http://localhost:5173"), false);
  assert.equal(isAllowedOrigin("https://evil.example", allowed), false);
});

test("development adds the local Vite origin", () => {
  const allowed = getAllowedOrigins({ NODE_ENV: "development" });
  assert.equal(isAllowedOrigin("http://localhost:5173", allowed), true);
});

test("does not silently allow localhost when deployment mode is unspecified", () => {
  const allowed = getAllowedOrigins({ CLIENT_URL: "https://app.example.com" });
  assert.equal(allowed.has("http://localhost:5173"), false);
});

test("requests without an Origin header remain usable", () => {
  assert.equal(isAllowedOrigin(undefined, new Set()), true);
});
