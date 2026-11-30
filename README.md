# Reading List — Assignment 10

Özcan Öztürk · 230408011 · CMP309 Web Programming

This continues my Assignment 9 Reading List in the same repository. The server now stores books and authors in MongoDB through Mongoose. Authors are shared references; tags stay inside each book. There is no login, and the React page uses ordinary CSS.

GitHub branch: [assignment10](https://github.com/230408011-debug/applyassigment/tree/assignment10). The `assignment9-final` tag marks the previous assignment's final commit (`eefc72e`). The development commits after that tag contain the changes for this assignment; the old in-memory store and validator were removed together in their own commit.

## Install and run

I used Node.js **26.13.1 LTS**, Express **5.3.0**, Mongoose **9.13.0**, and Docker Compose. `mongo:8` resolved to MongoDB **8.3.17** when I tested it. Install Node's current LTS and Docker with Compose first, then:

```sh
git clone --branch assignment10 https://github.com/230408011-debug/applyassigment.git assignment10
cd assignment10
docker compose up -d
docker compose ps
cp server/.env.example server/.env
cp client/.env.example client/.env
npm ci --prefix server
npm ci --prefix client
npm run seed --prefix server
npm start --prefix server
```

Wait until the MongoDB health check reports healthy before seeding. In another terminal, from the same repository root:

```sh
npm run dev --prefix client -- --host 127.0.0.1 --port 5173
```

Open **http://localhost:5173**. The API is **http://localhost:3000/api**. For server development, use `npm run dev --prefix server`, which uses Node's built-in `--watch`. Stop the running server before starting another server on the same port.

| Setting | File to edit locally | Default/example |
| --- | --- | --- |
| `PORT` | `server/.env` | `3000` |
| `CLIENT_ORIGIN` | `server/.env` | `http://localhost:5173` |
| `MONGODB_URI` | `server/.env` | `mongodb://127.0.0.1:27017/readinglist` |
| `VITE_API_URL` | `client/.env` | `http://localhost:3000` |

Restart the relevant process after changing configuration. The API URL does not include `/api`. `MONGOOSE_DEBUG=true` is an optional server environment setting for query logging. In this cloud workspace I needed `docker --host=unix:///var/run/docker.sock compose ...`; on a normal local Docker installation, the shorter commands above use its configured Docker context.

`npm run seed --prefix server` **empties both collections** and recreates four authors and eight books, including four genres, five rated books, and six books with tags. It can be repeated and disconnects when finished. Normal server startup never seeds or deletes data.

`docker compose down` stops the database without deleting the named volume. `docker compose down -v` deletes this project's database volume and its data; that command was used only for the required persistence experiment.

## Files and choices

```text
compose.yaml                  MongoDB 8, loopback port, health check, named volume
server/
  server.js                   connect and initialize indexes before listening
  db.js                       connection and optional debug logging
  app.js                      middleware, statistics, 404 and error handling
  models/Author.js             author rules and unique name
  models/Book.js               book rules, tags, reference and unique compound index
  models/toJSON.js             shared JSON transform
  routes/authors.js            author CRUD and deletion guard
  routes/books.js              book CRUD, populate and paging
  lib/input.js                body allowlists and ObjectId checks
  lib/query.js                query parsing and literal search escaping
  lib/errors.js               shared database-error translation
  seed.js                     repeatable sample data
  experiments.js              isolated scratch experiments, not an API import
  test/api.test.js             integration tests using a separate real database
  .env.example                safe configuration example
client/
  src/api/request.js           the shared Fetch helper
  src/api/books.js             books and statistics requests
  src/api/authors.js           author requests
  src/components/              forms, authors, filters, list, stats and paging
  src/App.jsx                 state, effects, AbortController and confirmed changes
  .env.example                API origin example
evidence/                     actual test results, experiments and screenshots
```

All database access in the application uses awaited Mongoose calls. The startup timeout is 3 seconds, and both models' indexes are initialized before accepting requests. An unavailable database produced a clear message and exit status 1; the captured output is in `evidence/startup-failure.txt`.

The schemas own field types, bounds, defaults and custom validation. Mongoose performs its normal casting, for example a numeric year string can become a Number. A `pre('validate')` hook computes the trimmed lowercase `titleKey`; the unique index is `(titleKey, author)`, so differently capitalized copies for the same author produce a real database duplicate-key error. The key is hidden from JSON, while the original title remains readable. Author names are trimmed and unique with MongoDB's normal case-sensitive comparison.

A book stores an author's ObjectId and returns the populated `{id, name}`. Both schemas share one transform that replaces `_id` with string `id` and removes `_id`, `__v` and the internal title key. Request bodies are restricted to editable fields, so client-supplied IDs, timestamps and unknown fields do not replace database values.

Book PUT and PATCH load the document, change it, validate the whole document and save it. PUT uses a fresh schema document to require the complete body and restore defaults for omitted optional fields. Changing only `read` also revalidates the rating: switching a rated book to unread without clearing its rating fails; the client sends `rating: null` with that action.

The list combines genre, read, author, tag and title search, sorting and pagination. Search text is escaped before making a case-insensitive regular expression, so `.*` means those two characters. Page queries and matching counts run in `Promise.all`, and `X-Total-Count` is exposed through CORS. Invalid or repeated query parameters return 400. Sorting by rating puts `null` ratings **first in ascending order and last in descending order**, because MongoDB orders BSON null before numeric values; `_id` breaks equal-value ties for stable paging.

Statistics use Mongoose aggregation with `$group` on each request, without loading the whole collection into JavaScript or saving counters. The average ignores null ratings, returns null when none are rated, and only populated genres appear in `byGenre`. Filters affect the list, not the overall statistics.

The page reloads confirmed server data after changes, shows server validation details, and aborts outdated list requests. It includes author creation/deletion, an author selector, tags, filters and previous/next controls. Deleting the only book on a later page moves back; an additional total-count check handles a page that becomes invalid after another change. The deletion guard is an application check, not a database foreign-key constraint or a transaction that covers concurrent writers.

## Verification

With MongoDB running:

```sh
npm test --prefix server
npm run lint --prefix client
npm run build --prefix client
```

All **13 integration tests passed** against the separate `readinglist_lab10_test` database. They cover schema defaults and IDs, filters/counts, invalid queries and IDs, author references, whole-document PATCH/PUT rules, the real unique index, author CRUD and guards, statistics, malformed JSON, generic errors, CORS and repeatable seeding. The tests remove only their own test database's documents. Expected invalid-request errors are logged by the error middleware during these tests; the final result is recorded in `evidence/api-test-results.txt`.

A separate headless Chromium check exercised the real React page and API: author creation and guarded deletion, book creation/editing/toggle/rating/deletion, normalized tags, duplicate and field errors, combined filters, paging and last-page deletion, error/retry, pending submit state, stale request cancellation and a 390px mobile viewport. It reported no page exceptions and observed five aborted requests. See `evidence/browser-results.json`, `evidence/desktop.png` and `evidence/mobile.png`; those screenshots are after the deletion test, so they show seven books rather than the eight-book seed.

## Reasoning questions

### 1. Persistence

After restarting a second API process against the same database, the total stayed at eight books and four authors. After `docker compose down` and `docker compose up -d`, those counts were still eight and four; after `down -v` and `up -d`, before any seed, both counts were zero. The `mongo_data:/data/db` mount in `compose.yaml` explains this: the named volume survives ordinary container removal, but `-v` removes it. I recorded the counts and Compose output in `evidence/persistence.json`, then restored the seed only after checking the empty database.

### 2. unique

Creating `Scratch case test` and then `SCRATCH CASE TEST` for the same author produced `MongoServerError` with code **11000**. `unique` creates a database index rather than a Mongoose validator, so it is not a `ValidationError` and the database is what rejects the duplicate. The shared translation helper maps error code 11000 to HTTP 409; there is no search-before-insert duplicate check.

### 3. Update validators

In the scratch script, `findByIdAndUpdate` with no options stored the future year **2027**; after restoring the valid year, the same update with `runValidators: true` raised a `ValidationError` for `year`. Update validators are opt-in and work on the update rather than a complete document, which also matters when a rating depends on `read`. This is why the real PUT and PATCH routes use find → change → save, with whole-document validation and access to both values.

### 4. Not found versus invalid

A malformed ID cannot be cast to ObjectId and would normally cause a Mongoose `CastError`; I reject malformed route IDs early with the stricter ObjectId helper and return 400. A 24-character hexadecimal ID can be queried successfully even if nothing has that ID, in which case `findById` returns null and the API returns 404. The curl captures show both cases separately.

### 5. Embedding versus referencing

Tags are small strings that belong to one book, so embedding makes them available with the book without a separate lookup. Authors are shared by many books and have their own fields and routes, so storing a reference avoids repeating author data. If tags later had shared descriptions, moderation or their own editable pages, I would consider a tag collection with references instead.

### 6. Integrity and populate

For the experiment, a temporary scratch API used the same delete operation but deliberately omitted the book-existence guard; its DELETE returned 204, and a subsequent GET of the remaining book returned 200 with `author: null`. The script restored that author and removed its temporary records afterwards; the normal API keeps the 409 guard. Mongoose debug logging for a ten-book list recorded **two queries**: one `books.find`, followed by one `authors.find` with an `$in` list of the referenced IDs. Populate replaces the references in the response with author documents; it does not enforce referential integrity or issue ten separate author queries in this example.

### 7. Secrets and configuration

The real connection setting is in my local `server/.env`, while the committed `server/.env.example` contains only the safe local example; `db.js` also has that password-free local fallback. The `.gitignore` excludes `.env` files and both node_modules directories, while explicitly allowing `.env.example`. A classmate copies the examples and changes their own `MONGODB_URI`, or sets that environment variable for a hosted database, without changing application code. A hosted URI containing a password must stay outside Git.

To repeat the non-destructive scratch checks after seeding:

```sh
cd server
node --env-file=.env experiments.js
```

The script creates temporary records, tests the duplicate index, update validation and a temporary unguarded route, restores the author reference, and cleans up in `finally`. The deliberately unsafe update and delete operations are **only experiments**, not the production routes. Actual structured output is in `evidence/experiments.json`.

## Self-study notes

- [Mongoose validation](https://mongoosejs.com/docs/validation.html) explains the difference between validation and unique indexes, and the limits of update validators. I applied the rules in the schemas and used document saves for changes.
- [MongoDB case-insensitive indexes](https://www.mongodb.com/docs/manual/core/index-case-insensitive/) describes collation as one option. I chose the assignment's other suggested approach, a normalized field, so the ordinary compound unique index can compare `titleKey` and author; both the scratch test and curl test exercise differently capitalized duplicates.
- [MongoDB `$group`](https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/) helped with counts, averages and genre totals. I chose aggregation so MongoDB summarizes the data before returning it to the server.
- [Mongoose ObjectId helpers](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.isObjectIdOrHexString()) distinguish castable values from actual ObjectIds or 24-character hex strings. My experiment found that a Mongoose document passed `isValidObjectId` but failed `isObjectIdOrHexString`; a real hex ID passed both and `bad` failed both, so route IDs use the strict helper.
- [Mongoose debug configuration](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.set()) accepts a callback with the collection, method and arguments. I enabled it only around the populate experiment and saw the two queries recorded in the JSON evidence.
- [Populate](https://mongoosejs.com/docs/populate.html) describes replacing references and returning null when the referenced document is missing. That matched the deliberately unguarded delete experiment.
- [Lean queries](https://mongoosejs.com/docs/tutorials/lean.html) return plain objects rather than Mongoose documents. My scratch result had `_id` and no `id` with lean, while the normal document's transformed JSON had `id` and no `_id`; I therefore do not use lean for the API responses.
- [BSON comparison order](https://www.mongodb.com/docs/manual/reference/bson-type-comparison-order/) explains the position of null ratings in ascending and descending sorts.
- [Compose logs](https://docs.docker.com/reference/cli/docker/compose/logs/) showed how to inspect the database separately from Express: `docker compose logs --tail 20 mongodb`. I checked startup and connection messages and saved a short actual log tail in `evidence/docker-log-tail.txt`.
- [Compose down](https://docs.docker.com/reference/cli/docker/compose/down/) explains why named volumes survive `down` and are removed with `down -v`, which agreed with the persistence experiment.

## Challenges

The first seed attempt exposed a mistake in my year bounds: passing a function directly to the numeric `max` option did not give the intended current-year check. I changed it to the numeric current year and reran the seed and invalid-year tests. I also had to handle a PATCH that changes only `read`, because otherwise an existing rating could escape validation, and distinguish a replacement body's defaults from a partial update.

Another small issue was reading the total count from the browser: a response header must be listed in CORS `exposedHeaders` before JavaScript can use it across ports. The workspace also initially lacked disk space for the MongoDB image; after clearing regenerable build/cache files and unused images, the database could run locally. The application remains a class exercise with a local database, no authentication and an application-level author deletion guard.

## curl evidence

The following are actual `curl --include` captures from the running API. They include complete status lines, headers and bodies; the creation/deletion examples leave the seed collection unchanged after the sequence. `evidence/curl.md` holds the same captures separately.

# Actual curl evidence

Captured on 2026-11-30 against the running MongoDB-backed API. IDs and timestamps change after reseeding.

### 1. Combined filters and total count

```sh
curl --include --silent --show-error --request GET 'http://localhost:3000/api/books?genre=fiction&read=true&limit=1&page=1'
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 2
Content-Type: application/json; charset=utf-8
Content-Length: 299
ETag: W/"12b-4d4or4/wyw1hmnwdwUKWzZwhvlo"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"The Left Hand of Darkness","author":{"name":"Ursula K. Le Guin","id":"6b0daa6da3fc21f07e832a34"},"year":1969,"genre":"fiction","read":true,"rating":4,"tags":["science fiction"],"createdAt":"2026-11-30T16:55:09.843Z","updatedAt":"2026-11-30T16:55:09.843Z","id":"6b0daa6da3fc21f07e832a39"}]
```

### 2. One book with populated author

```sh
curl --include --silent --show-error --request GET http://localhost:3000/api/books/6b0daa6da3fc21f07e832a38
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 292
ETag: W/"124-eAkaH0wtZQICvPsMH8BPsGbXY7E"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"A Wizard of Earthsea","author":{"name":"Ursula K. Le Guin","id":"6b0daa6da3fc21f07e832a34"},"year":1968,"genre":"fantasy","read":true,"rating":5,"tags":["classic","magic"],"createdAt":"2026-11-30T16:55:09.843Z","updatedAt":"2026-11-30T16:55:09.843Z","id":"6b0daa6da3fc21f07e832a38"}
```

### 3. Statistics before creation

```sh
curl --include --silent --show-error --request GET http://localhost:3000/api/stats
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-Hl10mb0NJIbl+ZiWMbe9RPd8gHQ"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":5,"unread":3,"averageRating":4.2,"byGenre":{"fantasy":1,"fiction":4,"history":1,"science":2}}
```

### 4. Create book and Location header

```sh
curl --include --silent --show-error --request POST http://localhost:3000/api/books --header 'Content-Type: application/json' --data '{"title":"Curl evidence book","author":"6b0daa6da3fc21f07e832a34","year":2020,"genre":"other","read":true,"rating":5,"tags":["Evidence"]}'
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b0daa9ee066293d1f6c5915
Content-Type: application/json; charset=utf-8
Content-Length: 281
ETag: W/"119-WQYNBMCyQSoSWiS8W9JxB4ugOZQ"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Curl evidence book","author":{"name":"Ursula K. Le Guin","id":"6b0daa6da3fc21f07e832a34"},"year":2020,"genre":"other","read":true,"rating":5,"tags":["evidence"],"createdAt":"2026-11-30T16:55:58.337Z","updatedAt":"2026-11-30T16:55:58.337Z","id":"6b0daa9ee066293d1f6c5915"}
```

### 5. Statistics after creation

```sh
curl --include --silent --show-error --request GET http://localhost:3000/api/stats
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 135
ETag: W/"87-sbFiGluZ78SFI848JYm8Xk63GVw"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":9,"read":6,"unread":3,"averageRating":4.333333333333333,"byGenre":{"fantasy":1,"fiction":4,"history":1,"other":1,"science":2}}
```

### 6. Invalid schema fields and details

```sh
curl --include --silent --show-error --request POST http://localhost:3000/api/books --header 'Content-Type: application/json' --data '{"title":" ","author":"6b0daa6da3fc21f07e832a34","year":999,"genre":"wrong"}'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 206
ETag: W/"ce-sNHZc0UjeFw96sYPx7bRjYYwCB4"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["title: Path `title` is required.","year: Path `year` (999) is less than minimum allowed value (1000).","genre: `wrong` is not a valid enum value for path `genre`."]}
```

### 7. Unread book cannot have rating

```sh
curl --include --silent --show-error --request POST http://localhost:3000/api/books --header 'Content-Type: application/json' --data '{"title":"Unread example","author":"6b0daa6da3fc21f07e832a34","year":2020,"rating":4}'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 125
ETag: W/"7d-NhSMjemHsBjkCNTfsAkHN1++mYs"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["rating: rating must be an integer from 1 to 5 and is allowed only for a read book"]}
```

### 8. Malformed id

```sh
curl --include --silent --show-error --request GET http://localhost:3000/api/books/not-an-id
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 28
ETag: W/"1c-yzeGeFbXoUp71HSkOL6vJVR7Lko"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid ObjectId"}
```

### 9. Well-formed missing id

```sh
curl --include --silent --show-error --request GET http://localhost:3000/api/books/000000000000000000000000
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 10. Missing referenced author

```sh
curl --include --silent --show-error --request POST http://localhost:3000/api/books --header 'Content-Type: application/json' --data '{"title":"Missing author example","author":"000000000000000000000000","year":2020}'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 55
ETag: W/"37-yWsbHReosiObF/5viKM7NA7QlCU"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"author must be the id of an existing author"}
```

### 11. Case-insensitive duplicate from database index

```sh
curl --include --silent --show-error --request POST http://localhost:3000/api/books --header 'Content-Type: application/json' --data '{"title":"CURL EVIDENCE BOOK","author":"6b0daa6da3fc21f07e832a34","year":2020,"genre":"other","read":true,"rating":5,"tags":["Evidence"]}'
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 63
ETag: W/"3f-hqYOddssbPo87/s+PkTQhr4i3bM"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A record with the same unique fields already exists"}
```

### 12. Author with books cannot be deleted

```sh
curl --include --silent --show-error --request DELETE http://localhost:3000/api/authors/6b0daa6da3fc21f07e832a34
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 71
ETag: W/"47-TRKEvkC5/FhT4Bdr3qxdLL3F26U"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This author still has books. Delete or reassign them first."}
```

### 13. Delete book with no response body

```sh
curl --include --silent --show-error --request DELETE http://localhost:3000/api/books/6b0daa9ee066293d1f6c5915
```

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

### 14. Repeat delete returns not found

```sh
curl --include --silent --show-error --request DELETE http://localhost:3000/api/books/6b0daa9ee066293d1f6c5915
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 15. Statistics after deletion

```sh
curl --include --silent --show-error --request GET http://localhost:3000/api/stats
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-Hl10mb0NJIbl+ZiWMbe9RPd8gHQ"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":5,"unread":3,"averageRating":4.2,"byGenre":{"fantasy":1,"fiction":4,"history":1,"science":2}}
```

### 16. Invalid repeated query parameter

```sh
curl --include --silent --show-error --request GET 'http://localhost:3000/api/books?read=true&read=false'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 42
ETag: W/"2a-Vi8nB9gvN6h4SWjAeQV37Js+UvA"
Date: Mon, 30 Nov 2026 16:55:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Repeated query parameter: read"}
```

## mongosh evidence

Run these from the repository root:

```sh
docker compose exec -T mongodb mongosh readinglist --quiet --eval 'print("db.books.findOne()"); printjson(db.books.findOne()); print("db.authors.findOne()"); printjson(db.authors.findOne()); print("db.books.getIndexes()"); printjson(db.books.getIndexes()); print("MongoDB version: " + db.version())'
```

The book's `author` is stored as an ObjectId, not a nested author object; tags are embedded strings. The separate author document holds the name and birth year. The `titleKey_1_author_1` entry has `unique: true`, so its two fields enforce a case-insensitive title per author after normalization. Internal `_id`, `__v` and `titleKey` appear in MongoDB itself but are removed or transformed in API JSON.

Actual output:

```text
db.books.findOne()
{
  _id: ObjectId('6b0daa6da3fc21f07e832a3a'),
  title: 'The Dispossessed',
  author: ObjectId('6b0daa6da3fc21f07e832a34'),
  year: 1974,
  genre: 'fiction',
  read: false,
  rating: null,
  tags: [
    'political'
  ],
  titleKey: 'the dispossessed',
  createdAt: ISODate('2026-11-30T16:55:09.843Z'),
  updatedAt: ISODate('2026-11-30T16:55:09.843Z'),
  __v: 0
}
db.authors.findOne()
{
  _id: ObjectId('6b0daa6da3fc21f07e832a35'),
  name: 'Aldous Huxley',
  born: 1894,
  createdAt: ISODate('2026-11-30T16:55:09.820Z'),
  updatedAt: ISODate('2026-11-30T16:55:09.820Z'),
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
      titleKey: 1,
      author: 1
    },
    name: 'titleKey_1_author_1',
    unique: true
  }
]
MongoDB version: 8.3.17

```
