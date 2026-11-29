import { test } from "node:test";
import assert from "node:assert/strict";
import { redirectsFor } from "./netlify-config.mjs";

test("missing, local and non-HTTPS APIs cannot publish a misleading live app", () => {
  for (const origin of [undefined, "", "http://api.example.com", "https://localhost", "https://127.0.0.1", "https://[::1]"])
    assert.throws(() => redirectsFor(origin));
});
test("credentials, paths, query and fragments cannot enter redirect configuration", () => {
  for (const origin of ["https://user:secret@api.example.com", "https://api.example.com/api", "https://api.example.com?key=secret", "https://api.example.com/#token"])
    assert.throws(() => redirectsFor(origin));
});
test("API proxy preserves endpoint paths and comes before SPA direct-route fallback", () => {
  assert.equal(redirectsFor("https://api.example.com/"), "/api/* https://api.example.com/api/:splat 200!\n/* /index.html 200\n");
});
