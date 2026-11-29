import pg from "pg";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
const e = process.env;
assert.equal(e.DB_NAME, "coreerp_perf");
assert.ok(["127.0.0.1", "localhost"].includes(e.DB_HOST));
const db = new pg.Client({
  host: e.DB_HOST,
  port: Number(e.DB_PORT),
  user: e.DB_USER,
  password: e.DB_PASSWORD,
  database: e.DB_NAME,
});
await db.connect();
try {
  assert.equal(
    (
      await db.query(
        "select count(*)::int n from pg_namespace where nspname='coreerp'",
      )
    ).rows[0].n,
    0,
  );
  await db.query("create schema coreerp");
  for (const p of [
    "migration/V1__coreerp.sql",
    "demo/V900__synthetic_data.sql",
    "migration/V901__daily_summary_batch.sql",
    "migration/V902__soak_read_paths.sql",
    "migration/V903__single_snapshot_sales_report.sql",
  ])
    await db.query(
      await readFile(
        new URL("../backend/src/main/resources/db/" + p, import.meta.url),
        "utf8",
      ),
    );
  await db.query(
    `WITH orders AS (INSERT INTO coreerp.sales_orders(customer_id,warehouse_id,status,actor) SELECT 1,1,'CANCELLED','synthetic-plan-fixture' FROM generate_series(1,9000) RETURNING id), lines AS (INSERT INTO coreerp.sales_order_items(order_id,product_id,quantity,unit_price) SELECT id,1,1,1000 FROM orders), shipped AS (INSERT INTO coreerp.shipments(sales_order_id,status,actor,cancelled_at) SELECT id,'CANCELLED','synthetic-plan-fixture',now() FROM orders RETURNING id) INSERT INTO coreerp.shipment_items(shipment_id,product_id,quantity) SELECT id,1,1 FROM shipped`,
  );
  await db.query("vacuum analyze");
  const xml = await readFile(
    new URL(
      "../backend/src/main/resources/mapper/CoreMapper.xml",
      import.meta.url,
    ),
    "utf8",
  );
  const include = xml.match(/<sql id="confirmedLines">([\s\S]*?)<\/sql>/)[1];
  function sql(id) {
    return xml
      .match(
        new RegExp('<select id="' + id + '"[^>]*>([\\s\\S]*?)<\\/select>'),
      )[1]
      .replace(/<include refid="confirmedLines"\s*\/>/g, include)
      .replaceAll("&gt;", ">")
      .replaceAll("&lt;", "<")
      .replaceAll("#{from}", "$1")
      .replaceAll("#{to}", "$2")
      .replaceAll("#{unit}", "$3");
  }
  const day = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
  }).format(new Date());
  const start = new Date(day + "T00:00:00+09:00"),
    end = new Date(start.getTime() + 86400000);
  const query = (id) => ({
    text: sql(id),
    values: sql(id).includes("$3") ? [start, end, "day"] : [start, end],
  });
  async function measure(id) {
    const q = query(id);
    for (let i = 0; i < 3; i++) await db.query(q);
    const plans = [];
    for (let i = 0; i < 7; i++)
      plans.push(
        (
          await db.query({
            text: "EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) " + q.text,
            values: q.values,
          })
        ).rows[0]["QUERY PLAN"][0],
      );
    return {
      medianMs: plans.map((p) => p["Execution Time"]).sort((a, b) => a - b)[3],
      plans,
    };
  }
  const raw = (await db.query(query("salesReport"))).rows;
  const actual = { periods: [], products: [], customers: [] };
  for (const r of raw) {
    if (r.bucket === "period")
      actual.periods.push({
        period: r.period,
        amount: r.amount,
        shipments: Number(r.shipments),
      });
    if (r.bucket === "product")
      actual.products.push({
        product_id: r.product_id,
        sku: r.sku,
        name: r.name,
        quantity: r.quantity,
        amount: r.amount,
        rank: r.rank,
      });
    if (r.bucket === "customer")
      actual.customers.push({
        customer_id: r.customer_id,
        name: r.name,
        quantity: r.quantity,
        amount: r.amount,
      });
  }
  const expected = {
    periods: (await db.query(query("salesByPeriod"))).rows.map((r) => ({
      ...r,
      shipments: Number(r.shipments),
    })),
    products: (await db.query(query("productSales"))).rows,
    customers: (await db.query(query("customerSales"))).rows,
  };
  assert.deepEqual(actual, expected);
  const legacyWithoutIndex = {};
  for (const id of ["salesByPeriod", "productSales", "customerSales"])
    legacyWithoutIndex[id] = await measure(id);
  const singleWithoutIndex = await measure("salesReport");
  await db.query(
    await readFile(
      new URL(
        "../backend/src/main/resources/db/migration/V902__soak_read_paths.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.query("analyze coreerp.shipments");
  const legacyWithIndex = {};
  for (const id of ["salesByPeriod", "productSales", "customerSales"])
    legacyWithIndex[id] = await measure(id);
  const singleWithIndex = await measure("salesReport");
  await writeFile(
    new URL("../docs/evidence/balanced-query-analysis.json", import.meta.url),
    JSON.stringify(
      {
        recordedAt: new Date().toISOString(),
        scope:
          "Fixed 9000-cancelled fixture; 3 warmup + 7 EXPLAIN ANALYZE BUFFERS per SQL; no client/JVM/commit timing; sum of separate SQL medians is not an API percentile",
        resultEquivalent: true,
        legacyWithoutIndex,
        singleWithoutIndex,
        legacyWithIndex,
        singleWithIndex,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    "PASS: single-statement report equivalence and query plans recorded",
  );
} finally {
  await db.end();
}
