import test from "node:test";
import assert from "node:assert/strict";
import { createLocalTripStore } from "../../src/storage/local-trip-store.js";

function storage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
}

test("saves, loads, and clears local trip state", () => {
  const store = createLocalTripStore(storage());
  assert.equal(store.save({ selections: ["1"] }), true);
  assert.deepEqual(store.load(), { selections: ["1"] });
  assert.equal(store.clear(), true);
  assert.equal(store.load(), null);
});

test("returns null for malformed or unavailable storage", () => {
  const broken = { getItem: () => "{", setItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); } };
  const store = createLocalTripStore(broken);
  assert.equal(store.load(), null);
  assert.equal(store.save({}), false);
  assert.equal(store.clear(), false);
  assert.equal(createLocalTripStore(null).load(), null);
});

test("isolates named trips by user", () => {
  const sharedStorage = storage();
  const alex = createLocalTripStore(sharedStorage, "alex");
  const sam = createLocalTripStore(sharedStorage, "sam");
  assert.equal(alex.saveNamed("Paris", { selections: ["1"] }), true);
  assert.equal(alex.listNamed().length, 1);
  assert.equal(sam.listNamed().length, 0);
  assert.deepEqual(alex.loadNamed(alex.listNamed()[0].id).value, { selections: ["1"] });
  assert.equal(alex.deleteNamed(alex.listNamed()[0].id), true);
  assert.equal(alex.listNamed().length, 0);
});

test("allows guests to save named trips in browser-local storage", () => {
  const sharedStorage = storage();
  const guest = createLocalTripStore(sharedStorage);
  const alex = createLocalTripStore(sharedStorage, "alex");
  const trip = { selections: ["attraction-1"] };

  assert.equal(guest.saveNamed("Weekend", trip), true);
  assert.deepEqual(guest.listNamed()[0].value, trip);
  assert.equal(alex.listNamed().length, 0);
});

test("updates a loaded named trip without creating a duplicate", () => {
  const store = createLocalTripStore(storage(), "alex");
  const original = { selections: [{ id: "attraction-1" }] };
  const updated = { selections: [{ id: "attraction-2" }] };

  assert.equal(store.saveNamed("Paris", original), true);
  const [trip] = store.listNamed();

  assert.equal(store.updateNamed(trip.id, "Paris and Rome", updated), true);
  assert.deepEqual(store.listNamed(), [{
    id: trip.id,
    name: "Paris and Rome",
    value: updated
  }]);
  assert.equal(store.updateNamed("missing-trip", "Missing", updated), false);
});

test("keeps the saved trip when the active trip is cleared for a new one", () => {
  const store = createLocalTripStore(storage(), "alex");
  const currentTrip = { selections: [{ id: "attraction-1" }] };
  const newTrip = { selections: [] };

  assert.equal(store.saveNamed("Paris weekend", currentTrip), true);
  assert.equal(store.save(newTrip), true);

  assert.deepEqual(store.load(), newTrip);
  assert.deepEqual(store.listNamed()[0].value, currentTrip);
});
