# StudyTrack — Course and Task Tracker

CMP309 Web Programming final project · Özcan Öztürk · 230408011

StudyTrack is a local app for keeping university courses and assignment deadlines together. This branch implements the scope of the submitted proposal: React with Vite and plain CSS, Express 5, and SQLite through `sqlite3`. There is no login, online sharing, notification service or BirDeHa integration.

The submitted proposal is in [docs/Final_Project_Proposal_230408011.pdf](docs/Final_Project_Proposal_230408011.pdf). The implementation checklist is in [docs/requirements.md](docs/requirements.md). Previous lab assignments remain on their own branches in the same repository.

## Run locally

Use Node.js **26 LTS** and npm. The project was developed with Node 26.13.1.

```sh
git clone --branch studytrack-final --single-branch https://github.com/230408011-debug/applyassigment.git studytrack
cd studytrack
npm ci --prefix server
npm ci --prefix client
npm run build
npm start
```

Open **http://localhost:3000**. Express serves both the compiled page and `/api`, so the finished app uses one origin. SQLite tables are created on first start; your data stays in `server/data/studytrack.sqlite`, which is excluded from Git.

`sqlite3` includes a native Node addon. Its installation script is explicitly approved in `server/package.json` for the pinned version used by the lockfile. npm normally downloads its compatible prebuilt addon; if your platform needs a source build, install the usual C/C++ compiler, Python and make tools first.

For optional sample records:

```sh
npm run seed --prefix server
```

This adds two courses and three sample tasks **only if there are no courses**. It does not reset an existing database. The sample due dates are fixed examples, so their status changes as the calendar advances.

## Development and configuration

In separate terminals:

```sh
npm run dev:server
npm run dev:client
```

Vite uses `http://localhost:5173` and proxies `/api` to `http://127.0.0.1:3000`. If that port is already used by another assignment, stop that development server or choose a different Vite port. The server listens only on the local loopback interface.

The server runs without an environment file. To change its settings, copy `server/.env.example` to `server/.env` and edit:

| Setting | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | Local Express port |
| `DB_FILE` | `./data/studytrack.sqlite` | SQLite file, relative to `server/` unless absolute |

Restart after changes. When using a different server port during development, set `API_PROXY_TARGET` for Vite to the same server origin. Do not commit `.env`, databases, native modules or build output.

## Features

- **Dashboard:** total, pending, completed and overdue counts; the first five unfinished tasks ordered by due date.
- **Courses:** add, list, edit and delete a course with code/title. Codes are trimmed, uppercase and unique; deleting a course with tasks returns 409.
- **Tasks:** create/edit title, course, date-only due date, Low/Normal/High priority and optional description. Complete or reopen tasks; deletion asks for confirmation.
- **Filters:** case-insensitive title search combined with course and All/Pending/Completed/Overdue state.
- **Feedback:** loading, empty lists, field-specific validation errors, failure messages and retry. A failed save keeps the form's current values. Cancel does not send a change.
- **Navigation:** Dashboard, Courses and Tasks use URL hashes so browser back/forward works. The shared task form is available from each view.

Pending means **all unfinished tasks**, including overdue tasks. An unfinished task is overdue only when `dueDate < today` using the browser's local calendar date; a task due today is not overdue. Dates are stored as `YYYY-MM-DD`, without a time-zone conversion. The day refreshes while the app remains open and when the window regains focus.

All displayed records come from confirmed responses. After a successful mutation the page reloads courses/tasks; a failed mutation does not create a success message. Refresh requests use AbortController, and the forms/actions are disabled during loading or saving.

## Structure

```text
server/
  db.js                      sqlite3 promises, tables, foreign keys and index
  validation.js              input bounds, calendar dates and record IDs
  routes/courses.js          course list/create/edit/delete and task guard
  routes/tasks.js            task list/create/edit/delete and completion
  app.js                     JSON API, errors and built-client hosting
  server.js                  startup and shutdown
  seed.js                    optional examples without deleting existing data
  scripts/check-restart.js   actual server stop/restart verification
  test/api.test.js           HTTP tests against isolated SQLite databases
client/
  src/api/                   Fetch helper and course/task requests
  src/components/            labelled forms, lists, filters and dashboard
  src/lib/tasks.js           local-date statuses and derived filtering/counts
  src/lib/useLocalDay.js     local-calendar refresh
  src/App.jsx                view state, loading, mutations and cancellation
  src/styles.css             responsive plain CSS and focus styles
  test/tasks.test.js         date, filter and dashboard tests
  vite.config.js             React plugin and development API proxy
```

There are two SQLite tables. `courses(id, code, title)` is referenced by `tasks(id, courseId, title, description, dueDate, priority, completed)`. Each connection enables foreign keys, and the database also restricts course deletion, so the relationship is not protected solely by the page's controls. Queries bind parameters rather than building SQL from user input.

## API

| Resource | Methods | Success |
| --- | --- | --- |
| `/api/courses` | GET, POST | 200 list / 201 created |
| `/api/courses/:id` | PUT, DELETE | 200 updated / 200 `{deleted:true}` |
| `/api/tasks` | GET, POST | 200 list / 201 created |
| `/api/tasks/:id` | PUT, DELETE | 200 updated / 200 `{deleted:true}` |

Task GET results include `courseCode` and `courseTitle`; completion is JSON boolean even though SQLite stores 0/1. PUT sends the complete editable record, including `completed` when toggling/reopening. Creation returns a Location header. Invalid input is 400, a missing record is 404, and a duplicate course code or restricted course deletion is 409. Error responses are JSON `{error, details?}`; details maps fields to messages for the form. Unexpected errors are logged and return a generic 500 message.

Course code/title limits are 24/100 characters; task title/description limits are 120/2000 characters. Required text is trimmed. Date validation rejects impossible dates, such as 2026-02-29 and 2026-04-31; real leap days are accepted. Calendar years are limited to 1000–9999, matching the form.

## Verification

```sh
npm test
node server/scripts/check-restart.js
```

`npm test` first builds the React client, then runs **10 API tests and 6 date/filter tests**. The API checks course/task CRUD, case-insensitive course-code uniqueness, required fields, valid and invalid calendar dates, existing-course references, course deletion guards, SQLite foreign keys, malformed JSON, absent/invalid IDs, persistence, non-destructive seeding and production HTML/JavaScript serving. Client logic tests include both Pacific/Auckland and America/Los_Angeles midnight cases to catch accidental UTC date conversion.

The restart script creates a temporary database, starts the real server process, creates a course and task, stops it, starts it again with the same file and verifies both records over HTTP. It removes its temporary data afterwards. Its recorded result is [docs/evidence/server-restart.json](docs/evidence/server-restart.json). Test output is in [docs/evidence/test-results.txt](docs/evidence/test-results.txt).

The build and HTTP tests passed. **Interactive browser/mobile QA has not been run for this project in the current environment**, because the supported browser-control tool is unavailable. The CSS includes responsive breakpoints, labels, visible keyboard focus, text statuses and a skip link; visual appearance and interactive focus still need the manual checks below before final hand-in.

## Manual checks before final submission

1. Open an empty database: all views should show an understandable empty state. Create a course from Courses.
2. Add a task, edit it, complete it and reopen it. Cancel an edit and confirm the saved record stays unchanged.
3. Combine title search, course and state filters; a due-today task must remain Pending, while yesterday's unfinished task is Overdue.
4. Try deleting a course with tasks: the 409 message must be visible. Move/delete its tasks, then delete the course.
5. Stop the server and try a save: entered values must remain. Restart, retry, and check records after another restart.
6. Navigate with keyboard and browser back/forward; check all three views and forms at a phone width, including long titles and error messages.

## Development history and limitations

Changes are separated by implemented responsibility: requirements, SQLite setup, validation, each API resource, request modules, derived task logic, reusable components, each view, integration, styling, regression tests and documentation. Commit dates are the actual development dates; no commits are empty or backdated. There is no promised commit count in the written proposal, and this history does not claim to represent work on earlier days.

The app is for a single trusted local user, as proposed. It does not provide authentication or remote hosting. This GitHub branch is development work for the final application; it does not replace the already submitted proposal PDF or count as a new BirDeHa final-project submission.
