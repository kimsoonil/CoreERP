// Read-only observer of the temporary cluster created by recovery-soak.mjs.
import pg from "pg";
import assert from "node:assert/strict";
import { readFile, realpath, stat, writeFile } from "node:fs/promises";
import { resolve, join, dirname, basename } from "node:path";
import { tmpdir } from "node:os";
assert.equal(process.env.COREERP_RECOVERY_SOAK, "1");
const root = resolve(process.argv[2]);
assert.equal(dirname(root), resolve(tmpdir()));
assert.match(basename(root), /^coreerp-recovery-[a-zA-Z0-9]+$/);
const out = resolve(process.argv[3]);
const password = (await readFile(join(root, "pw"), "utf8")).trim();
const db = new pg.Client({
  host: "127.0.0.1",
  port: 55448,
  user: "postgres",
  password,
  database: "coreerp_demo",
});
await db.connect();
try {
  assert.equal(
    await realpath(
      (await db.query("show data_directory")).rows[0].data_directory,
    ),
    await realpath(join(root, "source")),
  );
  await db.query("select pg_stat_clear_snapshot()");
  const rows = (
    await db.query(
      "select relname,n_tup_upd::text,n_tup_hot_upd::text,n_dead_tup::text,last_autovacuum,last_autoanalyze from pg_stat_user_tables where schemaname='coreerp' and relname in ('shipments','inventory','sales_orders') order by relname",
    )
  ).rows;
  const partialIndexPresent =
    (
      await db.query(
        "select 1 from pg_indexes where schemaname='coreerp' and indexname='shipments_confirmed_created'",
      )
    ).rowCount > 0;
  const trace = await stat(join(out, "recovery-soak-samples.csv.gz"));
  const sample = {
    recordedAt: new Date().toISOString(),
    secondsSinceTraceCreation: Math.round(
      (Date.now() - trace.birthtimeMs) / 1000,
    ),
    scope:
      "Read-only live pg_stat_user_tables snapshot; asynchronous stats may lag; includes pre-soak transactions; NOT transaction timing attribution",
    partialIndexPresent,
    rows,
  };
  await writeFile(
    join(out, "hot-live-sample.json"),
    JSON.stringify(sample, null, 2) + "\n",
  );
  console.log("Owned-cluster HOT snapshot recorded without credentials");
} finally {
  await db.end();
}
