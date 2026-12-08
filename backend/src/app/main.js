import { createTravelApp } from "./bootstrap.js";
import { getCurrentUser, login, logout, register } from "../api/auth-client.js";
import { createLocalTripStore } from "../storage/local-trip-store.js";

const app = createTravelApp();
let selectionState = null;
let currentResults = [];
let currentUser = null;
let currentUserId = null;
let activeSavedTripId = null;
let tripStore = app.tripStore;

const form = document.querySelector("#search-form");
const searchButton = form.querySelector('button[type="submit"]');
const results = document.querySelector("#results");
const message = document.querySelector("#message");
const selected = document.querySelector("#selected");
const selectionEmpty = document.querySelector("#selection-empty");
const selectionCount = document.querySelector("#selection-count");
const budgetSummary = document.querySelector("#budget-summary");
const budgetTotal = document.querySelector("#budget-total");
const budgetSpent = document.querySelector("#budget-spent");
const budgetRemaining = document.querySelector("#budget-remaining");
const resultCount = document.querySelector("#result-count");
const errorOverlay = document.querySelector("#error-overlay");
const errorOverlayMessage = document.querySelector("#error-overlay-message");
const errorOverlayCloseButton = document.querySelector("#error-overlay-close");
const accountDialog = document.querySelector("#account-dialog");
const accountDialogOpenButton = document.querySelector("#account-dialog-open");
const accountDialogCloseButton = document.querySelector("#account-dialog-close");
const accountForm = document.querySelector("#account-form");
const accountStatus = document.querySelector("#account-status");
const registerButton = document.querySelector("#register-button");
const logoutButton = document.querySelector("#logout-button");
const saveTripControls = document.querySelector("#save-trip-controls");
const savedTrips = document.querySelector("#saved-trips");
const savedTripList = document.querySelector("#saved-trip-list");
const tripName = document.querySelector("#trip-name");
const saveTripButton = document.querySelector("#save-trip-button");
const createNewTripButton = document.querySelector("#create-new-trip-button");
const startDateInput = document.querySelector("#start-date");
const endDateInput = document.querySelector("#end-date");
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const serviceDownMessage = "Travel Buddy is down. Come back later!";
let serviceUnavailable = false;
let healthCheckInProgress = false;

if (!startDateInput.value) startDateInput.value = today;
if (!endDateInput.value) endDateInput.value = today;

function getInput() {
  return {
    city: document.querySelector("#city").value,
    startDate: document.querySelector("#start-date").value,
    endDate: document.querySelector("#end-date").value,
    adultCount: Number(document.querySelector("#adults").value),
    childAges: document.querySelector("#child-ages").value
      .split(",").map(value => value.trim()).filter(Boolean).map(Number),
    hasCar: document.querySelector("#has-car").checked,
    budget: Number(document.querySelector("#budget").value)
  };
}

function showMessage(text, type = "") {
  message.textContent = text;
  message.className = type;
  if (type === "error") showErrorOverlay(text);
}

function showErrorOverlay(text) {
  errorOverlayMessage.textContent = text;
  if (!errorOverlay.open) errorOverlay.showModal();
}

function showNoResultsMessage(city) {
  const prompt = "Wiki Voyage data unclear. Learn more about your city here:";
  message.replaceChildren(prompt, " ", createCityWikiVoyageLink(city));
  message.className = "error";
  showErrorOverlay(prompt);
  errorOverlayMessage.append(" ", createCityWikiVoyageLink(city));
}

errorOverlayCloseButton.addEventListener("click", () => errorOverlay.close());

errorOverlay.addEventListener("click", event => {
  if (event.target === errorOverlay) errorOverlay.close();
});

function updateServiceAvailability(available) {
  if (!available) {
    if (!serviceUnavailable) showErrorOverlay(serviceDownMessage);
    serviceUnavailable = true;
    return;
  }
  if (!serviceUnavailable) return;
  serviceUnavailable = false;
  if (errorOverlay.open && errorOverlayMessage.textContent === serviceDownMessage) {
    errorOverlay.close();
  }
}

async function checkServiceAvailability() {
  if (healthCheckInProgress) return;
  healthCheckInProgress = true;
  const controller = new globalThis.AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch("/api/health", {
      cache: "no-store",
      signal: controller.signal
    });
    updateServiceAvailability(response.status < 500);
  } catch {
    updateServiceAvailability(false);
  } finally {
    globalThis.clearTimeout(timeout);
    healthCheckInProgress = false;
  }
}

void checkServiceAvailability();
globalThis.setInterval(() => {
  void checkServiceAvailability();
}, 30_000);

function getCityWikiVoyageUrl(city) {
  return `https://en.wikivoyage.org/wiki/${encodeURIComponent(city.trim().replace(/\s+/g, "_"))}`;
}

function createCityWikiVoyageLink(city) {
  const link = document.createElement("a");
  link.href = getCityWikiVoyageUrl(city);
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = city.trim();
  return link;
}

function showCityWikiVoyageLink(city) {
  const cityHelp = document.querySelector("#city-help");
  cityHelp.textContent = "Learn more about your city here: ";
  cityHelp.append(createCityWikiVoyageLink(city));
}

function updateCityQuery(city) {
  const url = new URL(globalThis.location.href);
  if (city.trim()) {
    url.searchParams.set("city", city.trim());
  } else {
    url.searchParams.delete("city");
  }
  globalThis.history.replaceState({}, "", url);
}

function renderSelection() {
  selected.replaceChildren();
  const selections = selectionState?.selections ?? [];
  const budget = selectionState?.budget ?? Number(document.querySelector("#budget").value);
  const hasUnknownCost = selectionState?.aggregateStatus === "unknown";
  selectionEmpty.hidden = selections.length > 0;
  selected.hidden = selections.length === 0;
  selectionCount.textContent = String(selections.length);
  budgetTotal.textContent = `$${budget.toFixed(2)}`;
  budgetSpent.textContent = hasUnknownCost
    ? "Unknown"
    : `$${(selectionState?.knownTotal ?? 0).toFixed(2)}`;
  budgetRemaining.textContent = hasUnknownCost
    ? "Unknown"
    : `$${(selectionState?.remainingBudget ?? budget).toFixed(2)}`;
  updateAddToTripButtons();
  if (selections.length === 0) {
    budgetSummary.textContent = `Total spending: $0.00 | Remaining budget: $${budget.toFixed(2)}`;
    return;
  }
  selections.forEach(attraction => {
    const item = document.createElement("li");
    item.textContent = attraction.city ? `${attraction.name} — ${attraction.city}` : attraction.name;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      selectionState = app.removeSelection(selectionState, attraction.id);
      tripStore.save(selectionState);
      renderSelection();
    });
    item.append(remove);
    selected.append(item);
  });
  budgetSummary.textContent = hasUnknownCost
    ? "Total spending: unknown (an attraction has an unknown cost)."
    : `Total spending: $${selectionState.knownTotal.toFixed(2)} | Remaining budget: $${selectionState.remainingBudget.toFixed(2)}`;
}

function updateAddToTripButtons() {
  const selectedIds = new Set((selectionState?.selections ?? []).map(attraction => attraction.id));
  results.querySelectorAll("button[data-attraction-id]").forEach(button => {
    const isSelected = selectedIds.has(button.dataset.attractionId);
    button.disabled = isSelected;
    button.textContent = isSelected ? "Added to trip" : "Add to trip";
  });
}

function renderSavedTrips() {
  savedTrips.hidden = false;
  savedTripList.innerHTML = "";
  const trips = tripStore.listNamed();
  if (trips.length === 0) {
    savedTripList.textContent = "No saved trips yet.";
    return;
  }
  trips.forEach(trip => {
    const item = document.createElement("li");
    const load = document.createElement("button");
    load.type = "button";
    load.textContent = `Load ${trip.name}`;
    load.addEventListener("click", () => {
      activeSavedTripId = trip.id;
      tripName.value = trip.name;
      selectionState = trip.value;
      renderSelection();
      showMessage(`${trip.name} loaded.`, "success");
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      tripStore.deleteNamed(trip.id);
      if (activeSavedTripId === trip.id) activeSavedTripId = null;
      renderSavedTrips();
      showMessage(`${trip.name} deleted.`, "success");
    });
    item.append(trip.name, " ", load, " ", remove);
    savedTripList.append(item);
  });
}

function updateAccountUi() {
  const loggedIn = Boolean(currentUser);
  accountDialogOpenButton.textContent = loggedIn ? "Account" : "Log in / Register";
  accountDialogOpenButton.setAttribute(
    "aria-label",
    loggedIn ? `Account for ${currentUser}` : "Log in or register"
  );
  accountStatus.textContent = loggedIn
    ? `Logged in as ${currentUser}.`
    : "You can save trips on this device without an account, or log in to use account-specific trips.";
  document.querySelector("#email").disabled = loggedIn;
  document.querySelector("#password").disabled = loggedIn;
  if (loggedIn) document.querySelector("#password").value = "";
  accountForm.querySelector('button[type="submit"]').hidden = loggedIn;
  registerButton.hidden = loggedIn;
  logoutButton.hidden = !loggedIn;
  saveTripControls.hidden = false;
  renderSavedTrips();
}

accountDialogOpenButton.addEventListener("click", () => {
  accountDialog.showModal();
  if (!currentUser) document.querySelector("#email").focus();
});

accountDialogCloseButton.addEventListener("click", () => accountDialog.close());

accountDialog.addEventListener("click", event => {
  if (event.target === accountDialog) accountDialog.close();
});

function showAccountMessage(text, type = "") {
  accountStatus.textContent = text;
  accountStatus.className = type;
  if (type === "error") showErrorOverlay(text);
}

async function setLoggedInUser(account) {
  const currentSelectionState = selectionState;
  activeSavedTripId = null;
  tripName.value = "";
  currentUser = account.email;
  currentUserId = account.id;
  document.querySelector("#email").value = account.email;
  document.querySelector("#password").value = "";
  tripStore = createLocalTripStore(localStorage, currentUserId);
  const savedSelectionState = tripStore.load();
  selectionState = savedSelectionState
    ?? currentSelectionState
    ?? app.createSelectionState(Number(document.querySelector("#budget").value));
  if (!savedSelectionState) tripStore.save(selectionState);
  updateAccountUi();
  renderSelection();
}

function renderResults() {
  results.innerHTML = "";
  resultCount.textContent = `${currentResults.length} available`;
  currentResults.forEach(attraction => {
    const card = document.createElement("article");
    card.className = "card";
    const currency = attraction.pricing.currency || "$";
    const price = attraction.pricing.groupCost == null
      ? "Unknown cost"
      : `${currency}${attraction.pricing.groupCost.toFixed(2)}`;
    const heading = document.createElement("h3");
    heading.textContent = attraction.name;
    const description = document.createElement("p");
    description.className = "card-description";
    description.textContent = attraction.description || "No description available.";
    const cost = createLabeledText("Group cost", price, "card-price");
    card.append(heading, description, cost);
    if (attraction.sqlData?.datesClosed) {
      card.append(createLabeledText("Closed dates", attraction.sqlData.datesClosed, "card-detail"));
    }
    if (attraction.sqlData?.daysOfWeekClosed) {
      card.append(createLabeledText("Closed days", attraction.sqlData.daysOfWeekClosed, "card-detail"));
    }
    const childAges = getInput().childAges;
    if (attraction.sqlData?.childPriceNote
      && attraction.sqlData.childAgeLimit != null
      && childAges.some(age => age <= attraction.sqlData.childAgeLimit)) {
      card.append(createLabeledText("Child price", attraction.sqlData.childPriceNote, "card-detail"));
    }
    if (attraction.transportation?.status === "available" && attraction.transportation.details) {
      card.append(createLabeledText("Public transport", attraction.transportation.details, "card-detail"));
    }
    const disclaimer = document.createElement("p");
    disclaimer.className = "muted";
    if (attraction.pricing.disclaimer) {
      disclaimer.textContent = attraction.pricing.disclaimer;
    }
    if (disclaimer.textContent) card.append(disclaimer);
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.attractionId = attraction.id;
    button.textContent = "Add to trip";
    button.addEventListener("click", () => {
      try {
        selectionState = app.addSelection(selectionState, attraction);
        tripStore.save(selectionState);
        renderSelection();
        showMessage(`${attraction.name} added.`, "success");
      } catch (error) {
        showMessage(error.message, "error");
      }
    });
    card.append(button);
    results.append(card);
  });
  updateAddToTripButtons();
}

function createLabeledText(label, value, className = "") {
  const paragraph = document.createElement("p");
  paragraph.className = className;
  const heading = document.createElement("strong");
  heading.textContent = `${label}:`;
  paragraph.append(heading, ` ${value}`);
  return paragraph;
}

async function runSearch() {
  const input = getInput();
  searchButton.disabled = true;
  results.replaceChildren();
  document.querySelector("#city-help").textContent = "";
  showMessage("Searching the database and Wikivoyage…");
  try {
    updateCityQuery(input.city);
    selectionState = app.createSelectionState(input.budget, selectionState?.selections ?? []);
    const result = await app.search(input);
    currentResults = result.results;
    renderResults();
    renderSelection();
    if (result.noResults) {
      showNoResultsMessage(input.city);
    } else {
      showMessage(`${result.results.length} attractions found.`, "success");
    }
    showCityWikiVoyageLink(input.city);
  } catch (error) {
    currentResults = [];
    renderResults();
    renderSelection();
    showMessage(error.message, "error");
  } finally {
    searchButton.disabled = false;
  }
}

accountForm.addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const account = await login(
      document.querySelector("#email").value,
      document.querySelector("#password").value
    );
    await setLoggedInUser(account);
    showAccountMessage(`Logged in as ${account.email}.`, "success");
    accountDialog.close();
  } catch (error) {
    showAccountMessage(error.message, "error");
  }
});

registerButton.addEventListener("click", async () => {
  try {
    const account = await register(
      document.querySelector("#email").value,
      document.querySelector("#password").value
    );
    await setLoggedInUser(account);
    showAccountMessage(`Account created. Logged in as ${account.email}.`, "success");
    accountDialog.close();
  } catch (error) {
    showAccountMessage(error.message, "error");
  }
});

logoutButton.addEventListener("click", async () => {
  try {
    await logout();
    currentUser = null;
    currentUserId = null;
    activeSavedTripId = null;
    tripName.value = "";
    tripStore = app.tripStore;
    selectionState = tripStore.load()
      ?? app.createSelectionState(Number(document.querySelector("#budget").value));
    renderSelection();
    updateAccountUi();
    showAccountMessage("You have been logged out.", "success");
  } catch (error) {
    showAccountMessage(error.message, "error");
  }
});

function saveCurrentTrip(name) {
  if (!name) {
    showMessage("Enter a name for this trip.", "error");
    return false;
  }
  if (!selectionState || selectionState.selections.length === 0) {
    showMessage("Add at least one attraction before saving.", "error");
    return false;
  }
  const saved = activeSavedTripId
    ? tripStore.updateNamed(activeSavedTripId, name, selectionState)
    : tripStore.saveNamed(name, selectionState);
  if (saved) {
    renderSavedTrips();
    return true;
  } else {
    showMessage("This trip could not be saved.", "error");
    return false;
  }
}

saveTripButton.addEventListener("click", () => {
  const name = tripName.value.trim();
  const updatingSavedTrip = Boolean(activeSavedTripId);
  if (!saveCurrentTrip(name)) return;
  if (!updatingSavedTrip) tripName.value = "";
  showMessage(`${name} ${updatingSavedTrip ? "updated" : "saved"}.`, "success");
});

createNewTripButton.addEventListener("click", () => {
  activeSavedTripId = null;
  const newSelectionState = app.createSelectionState(Number(document.querySelector("#budget").value));
  const newTripSaved = tripStore.save(newSelectionState);
  selectionState = newSelectionState;
  tripName.value = "";
  renderSelection();
  if (!newTripSaved) {
    showMessage("New trip created, but it could not be saved in browser storage.", "error");
    return;
  }
  showMessage("New trip created.", "success");
});

form.addEventListener("submit", event => {
  event.preventDefault();
  runSearch();
});

selectionState = tripStore.load();
renderSelection();
updateAccountUi();
getCurrentUser()
  .then(account => account ? setLoggedInUser(account) : null)
  .catch(error => showAccountMessage(error.message, "error"));

const queryCity = new URL(globalThis.location.href).searchParams.get("city");
if (queryCity) {
  document.querySelector("#city").value = queryCity;
  runSearch();
}
