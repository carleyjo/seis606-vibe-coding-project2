# Student Tester Feedback (Travel Buddy)

| Finding | From | Decision | Reason | Where it changed |
|---|---|---|---|---|
| When users enter a search and then log in, they could not add attractions from that search without receiving the error `can't access property "selections", state is null`. If users clicked Find Attractions again, it would work. | Adam Levonian | Fixed | Would cause user annoyance. | `main.js` |
| Users were required to log in to create trips. | Adam Levonian | Fixed | Allows users to keep a list even if they are not logged in. | `main.js`, `local-trip-store.js`, and `storage.test.js` |
| When a user enters a city or word Travel Buddy cannot find in the database or Wikivoyage, the popup link to Wikivoyage was not clickable. | Adam Levonian | Fixed | Better user experience. | `main.js` and `styles.css` |
| Entering a date like `02/29/2027` causes a pop-up that says “Please fill out this field.” | Adam Levonian | Deferred | Could not replicate; received an error on an invalid date. | — |
| Accounts are deleted when the site goes to sleep. | Adam Levonian | Deferred | Part of using Render's free tier. | — |
| It would be helpful if, after adding an attraction, the “Add to trip” button changed to say “Added” or something similar. | Matthew Baxter | Fixed | Makes it much easier for users to see what is already added. | `main.js` and `styles.css` |
| Changing the number of adults changed the number of attractions that came back. | Matthew Baxter | Deferred | Additional travelers increase attraction costs, which can exceed the budget. | — |
| When using the budget control, if the fourth decimal place is zero, it does not appear. | Uchenna Obidiegwu | Fixed | The budget now uses whole numbers only. | `index.html` |
| Add images and links to booking. | Anh Nguyen | Deferred | This would be a good feature, but it is out of scope. | - |
