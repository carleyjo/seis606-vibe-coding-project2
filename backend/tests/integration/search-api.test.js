import test from "node:test";
import assert from "node:assert/strict";
import { createTravelBuddyServer } from "../../src/api/http-server.js";

async function startServer(t, travelApp) {
  const server = createTravelBuddyServer({}, travelApp);
  server.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}

test("POST /api/attractions/search returns the backend search response", async t => {
  const search = {
    city: "London",
    startDate: "2026-12-10",
    endDate: "2026-12-12",
    adultCount: 2,
    childAges: [8],
    hasCar: false,
    budget: 100
  };
  const expected = {
    results: [{ id: "london-eye", name: "London Eye" }],
    sourceStatus: "fresh",
    search,
    noResults: false
  };
  let receivedSearch;
  const baseUrl = await startServer(t, {
    async search(input) {
      receivedSearch = input;
      return expected;
    }
  });

  const response = await fetch(`${baseUrl}/api/attractions/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(search)
  });

  assert.equal(response.status, 200);
  assert.deepEqual(receivedSearch, search);
  assert.deepEqual(await response.json(), expected);
});

test("the server can search local SQL attractions without a browser window", async t => {
  const tomorrow = new Date();
  tomorrow.setHours(0, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const searchDate = [
    tomorrow.getFullYear(),
    String(tomorrow.getMonth() + 1).padStart(2, "0"),
    String(tomorrow.getDate()).padStart(2, "0")
  ].join("-");
  const baseUrl = await startServer(t);

  const response = await fetch(`${baseUrl}/api/attractions/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      city: "Bangkok",
      startDate: searchDate,
      endDate: searchDate,
      adultCount: 1,
      childAges: [],
      hasCar: false,
      budget: 100
    })
  });

  assert.equal(response.status, 200);
  const searchResult = await response.json();
  assert.ok(searchResult.results.length > 0);
  assert.equal(searchResult.results[0].source.provider, "Local SQL");
});

test("POST /api/attractions/search reports invalid input as a contract error", async t => {
  const baseUrl = await startServer(t, {
    async search() {
      const error = new Error("City is required.");
      error.code = "INVALID_INPUT";
      throw error;
    }
  });

  const response = await fetch(`${baseUrl}/api/attractions/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({})
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: { code: "INVALID_INPUT", message: "City is required.", details: [] }
  });
});

test("POST /api/attractions/search reports source failures without a success response", async t => {
  const baseUrl = await startServer(t, {
    async search() {
      throw new Error("Wikivoyage is unavailable.");
    }
  });

  const response = await fetch(`${baseUrl}/api/attractions/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      city: "London",
      startDate: "2026-12-10",
      endDate: "2026-12-12",
      adultCount: 1,
      childAges: [],
      hasCar: false,
      budget: 100
    })
  });

  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), {
    error: {
      code: "SOURCE_UNAVAILABLE",
      message: "Wikivoyage is unavailable.",
      details: []
    }
  });
});
