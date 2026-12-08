# seis606-vibe-coding-project2

# TravelBuddy

A budget-aware travel attraction planner that helps travelers discover affordable attractions based on their destination, travel dates, group size, and transportation options. TravelBuddy also provides optional user accounts for managing a basic profile; attraction search remains available to guests.
Link: https://travelbuddy-urn2.onrender.com/
## Overview

TravelBuddy is a web application that simplifies trip planning by helping users find attractions that:

- Fit within their budget
- Are open during their travel dates
- Match their group size
- Include transportation information when traveling without a car

Rather than searching multiple websites for pricing, hours, and transportation details, travelers can enter their trip information and receive filtered attraction recommendations in one place.

Attraction searches use the backend search API and remain available to guests. Users may register and log in to access a protected profile page; account sessions and profile updates use the backend API.

## Features

### Attraction Search

Search for attractions using:

- Destination city
- Travel dates
- Number of adults
- Ages of child travelers
- Total budget
- Car availability

### Budget-Aware Recommendations

The application automatically filters attractions to include only those whose total admission cost falls within the user's budget.

### Group-Based Cost Calculations

TravelBuddy calculates costs based on the entire travel group:

```text
Total Cost =
(Adult Price × Number of Adults)
+
(Each Child's Age-Based Price)
```

### Attraction Selection

Users can create a trip plan by:

- Selecting attractions
- Tracking total spending
- Viewing remaining budget
- Removing attractions from their plan

The application prevents:

- Duplicate selections
- Budget overruns

### Public Transportation Support

When travelers do not have a car, attraction results include available:

- Bus information
- Train information
- Public transportation guidance
- Source attribution

If transportation information is unavailable, the application clearly identifies the missing data.

### User Accounts

Users may create an account with their full name, email, and password, log in, log out, and edit their profile. The backend persists account records and restores sessions through an HttpOnly cookie. The profile page uses frontend route checks backed by server-side session validation.

---

## User Inputs

TravelBuddy collects the following information:

| Input | Description |
|---------|-------------|
| City | Destination city being visited |
| Start Date | Beginning of trip |
| End Date | End of trip |
| Adults | Number of adult travelers |
| Child Ages | Age of each child traveler; used to apply age-band prices |
| Car Availability | Indicates whether the traveler has access to a vehicle |
| Budget | Total attraction budget for the group |
| Full Name | Name supplied when registering; editable in the profile |
| Email | Account email used to register and log in |
| Password | Password supplied at registration and login; stored by the backend as a salted scrypt hash |

---

## Business Rules

- Users must provide valid trip information before searching.
- At least one adult traveler is required.
- Budgets must be non-negative.
- Attractions must be open on at least one selected travel date.
- Attractions must fit within the specified budget.
- Missing pricing or transportation information must be labeled instead of assumed.
- Attraction details are never generated or invented.
- Account creation is optional; guests may continue to search for attractions and manage the current trip plan without logging in.
- Registration requires a full name, valid email address, password, and matching password confirmation.
- Login requires a valid email address and password; invalid credentials produce an error message.
- Only an authenticated user may access the profile route. Logging out clears the current session but does not delete the registered account.
- The backend persists account records outside the repository and uses an HttpOnly session cookie. This local account service is for demonstration and is not a production identity service.

---

## Data Sources

### Primary Source

- Wikivoyage API

TravelBuddy uses Wikivoyage as its primary source of destination and attraction information.

Reference:
https://enterprise.wikimedia.com/project-data/wikivoyage-api/

---

## Functional Requirements

### Search Requirements

The system must allow users to enter:

- Destination city
- Travel dates
- Adult count
- Child ages
- Budget
- Transportation preference

### Result Requirements

The system must:

- Display attraction names
- Show descriptions
- Calculate group costs
- Display attraction availability
- Show source attribution
- Include transportation information when available

### Planning Requirements

The system must:

- Allow multiple attraction selections
- Track total spending
- Display remaining budget
- Prevent duplicate selections
- Prevent plans from exceeding the budget

### Account Requirements

The frontend must allow users to register, log in, log out, and edit their full name through the backend account API. It must validate account form input, confirm that registration passwords match, display actionable validation and authentication errors, restore the backend session across page refreshes, and protect the profile page from unauthenticated access. Guest attraction search must remain available.

---

## Project Structure

```text
travelbuddy/
│
├── frontend/
│   └── src/
│       ├── components/
│       │   └── auth/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── types/
│       └── assets/
│
├── backend/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── models/
│   └── database/
│
├── docs/
│   ├── specification.md
│   ├── contract.md
│   ├── agent-log.md (complete at the end)
│   └── working-agreement.md 
│
└── README.md
```

---

## Team

### Carley Saeger
**Frontend Developer**

Responsible for:

- User interface design
- Form validation
- Navigation and React Router routes
- Displaying API responses and errors
- Registration, login, logout, and profile editing
- Backend API client, protected frontend routes, and session restoration

### Niamh O'Neill
**Backend Developer**

Responsible for:

- API development
- Database schema
- Authentication
- Business logic

---

## Development Approach

This project follows a **Contract-First Build with Midpoint Swap** workflow.

### Phase 1
- Frontend and backend are developed independently.
- Both components follow a shared contract and specification.

### Phase 2
- Components are integrated.
- Team members swap components and add features or improvements.

### Phase 3
- Final testing, review, and approval.

All AI-generated code is reviewed by a human before acceptance into the project.

---

## Milestones

### Milestone 1 – November 17

Deliverables:

- Frontend mockup
- Backend attraction data integration

### Future Milestones

- Attraction selection and budget tracking
- Public transportation integration
- Mobile optimization
- Saved-trip persistence through a future account API

---

## Success Criteria

The project is successful when:

- 95% of searches return results or a clear no-results message within 10 seconds.
- Attraction costs are calculated correctly.
- Budget filtering works for all searches.
- Public transportation information is displayed when available.
- Users can build attraction plans without exceeding their budget.
- The application works on desktop and mobile devices.
- Users can register with validated account details, log in and log out, and edit their profile.
- Unauthenticated users are redirected from the profile page while guest attraction search remains available.
- An authenticated backend session persists across page refreshes and is cleared by logout.

---

## Future Enhancements

Potential future features include:

- Interactive maps
- Saved trips
- Personalized recommendations
- Route optimization
- Multi-day itinerary planning
- Real-time transit data
- Hotel and flight recommendations

---

## Branch Information

```text
Feature Branch: 001-travel-attraction-planner
Status: Draft
Created: 2026-11-07
```

---

## Authors

- Carley Saeger
- Niamh O'Neill

SEIS-606: Vibe Coding
