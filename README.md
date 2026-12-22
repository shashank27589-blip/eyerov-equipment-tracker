# ROVTrack · Equipment Management System

Shashank Kashyap | EyeROV internship project

A remote operations team needs a shared picture of which underwater equipment is available. ROVTrack lets operators maintain a MongoDB inventory, search by name, filter by type or status and watch fleet counts change across authenticated tabs.

## Live Demo

[Open ROVTrack](https://rovtrack-eyerov.onrender.com)

Render’s free tier may put the service to sleep after inactivity. The first page load can take longer while the service starts up.

### Demo Access

- **Email** — [recruiter@rovtrack.example](mailto:recruiter@rovtrack.example)
- **Password** — Provided privately for evaluation.

### Test real-time WebSocket synchronization

1. Sign in to the live application, open it in a second browser tab and confirm both dashboards show **Live**.
2. In the first tab, add a camera named **Demo Camera** with status **Operational**. Switch to the second tab and check that the new row appears without refreshing.
3. In the first tab, edit the camera, select **Under Maintenance** and save. In the second tab, check that the status and both affected counts update automatically. The total should stay the same.
4. Delete the camera you created and confirm it disappears from both tabs.

## Run locally

Install Node.js 24 with npm, Git and Docker Desktop with Linux containers. Use PowerShell from the repository root. On a fresh machine install with `winget install OpenJS.NodeJS.LTS`, `winget install Git.Git` and `winget install Docker.DockerDesktop`. Restart Windows if prompted and start Docker Desktop.

```powershell
git clone https://github.com/shashank27589-blip/eyerov-equipment-tracker.git
cd eyerov-equipment-tracker
node setup.js
docker compose up --build
```

Open [localhost:5173](http://localhost:5173) and use DEMO_EMAIL and DEMO_PASSWORD from backend/.env. Keep that file private. Setup creates missing .env files from both templates with a random signing key and password. Compose starts MongoDB 8, waits for a ping, seeds the account and six examples, starts Express and serves the Vite build with nginx once the API is healthy. Check `docker compose ps` or [API health](http://localhost:4000/api/health). Stop with `docker compose down`. The named database volume survives.

### Development without containerizing the app

Run setup first. Use a local MongoDB on port 27017 or run the mongo service below. Stop the full stack before switching modes.

```powershell
docker compose up -d --wait mongo
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
npm.cmd --prefix backend run seed
npm.cmd --prefix backend start
```

In another terminal at the root run `npm.cmd --prefix frontend run dev`. Use localhost in your browser to match the allowed origin.

| File | Variables and defaults |
|---|---|
| backend/.env | PORT 4000, CLIENT_URL http://localhost:5173, MONGODB_URI mongodb://127.0.0.1:27017/rovtrack |
| backend/.env | JWT_SECRET minimum 32 characters, DEMO_EMAIL operator@example.com, DEMO_PASSWORD minimum 10 characters and maximum 72 bytes |
| frontend/.env | VITE_API_URL http://localhost:4000/api and VITE_SOCKET_URL http://localhost:4000 |

Compose overrides the API port and uses mongo as the database hostname. The browser uses localhost for HTTP and WebSocket traffic. Docker builds use the frontend defaults and exclude .env files. Seed skips existing email and sample IDs or names, preserves edits and restores deleted samples on the next seed. Changing the password setting alone cannot reset an existing account. Choose a new demo email and reseed for a fresh login.

## Hosted demo and deployment

Recruiters can request a dedicated demo login from Shashank. The hosted account is separate from the locally generated account. Use sample records only. All demo users share the same editable inventory.

The optional `render.yaml` Blueprint runs one free Node service. Express serves the React build, REST endpoints and Socket.IO on one origin. Render supplies the service URL for CORS and WebSocket origin checks. The browser uses relative API paths. The first startup seeds the inventory. Subsequent hosted starts skip seeding when the account exists.

1. Create a free MongoDB Atlas cluster and a database user with read/write access only to `rovtrack`.
2. Create a Render Blueprint from this repository. Keep the free plan. Supply `MONGODB_URI` with the database name in the connection string and a random `DEMO_PASSWORD` privately in Render. The Blueprint generates the JWT key. Keep secrets out of Vite variables.
3. In Atlas Network Access, allow the service's outbound IP ranges from Render's Connect menu. Retry deployment if the first connection failed before access was configured.
4. Check `/api/health`, sign in and repeat the two-window test below. Allow time for a sleeping free service to start. Changing the password variable alone does not rotate the stored password.

### Render startup troubleshooting

Render supplies `RENDER=true`. Both startup processes select `rovtrack` explicitly, even when the URI omits the database. Atlas authenticates against `admin`. Grant the database user only `readWrite` on `rovtrack`. Server selection waits up to 30 seconds on Render.

Check the first failure line in Render Logs. For **AUTH**, verify the Atlas database user and percent-encode reserved characters in its URI password once. For **PERMISSION**, check the database role and cluster restrictions. For **NETWORK**, compare Render outbound ranges with the Atlas IP access list and confirm the cluster is running. For **DNS**, check the Atlas hostname. For **TLS**, check certificate trust and network access without disabling verification. For **URI**, copy the Atlas Drivers URI again and replace all placeholders. Keep database credentials separate from the app's `DEMO_PASSWORD`.

## Design

```mermaid
flowchart LR
  A[React dashboard] -->|Axios REST + JWT| B[Express API]
  B -->|Mongoose| C[(MongoDB)]
  C -->|Write acknowledged| B
  B -->|Socket.IO event| D[Authenticated tabs]
  D -->|GET inventory| B
```

- **frontend/** contains the React Router session gate and login in main.jsx, Axios client in api.js, dashboard and native dialog in Dashboard.jsx, and Tailwind styles in style.css.
- **backend/** contains Express and socket authentication in server.js, CRUD routes in equipment.js, schemas in models.js, seed.js and api.test.js.
- **Root** contains Compose, environment initialization, ESLint and browser.js for Chrome automation. Each npm package has its own lock file.

Equipment documents contain _id, trimmed name (1–80 characters), type and status. Types are Underwater ROV, Camera, Sonar, Thruster, Sensor, Control Unit and Other. Status is Operational, Under Maintenance or Offline. Users have name, unique lowercase email and a bcrypt hash excluded from ordinary queries. Both schemas record createdAt and updatedAt.

## API contract

Base URL is http://localhost:4000/api. Send JSON. Include `Authorization: Bearer <token>` except for login and health.

| Method | Path | Success |
|---|---|---|
| GET | /health | 200 with connected flag or 503 |
| POST | /auth/login | email and password → 200 with token |
| GET | /auth/me | 200 with _id, name and email |
| GET | /equipment | 200 array, newest update first |
| GET | /equipment/:id | 200 document |
| POST | /equipment | 201 created document |
| PUT | /equipment/:id | 200 updated document |
| DELETE | /equipment/:id | 200 removed document |

POST and PUT equipment bodies require all three fields, e.g. `{"name":"Bow camera","type":"Camera","status":"Operational"}`. Errors return a message with 400 for invalid fields or ID, 401 for authentication, 404 for missing records or 500 for unexpected failures.

The Socket.IO client sends auth.token over WebSocket. Each successful write broadcasts the document on `equipment:created`, `equipment:updated` or `equipment:deleted`. Tabs fetch the current list on each event and connection. A request counter discards stale replies. Replacing the list prevents event echoes from duplicating rows. Counts use the full list even during filtering.

JWTs last eight hours. Logout clears localStorage and disconnects the current dashboard. A copied token remains usable until expiry. Browser scripts can access localStorage. Use only local demo data. Before hosting, add HTTPS, login throttling, private authenticated MongoDB, revocation and secure cookie handling with CSRF protection. All accounts share one inventory. Concurrent edits use last write wins. For larger fleets consider pagination, indexed search and incremental socket updates.

## Verification

With the seeded app running and Chrome installed, run from the root on a disposable demo inventory. Browser tests create temporary records and replace screenshots.

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd --prefix frontend run build
npm.cmd --prefix backend test
npm.cmd run browser
```

For a manual check, sign into two windows. Add a camera in A and watch B gain one row. Edit its status to Under Maintenance. Check both counts without refreshing. Disconnect B, change status in A, then reconnect B and confirm recovery. Delete in A and check both windows.


[Verification report](docs/tests.md) · API, Chrome synchronization, reconnect, persistence, lint, production build and Docker health passed locally.

## Screenshots

![Equipment dashboard](docs/screenshots/dashboard.png)

[Login](docs/screenshots/login.png) · [Add](docs/screenshots/add.png) · [Edit](docs/screenshots/edit.png) · [Sending window](docs/screenshots/sender.png) · [Receiving window](docs/screenshots/receiver.png) · [Mobile](docs/screenshots/mobile.png)
