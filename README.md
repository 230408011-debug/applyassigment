# Assignment 11 — Reading List authentication

Özcan Öztürk — 230408011 — CMP309 Web Programming

This continues Assignment 10 in the same repository. The `assignment10-final` tag points to the previous submission (3313f138); new work is on `assignment11`. The commits record actual development times, without backdating. The instructor determines whether the elapsed development period satisfies the course's progress requirement.

## Run locally

Use Node.js 26 LTS, Docker Compose and npm. This project uses ES modules, Express 5, Mongoose 9, bcrypt 6, jsonwebtoken 9 and React with React Router. No Express Router, cookies, sessions, dotenv, body-parser or Vite proxy is used.

```sh
git clone --branch assignment11 https://github.com/230408011-debug/applyassigment.git assignment11
cd assignment11
docker compose up -d
npm ci --prefix server
npm ci --prefix client
npm run init-env --prefix server
cp client/.env.example client/.env
npm run seed --prefix server
npm start --prefix server
# In another terminal:
npm run dev --prefix client
```

The environment generator creates `server/.env` using cryptographic randomness and refuses to overwrite an existing file. Read the seed credentials from that private local file; never commit it. Seed resets users, authors and books in the configured database, so use a development database. `reader1@example.com` owns five books, `reader2@example.com` owns three, and `admin@example.com` has the admin role; all three initially use SEED_PASSWORD. There are four authors, three genres, rated books and tagged books.

Run `npm run seed-admin --prefix server` to create or update only ADMIN_EMAIL with ADMIN_PASSWORD and role admin. Existing user IDs are preserved, missing credentials fail clearly, and no public endpoint creates an admin. The ordinary seed and the targeted admin seed intentionally read different password variables.

Defaults are API port 3000, client origin http://localhost:5173 and MongoDB database `readinglist11`. The recorded runs used API 3011 and client 5181 with matching environment settings; change PORT, CLIENT_ORIGIN and client VITE_API_URL together when repeating that setup. The database is separate from the previous assignment's `readinglist` database.

| Variable | Purpose |
| --- | --- |
| PORT | API listening port |
| CLIENT_ORIGIN | Exact allowed browser origin |
| MONGODB_URI | Mongo connection and development database |
| JWT_SECRET | At least 32 characters; generated with randomBytes(32) as hex |
| JWT_EXPIRES_IN | Default 1h; explicit time units or positive numeric seconds |
| SEED_PASSWORD | Password for the three general seed accounts |
| ADMIN_EMAIL / ADMIN_PASSWORD | Targeted admin seed credentials |
| VITE_API_URL | Client API origin, in client/.env |

## Files and data

`server/server.js` exports createApp and declares every route directly on app. `start.js` validates configuration, connects MongoDB and starts listening. Models contain User, Author and Book; middleware contains authentication, role checking, ID validation and the finish-event request logger. Password and admin helpers are shared by the relevant routes and scripts. `create-local-env.js`, `seed.js`, `seed-admin.js`, `experiments.js` and `test/api.test.js` cover setup, reproducibility and checks.

The User model trims/lowercases email, applies a unique index and plausible address validation, stores passwordHash with select:false, and defaults role to user. Shared JSON transforms remove _id, __v and passwordHash and expose id. Passwords require at least eight characters and at most 72 UTF-8 bytes; hashes use bcrypt cost 12. Neither responses nor logs contain passwords or hashes.

Every Book has a required User owner. Startup synchronizes Book indexes, replacing the old global title/author uniqueness with `(owner, titleKey, author)` uniqueness. This synchronization intentionally changes indexes in the configured development database; review it before using a different database. Legacy ownerless books are not assigned to an arbitrary user; the provided reset seed creates owned records.

The client separates request/session helpers, AuthContext, useAuth and ProtectedRoute. Stored token and user load before the first API request; `/api/me` verifies the restored session. A bootstrap server error offers retry without deleting a valid session, while a challenged 401 clears it and returns to login with a message. Login restores the originally requested internal location. Only token and public user fields are stored; passwords are never persisted.

## Middleware and API behavior

| Order | Reason |
| --- | --- |
| Request logger | Records method, URL, status and duration when response finishes; no bodies or Authorization values |
| cors | Answers preflight before authentication; exposes count, Location and WWW-Authenticate |
| express.json | Parses JSON before public and protected handlers |
| Register/login | Public endpoints |
| requireAuth prefixes | Protect /api/me, /api/books, /api/stats and /api/authors |
| validateId, requireRole, handlers | Validate route IDs and apply admin restrictions before mutations |
| JSON 404, four-argument error handler | Consistent missing routes, malformed JSON 400 and safe unexpected 500 |

POST `/api/auth/register` returns 201 and a public user, ignoring extra role fields. Duplicate email returns 409 and invalid credentials 400. POST `/api/auth/login` returns token and user; unknown email and wrong password both return the same 401 body and Bearer challenge. Unknown users still perform a dummy bcrypt comparison. HS256 tokens contain sub and role plus iat/exp; verification pins HS256 and loads the current database user, so a deleted user loses access and a changed role takes effect immediately.

GET `/api/me` returns the authenticated user. All book reads, creates, updates, deletes, counts and statistics use the authenticated owner; body owner fields are ignored. Another user's book and an absent book both return 404, including for admins. Author reads and additions are available to every authenticated user; PATCH and DELETE require admin and return 403 otherwise. An author referenced by any user's book cannot be deleted (409).

Assignment 10 features remain: populated authors, filtering, search, sorting, paging with X-Total-Count, tags, read toggles, nullable ratings, full PUT replacement defaults, validated PATCH and per-reader statistics. The UI disables pending actions, preserves invalid form values, reports server validation details and cancels stale list requests. Admin edit/delete controls are hidden from readers, and a server 403 is still displayed if a previously permitted action becomes forbidden.

## Checks

```sh
npm test --prefix server
npm test --prefix client
npm run lint --prefix client
npm run build --prefix client
```

The API suite passed 20 tests against isolated real MongoDB databases, including authorization boundaries, hash privacy, malformed JSON, seed repeatability, index behavior and missing-secret startup. Three storage tests cover valid sessions, absent/corrupt storage and invalid saved user/token records. Actual Chromium checks covered registration/login, refresh, original-location return, expiration, session retry, CRUD, duplicate and validation errors, pagination after deletion, pending controls, request cancellation, mobile layout, admin actions and stale-role 403 responses. See evidence for complete results and reader/admin screenshots. Test database names are separate from the running application database.

## Seven reasoning answers

1. **CORS ordering.** In the actual wrong-order browser experiment, OPTIONS returned 401 without Access-Control-Allow-Origin; Chromium reported a blocked preflight and never sent GET. With cors before requireAuth, OPTIONS returned 204 and GET returned 200. The preflight advertises Authorization in Access-Control-Request-Headers but does not carry the bearer token itself.

2. **bcrypt and cost.** SHA-256 is designed to be fast, which helps attackers try many guesses; bcrypt deliberately makes each password guess expensive and includes a salt. Three actual hashes at cost 10 averaged 75.07 ms, while cost 14 averaged 1267.31 ms (about 16.88 times slower) on this machine. Higher cost raises both attacker guessing time and server CPU/latency per login; production routes use cost 12 and these timings are machine-dependent.

3. **Signed role claims.** Changing a token's payload role to admin without resigning it returned 401 in the actual curl test. jwt.decode could still read the edited admin claim because decoding is not signature verification. Authentication uses jwt.verify with HS256 pinned, then reads the current database user instead of trusting a stale role claim.

4. **401, 403 and 404.** Missing, expired and tampered bearer tokens return 401 with WWW-Authenticate: Bearer. An authenticated reader attempting an admin author deletion receives 403. Reading another user's book returns 404, the same as a missing book, to avoid disclosing ownership or existence. 403/404 would misdescribe missing authentication, 401 would misdescribe a known reader's insufficient role, and 403 on a foreign book would reveal that it exists.

5. **Unknown-user timing.** Six wrong-password requests averaged 317.19 ms and six unknown-email requests averaged 316.56 ms; both returned the same 401 message. Comparing against a cost-12 dummy hash reduces the obvious lookup-only timing difference. Small measurements do not prove constant-time behavior over a network, and the registration endpoint's duplicate-email 409 can still disclose whether an address exists.

6. **Logout and revocation.** I logged out in the browser, confirmed local storage was cleared and the page returned to login, then reused the old token with actual curl: it still returned 200. Client logout removes local credentials but does not revoke a signed token before exp. Immediate server revocation would need a denylist or token-version check; this assignment uses short-lived access tokens without implementing refresh or revocation infrastructure.

7. **Storage tradeoff.** localStorage makes bearer headers straightforward but injected JavaScript can steal its contents, so escaping output and avoiding unsafe HTML remain necessary. An HttpOnly cookie prevents direct JavaScript reads but is automatically attached by the browser and needs appropriate SameSite/CSRF controls. This assignment requires localStorage and Authorization headers rather than cookie sessions.

## Self-study and challenges

The [bcrypt documentation](https://github.com/kelektiv/node.bcrypt.js) explains the 72-byte limit; I enforce UTF-8 bytes as well as the minimum character count. The [jsonwebtoken documentation](https://github.com/auth0/node-jsonwebtoken) explains algorithm restrictions, expiry units, TokenExpiredError and JsonWebTokenError; verification failures share a safe challenged 401 while database failures reach the 500 handler. The [Node crypto documentation](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback) informed private secret generation, and [MDN WWW-Authenticate](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/WWW-Authenticate) explains the challenge header.

Refresh tokens would let a client obtain a new short-lived access token through a separate, longer-lived credential with rotation/reuse controls. They are a study topic here, not an implemented endpoint. Dummy hashing, expired tokens and signature tampering were checked experimentally rather than assuming decoded claims were safe.

The main implementation challenges were removing the previous Router structure while retaining validation, preventing a restored session's first request from losing its token, and distinguishing bootstrap network errors from invalid credentials. MongoDB also refused index creation with less than its required free disk space; removing regenerable caches restored space without deleting project source or database data. Tests and evidence use isolated data and remove temporary experiment users/books afterward.

For the expired curl case, `server/experiments.js` signed a test-only HS256 token using the private development secret and `expiresIn: -1`, making exp already past. For tampering it split a real token, changed only the decoded payload role and base64url-encoded that payload again, leaving the original signature unchanged. The browser expiration check separately used a one-second token and waited for its expiry; neither experiment weakens production verification.

## Recorded database output

These commands were run with mongosh inside the running MongoDB container against readinglist11. The full bcrypt value is deliberately redacted; the field, algorithm/cost prefix, owner IDs and actual index output remain visible. There is no plaintext password field. Book owner and author are stored as separate ObjectId references, rather than embedded user credentials or author documents.

```text
db.users.findOne()
{
  _id: ObjectId('6b130b4110991ed10cee6c51'),
  email: 'reader1@example.com',
  passwordHash: '$2b$12$<bcrypt hash redacted>',
  role: 'user',
  createdAt: ISODate('2026-12-04T18:49:37.032Z'),
  updatedAt: ISODate('2026-12-04T18:49:37.032Z'),
  __v: 0
}
db.books.findOne()
{
  _id: ObjectId('6b130b4110991ed10cee6c5b'),
  owner: ObjectId('6b130b4110991ed10cee6c51'),
  title: 'Brave New World',
  author: ObjectId('6b130b4110991ed10cee6c55'),
  year: 1932,
  genre: 'fiction',
  read: true,
  rating: 4,
  tags: [
    'dystopia'
  ],
  titleKey: 'brave new world',
  createdAt: ISODate('2026-12-04T18:49:37.660Z'),
  updatedAt: ISODate('2026-12-04T18:49:37.660Z'),
  __v: 0
}
db.books.getIndexes()
[
  {
    v: 2,
    key: {
      _id: 1
    },
    name: '_id_'
  },
  {
    v: 2,
    key: {
      owner: 1,
      titleKey: 1,
      author: 1
    },
    name: 'owner_1_titleKey_1_author_1',
    unique: true
  }
]
MongoDB version: 8.3.17

```

# Browser Network preflight evidence

Observed in Chromium through Chrome DevTools Protocol while the real React client called the API across ports. The selected OPTIONS request advertised the Authorization header; the preflight itself did not send the bearer value.

Request:

```json
{
  "method": "OPTIONS",
  "url": "http://localhost:3011/api/books?sort=createdAt&order=asc&page=1&limit=10",
  "headers": {
    "Access-Control-Request-Headers": "authorization",
    "Access-Control-Request-Method": "GET",
    "Origin": "http://localhost:5181"
  }
}
```

Response:

```json
{
  "status": 204,
  "headers": {
    "Access-Control-Allow-Headers": "authorization",
    "Access-Control-Allow-Methods": "GET,HEAD,PUT,PATCH,POST,DELETE",
    "Access-Control-Allow-Origin": "http://localhost:5181",
    "Access-Control-Expose-Headers": "X-Total-Count,Location,WWW-Authenticate",
    "Vary": "Origin, Access-Control-Request-Headers"
  }
}
```

The successful application request followed the preflight. A separate real-browser ordering experiment is in cors-order.json: placing requireAuth before cors rejected OPTIONS with 401 and no allowed-origin header, so the browser did not send the protected GET.


# Actual curl evidence

Captured against the running API. Passwords, bearer values and the login token are replaced with labelled placeholders. Other status lines, headers and response fields are preserved. Content-Length is the original length before token redaction. The displayed --data-binary @- reads the shown JSON from stdin; use your private environment values when repeating these requests.

### 1. Register a normal user with no hash

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/auth/register' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"email":"evidence-1796410814696@example.com","password":"<SEED_PASSWORD from local environment>"}
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 170
ETag: W/"aa-RxWxkqWYzxQJNb2q37dEbKK5zes"
Date: Fri, 04 Dec 2026 19:00:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"evidence-1796410814696@example.com","role":"user","createdAt":"2026-12-04T19:00:15.077Z","updatedAt":"2026-12-04T19:00:15.077Z","id":"6b130dbfac321ace7cf2beeb"}
```

### 2. Registration ignores an extra admin role

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/auth/register' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"email":"role-1796410814696@example.com","password":"<SEED_PASSWORD from local environment>","role":"admin"}
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 166
ETag: W/"a6-2KwXpm0nCXUGmtFdL5eit/KFiX4"
Date: Fri, 04 Dec 2026 19:00:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"role-1796410814696@example.com","role":"user","createdAt":"2026-12-04T19:00:15.395Z","updatedAt":"2026-12-04T19:00:15.395Z","id":"6b130dbfac321ace7cf2beec"}
```

### 3. Duplicate email from the unique index

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/auth/register' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"email":"EVIDENCE-1796410814696@EXAMPLE.COM","password":"<SEED_PASSWORD from local environment>"}
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 63
ETag: W/"3f-hqYOddssbPo87/s+PkTQhr4i3bM"
Date: Fri, 04 Dec 2026 19:00:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A record with the same unique fields already exists"}
```

### 4. Invalid email

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/auth/register' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"email":"not-an-email","password":"<SEED_PASSWORD from local environment>"}
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 82
ETag: W/"52-JK+5RUDrQTOE3EtH3SyVfava0pw"
Date: Fri, 04 Dec 2026 19:00:16 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["email: Enter a plausible email address"]}
```

### 5. Too short password

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/auth/register' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"email":"short@example.com","password":"short"}
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 79
ETag: W/"4f-EdwArbDPuXkiO2mIuL1MfdOWegA"
Date: Fri, 04 Dec 2026 19:00:16 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"password must have at least 8 characters and at most 72 UTF-8 bytes"}
```

### 6. Successful login returns token and public user

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/auth/login' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"email":"evidence-1796410814696@example.com","password":"<SEED_PASSWORD from local environment>"}
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 381
ETag: W/"17d-IKgdgHdHnV0jDkq+oO02VwdOiQA"
Date: Fri, 04 Dec 2026 19:00:16 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"<redacted>","user":{"email":"evidence-1796410814696@example.com","role":"user","createdAt":"2026-12-04T19:00:15.077Z","updatedAt":"2026-12-04T19:00:15.077Z","id":"6b130dbfac321ace7cf2beeb"}}
```

### 7. Wrong password

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/auth/login' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"email":"evidence-1796410814696@example.com","password":"wrong-password"}
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Fri, 04 Dec 2026 19:00:16 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 8. Unknown email has the same response

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/auth/login' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"email":"missing-1796410814696@example.com","password":"wrong-password"}
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Fri, 04 Dec 2026 19:00:16 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 9. Current user with token

```sh
curl '--include' '--silent' '--show-error' '--request' 'GET' 'http://localhost:3011/api/me' '--header' 'Authorization: Bearer <EVIDENCE_USER_TOKEN>'
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 170
ETag: W/"aa-RxWxkqWYzxQJNb2q37dEbKK5zes"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"evidence-1796410814696@example.com","role":"user","createdAt":"2026-12-04T19:00:15.077Z","updatedAt":"2026-12-04T19:00:15.077Z","id":"6b130dbfac321ace7cf2beeb"}
```

### 10. Current user without token

```sh
curl '--include' '--silent' '--show-error' '--request' 'GET' 'http://localhost:3011/api/me'
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 11. Role changed without re-signing the token

```sh
curl '--include' '--silent' '--show-error' '--request' 'GET' 'http://localhost:3011/api/me' '--header' 'Authorization: Bearer <TAMPERED_TOKEN>'
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 12. Expired signed token

```sh
curl '--include' '--silent' '--show-error' '--request' 'GET' 'http://localhost:3011/api/me' '--header' 'Authorization: Bearer <EXPIRED_TOKEN>'
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 13. Another users book is 404

```sh
curl '--include' '--silent' '--show-error' '--request' 'GET' 'http://localhost:3011/api/books/6b130b4110991ed10cee6c5d' '--header' 'Authorization: Bearer <READER_ONE_TOKEN>'
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 14. Body owner is ignored on creation

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/books' '--header' 'Authorization: Bearer <READER_ONE_TOKEN>' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"title":"Ownership evidence 1796410814696","author":"6b130b4110991ed10cee6c54","year":2020,"owner":"6b130b4110991ed10cee6c52"}
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Location: /api/books/6b130dc1ac321ace7cf2beef
Content-Type: application/json; charset=utf-8
Content-Length: 324
ETag: W/"144-uSSLwQF6lXacJ1+QB0NPDuj+thg"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"owner":"6b130b4110991ed10cee6c51","title":"Ownership evidence 1796410814696","author":{"name":"Ursula K. Le Guin","id":"6b130b4110991ed10cee6c54"},"year":2020,"genre":"other","read":false,"rating":null,"tags":[],"createdAt":"2026-12-04T19:00:17.079Z","updatedAt":"2026-12-04T19:00:17.079Z","id":"6b130dc1ac321ace7cf2beef"}
```

### 15. Normal user cannot delete an author

```sh
curl '--include' '--silent' '--show-error' '--request' 'DELETE' 'http://localhost:3011/api/authors/6b130b4110991ed10cee6c54' '--header' 'Authorization: Bearer <READER_ONE_TOKEN>'
```

```http
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 49
ETag: W/"31-LtJ9CSxc63A6NgUN9SWIXTjjG8U"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This action requires an administrator"}
```

### 16. Normal user may add a shared author

```sh
curl '--include' '--silent' '--show-error' '--request' 'POST' 'http://localhost:3011/api/authors' '--header' 'Authorization: Bearer <READER_ONE_TOKEN>' '--header' 'Content-Type: application/json' '--data-binary' '@-'
```

JSON supplied on stdin (private password replaced):

```json
{"name":"Unused evidence author 1796410814696"}
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Location: /api/authors/6b130dc1ac321ace7cf2bef0
Content-Type: application/json; charset=utf-8
Content-Length: 157
ETag: W/"9d-vJ3X/eQqZvcR5iSN3cHD4s/b1Hs"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"name":"Unused evidence author 1796410814696","createdAt":"2026-12-04T19:00:17.109Z","updatedAt":"2026-12-04T19:00:17.109Z","id":"6b130dc1ac321ace7cf2bef0"}
```

### 17. Admin deletes an unused author

```sh
curl '--include' '--silent' '--show-error' '--request' 'DELETE' 'http://localhost:3011/api/authors/6b130dc1ac321ace7cf2bef0' '--header' 'Authorization: Bearer <ADMIN_TOKEN>'
```

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5


```

### 18. First users private statistics

```sh
curl '--include' '--silent' '--show-error' '--request' 'GET' 'http://localhost:3011/api/stats' '--header' 'Authorization: Bearer <READER_ONE_TOKEN>'
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-+nTW+Z6NmDyzn24tHSk+H7OQ9eo"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":6,"read":3,"unread":3,"averageRating":4.333333333333333,"byGenre":{"fantasy":1,"fiction":4,"other":1}}
```

### 19. Second users different statistics

```sh
curl '--include' '--silent' '--show-error' '--request' 'GET' 'http://localhost:3011/api/stats' '--header' 'Authorization: Bearer <READER_TWO_TOKEN>'
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 85
ETag: W/"55-1/nYjDE8pATt/YcCaEi58tpxbzk"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":3,"read":2,"unread":1,"averageRating":4,"byGenre":{"history":1,"science":2}}
```

### 20. Owned filtered page and total count

```sh
curl '--include' '--silent' '--show-error' '--request' 'GET' 'http://localhost:3011/api/books?read=true&limit=1&page=1' '--header' 'Authorization: Bearer <READER_ONE_TOKEN>'
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
X-Total-Count: 3
Content-Type: application/json; charset=utf-8
Content-Length: 329
ETag: W/"149-EbBkE9C2KOJCKYwnGe2TQC7PLMw"
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"owner":"6b130b4110991ed10cee6c51","title":"A Wizard of Earthsea","author":{"name":"Ursula K. Le Guin","id":"6b130b4110991ed10cee6c54"},"year":1968,"genre":"fantasy","read":true,"rating":5,"tags":["classic","magic"],"createdAt":"2026-12-04T18:49:37.659Z","updatedAt":"2026-12-04T18:49:37.659Z","id":"6b130b4110991ed10cee6c58"}]
```

### 21. Remove the temporary book

```sh
curl '--include' '--silent' '--show-error' '--request' 'DELETE' 'http://localhost:3011/api/books/6b130dc1ac321ace7cf2beef' '--header' 'Authorization: Bearer <READER_ONE_TOKEN>'
```

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5181
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Date: Fri, 04 Dec 2026 19:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5


```
