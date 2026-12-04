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
