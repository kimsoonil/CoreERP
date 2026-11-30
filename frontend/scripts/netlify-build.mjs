import { redirectsFor } from "./netlify-config.mjs";
import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";

// Fail before building if the actual API is not configured. Never publish a
// misleading login screen backed by a localhost URL or a fake success API.
const redirects = redirectsFor(process.env.COREERP_API_ORIGIN);
const result = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
await writeFile(new URL("../dist/_redirects", import.meta.url), redirects);
// Manual Netlify uploads do not read repository-level netlify.toml.
await writeFile(new URL("../dist/_headers", import.meta.url), "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n");
