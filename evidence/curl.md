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
