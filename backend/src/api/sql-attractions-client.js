export function createSqlAttractionsClient() {
  let databasePromise = null;

  async function getDatabase() {
    if (!databasePromise) {
      databasePromise = loadDatabase();
    }
    return databasePromise;
  }

  async function getSeeAttractions(city, search) {
    const { database, tableName } = await getDatabase();
    const statement = database.prepare(
      `SELECT * FROM "${tableName}" WHERE lower(trim(city)) = lower(trim(?))`
    );
    statement.bind([city]);
    const attractions = [];
    while (statement.step()) {
      const row = statement.getAsObject();
      const childAgeLimit = row.age_of_child == null ? null : Number(row.age_of_child);
      const ageBands = childAgeLimit == null
        ? []
        : [{ minAge: 0, maxAge: childAgeLimit, price: Number(row.child_price_usd) }];
      const openDates = getOpenDates(row, search?.startDate, search?.endDate);
      attractions.push({
        pageid: `local-${row.id}`,
        title: row.attraction,
        extract: row.description,
        fullurl: null,
        pricing: row.cost_usd == null
          ? { status: "unknown" }
          : { adultPrice: Number(row.cost_usd), ageBands, currency: "$" },
        opening: { status: "open", openDates },
        transportation: search?.hasCar ? null : {
          details: row.public_transport || null
        },
        sqlData: {
          datesClosed: row.dates_closed,
          daysOfWeekClosed: row.days_of_week_closed,
          childPriceNote: row.child_price_note,
          childAgeLimit,
          childPrice: row.child_price_usd
        }
      });
    }
    statement.free();
    return { attractions, source: "local-sql" };
  }

  return { getSeeAttractions };
}

async function loadDatabase() {
  let SQL;
  let sql;
  if (typeof globalThis.window !== "undefined") {
    const browserWindow = globalThis.window;
    if (typeof browserWindow.initSqlJs !== "function") {
      throw new Error("The browser SQLite library could not be loaded.");
    }
    SQL = await browserWindow.initSqlJs({
      locateFile: file => `./vendor/${file}`
    });
    const response = await fetch("./database.sql");
    if (!response.ok) throw new Error(`Local SQL file could not be loaded: ${response.status}`);
    sql = await response.text();
  } else {
    const [sqlJs, fs, moduleApi, pathApi] = await Promise.all([
      import("sql.js"),
      import("node:fs/promises"),
      import("node:module"),
      import("node:path")
    ]);
    const require = moduleApi.createRequire(import.meta.url);
    const sqlJsEntry = require.resolve("sql.js");
    SQL = await sqlJs.default({
      locateFile: file => pathApi.resolve(pathApi.dirname(sqlJsEntry), file)
    });
    sql = await fs.readFile(new URL("../../database.sql", import.meta.url), "utf8");
  }
  const database = new SQL.Database();
  database.run(sql);
  return { database, tableName: getAttractionsTableName(database) };
}

function getAttractionsTableName(database) {
  const tables = database.exec(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('attractions', 'bangkok_attractions') ORDER BY CASE name WHEN 'attractions' THEN 0 ELSE 1 END LIMIT 1"
  );
  const tableName = tables[0]?.values[0]?.[0];
  if (!tableName) {
    throw new Error("The local SQL file does not contain a supported attractions table.");
  }
  return tableName;
}

function getOpenDates(row, startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const openDates = [];
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) return openDates;

  for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    const monthDay = `${date.getMonth() + 1}/${date.getDate()}`;
    const closedDates = (row.dates_closed || "").split(",").map(value => value.trim());
    const closedDays = (row.days_of_week_closed || "").split(",").map(value => value.trim().toLowerCase());
    const dayName = date.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
    if (!closedDates.includes(monthDay) && !closedDays.includes(dayName)) {
      openDates.push(date.toISOString().slice(0, 10));
    }
  }
  return openDates;
}
