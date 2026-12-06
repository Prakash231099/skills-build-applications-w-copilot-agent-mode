# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Keep each tier responsible for its own concerns: the frontend renders API data and accessible request states, Express validates requests and applies capability behavior, and Mongoose schemas and seed scripts own persistence and data integrity.

- Presentation tier decision: Use React route components and the shared API client with relative `/api` paths; show loading, empty, and error states accessibly.
- Logic tier decision: Keep capability behavior in explicit Express service functions and return deliberate 4xx responses for invalid input or missing records.
- Data tier decision: Enforce required fields and valid relationships in Mongoose schemas; seed stable demo fixtures with upserts without clearing user data.
- Activity tracking approach: Validate activity input and existing user/team IDs before creating a record; calculate points from submitted minutes and set `occurredAt` on creation.
- Team management approach: Require a non-empty name and mascot, default members to an empty array, and validate member IDs before creating a team.
- Leaderboard approach: Sum activity points by team, sort highest total first, and assign 1-based ranks.
- Workout suggestions approach: Find the user by email, use their fitness goal and most recent activity to prioritize matching workouts, and return a reason; report an unknown user with a 4xx response.

## Test plan

Run the focused contract tests first, then build each application. A failing contract test identifies a behavior or data shape that does not meet the corresponding tier's contract; a build failure indicates a TypeScript or production compilation problem.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — failures indicate missing or incorrect model validation, defaults, or seed behavior.
- API command: `npm run test:api --prefix octofit-tracker/backend` — failures indicate incorrect endpoint behavior, response shape, ranking, recommendation, or invalid-input handling.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — failures indicate missing API rendering or inaccessible loading, empty, or error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — failures indicate backend TypeScript compilation or type errors.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — failures indicate frontend TypeScript or production-bundle compilation errors.
