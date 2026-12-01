import test from "node:test";
import assert from "node:assert/strict";
import initSqlJs from "sql.js";
import { createSqlAttractionsClient } from "../../src/api/sql-attractions-client.js";

test("loads local attractions from the bangkok_attractions table", async t => {
  const SQL = await initSqlJs();
  const previousWindow = globalThis.window;
  const previousFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = previousFetch;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });

  globalThis.window = { initSqlJs: async () => SQL };
  globalThis.fetch = async () => ({
    ok: true,
    text: async () => `CREATE TABLE bangkok_attractions (
      id INTEGER PRIMARY KEY,
      city TEXT,
      attraction TEXT,
      description TEXT,
      cost_usd REAL,
      child_price_usd REAL,
      age_of_child INTEGER,
      child_price_note TEXT,
      public_transport TEXT,
      dates_closed TEXT,
      days_of_week_closed TEXT
    );
    INSERT INTO bangkok_attractions VALUES (
      1, 'Paris', 'Eiffel Tower', 'A Paris landmark.', 38, 9.5, 11,
      'Child rate applies.', 'Metro Line 6', NULL, NULL
    );`
  });

  const client = createSqlAttractionsClient();
  const result = await client.getSeeAttractions(" paris ", {
    startDate: "2026-12-01",
    endDate: "2026-12-01",
    hasCar: false
  });

  assert.equal(result.attractions.length, 1);
  assert.equal(result.attractions[0].title, "Eiffel Tower");
  assert.equal(result.attractions[0].extract, "A Paris landmark.");
  assert.equal(result.attractions[0].transportation.details, "Metro Line 6");
});
