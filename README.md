# CampusCrate

CampusCrate is a campus lost-and-found board. Students can post lost or found
items, search and filter reports, contact the person who posted an item, and
mark a report resolved when an item is returned.

## Features

- Create, edit, view, resolve/reopen, and delete lost/found reports.
- Search by title, description, or location; filter by type, category, and status.
- Sort and paginate reports, with board-wide statistics.
- Validate form input in the browser and API; return structured field-level errors.
- Store reports in MongoDB through Mongoose.
- Show loading, empty, network-error, and success states in the React UI.

## Screenshots

![CampusCrate board](docs/screenshots/board.png)

![CampusCrate home page](docs/screenshots/home-top.png)

There is no hosted live demo yet. The screenshots above are included as a visual
demonstration.

## Technology

- React 19 and Vite
- Node.js and Express 5
- MongoDB and Mongoose
- Zod request validation
- Vitest, Supertest, Testing Library, and MongoDB Memory Server
- Docker Compose for a local MongoDB instance

## Architecture

```text
React UI (client/src)
  -> itemsApi / fetch (client/src/api)
  -> Express routes and validation (server/src/routes, server/src/middleware)
  -> controllers (server/src/controllers)
  -> Mongoose Item model (server/src/models)
  -> MongoDB
```

In development, Vite serves the client on port 5173 and proxies `/api` requests
to Express on port 5000. In production, Express serves the built client from
`client/dist` when that directory exists.

## Requirements

- Node.js 22.12 or newer and npm
- Docker Desktop (or another local MongoDB 8 instance)

## Setup and run

From the repository root:

1. Install dependencies:

   ```sh
   npm install
   ```

2. Start MongoDB with Docker Compose:

   ```sh
   docker compose up -d mongo
   ```

   Alternatively, point `MONGODB_URI` at an already running MongoDB instance.

3. Create `server/.env` from `server/.env.example`. The example defaults work
   with the Docker Compose database:

   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://127.0.0.1:27017/campuscrate
   CLIENT_ORIGIN=http://localhost:5173
   ```

4. Start the API and frontend:

   ```sh
   npm run dev
   ```

5. Open <http://localhost:5173>.

The API health endpoint is <http://localhost:5000/api/health>. To load sample
reports, run `npm run seed` from the repository root. **Seeding deletes all
existing reports in the configured database before inserting the demo data.**

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API and MongoDB health |
| `GET` | `/api/items` | List, search, filter, sort, and paginate reports |
| `GET` | `/api/items/stats` | Board-wide report counts |
| `GET` | `/api/items/:id` | Get a report |
| `POST` | `/api/items` | Create a report |
| `PATCH` | `/api/items/:id` | Edit or resolve/reopen a report |
| `DELETE` | `/api/items/:id` | Delete a report |

## Tests and checks

Run the app tests, production client build, and linter from the root:

```sh
npm test
npm run build
npm run lint
```

The API tests use an in-memory MongoDB instance, so they do not require the
Docker database. The React tests use Vitest and Testing Library.

## Code0 development experience

The Code0/CodeZero VS Code agent was used as a development assistant for these
review activities. Its suggestions were treated as prompts to investigate, not
as authoritative findings.

1. **Architecture and request-flow review:** Asked Code0 to summarize the
   project architecture and trace a board request from React to MongoDB.
   **Independently verified:** followed the client API module, Express routes,
   controller, Mongoose model, and database connection code. **Outcome:** the
   React → Express → Mongoose → MongoDB flow is documented above.
2. **Robustness review:** Asked Code0 to identify potential correctness and
   reliability risks. **Independently verified:** checked the cited API
   middleware, database connection settings, payload limit, and related API
   tests. **Outcome:** the review produced items to consider; no behavior was
   changed based only on AI suggestions.
3. **Requirements and test review:** Asked Code0 to compare the existing app
   with the project brief and inspect its testing coverage.
   **Independently verified:** ran the API and React test suites, production
   build, and lint locally. **Outcome:** the verified checks passed; this README
   records the setup and current limitations.

## Known limitations

- There is no authentication or authorization. Anyone who can access the API
  can create, edit, resolve, or delete reports.
- Contact names and email addresses are shown to users viewing a report. Use
  demo data for evaluation and do not enter sensitive personal information.
- There is no image upload, messaging system, or hosted deployment.
- The seed command replaces all reports in the configured database.
