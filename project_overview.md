# UniConnect — Project Overview

## What It Is
A **frontend-only** web app for internship management. Four roles (student, company, university coordinator, internship coordinator) use the same UI flows with **mock data** stored in the browser (`localStorage`).

## Tech Stack
- **Framework**: React 18.3.1 + React Router DOM v6
- **Icons**: Lucide React
- **Styling**: Tailwind CSS + project CSS files
- **Build**: Create React App (react-scripts 5.0.1)
- **Deployment**: Static hosting (e.g. Vercel SPA rewrites in `Uniconnect-Frontend/vercel.json`)

## Project Root
`Uniconnect-Frontend/`

## Directory Structure
```
src/
├── auth/                  # SignIn, SignUp, ForgotPassword + authFunctions.js
├── mock/
│   └── mockStore.js       # Seed data + localStorage persistence (demo “database”)
├── Roles/
│   ├── student/           # Student flows + studentFunctions.js
│   ├── company/           # Company flows + companyFunctions.js
│   ├── uniCoordinator/    # Uni coordinator + uniCoordinatorFunctions.js
│   └── internCoordinator/ # Intern coordinator + companyCoordinatorFunctions.js
├── services/              # Data layer (calls mock store only — no network)
├── shared/                # Header, Footer, Sidebar, NotificationBell, etc.
├── utils/
│   └── aiRecommendations.js  # CV keyword matching → internship match score
├── Styles/
├── App.js
└── index.js
```

## Authentication
- **Local demo auth**: email + password checked against mock user records; session keys include `uniConnectUserId`, `uniConnectUserRole`, `uniConnectUserEmail`, `uniConnectUserName`.
- **Sign-up** adds a new user + profile to the mock store (no email verification).
- **Logout** uses `clearAuthSession()`.

## Data Layer
- All CRUD goes through `src/services/*` and `src/mock/mockStore.js`.
- State survives reloads via `localStorage` key `uniConnectMockDb` (seed resets if the store is missing or invalid).

## Scripts (from `Uniconnect-Frontend/`)
```
npm start       # dev server
npm run build   # production build
npm test        # test runner
```
