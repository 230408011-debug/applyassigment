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
