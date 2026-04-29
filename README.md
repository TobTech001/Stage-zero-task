# Genderize Classifier API

Small Node.js API for the HNG backend task. It calls the Genderize API, extracts the prediction fields, computes confidence, and returns a structured response.

## Endpoint

```http
GET /api/classify?name={name}
```

Success response:

```json
{
  "status": "success",
  "data": {
    "name": "john",
    "gender": "male",
    "probability": 0.99,
    "sample_size": 1234,
    "is_confident": true,
    "processed_at": "2026-04-01T12:00:00Z"
  }
}
```

Error response:

```json
{ "status": "error", "message": "<error message>" }
```

## Rules Implemented

- Calls `https://api.genderize.io?name={name}`.
- Extracts `gender`, `probability`, and `count`.
- Renames `count` to `sample_size`.
- Sets `is_confident` to `true` only when `probability >= 0.7` and `sample_size >= 100`.
- Generates `processed_at` on every request using UTC ISO 8601.
- Returns `400` for missing or empty `name`.
- Returns `422` when `name` is not a string.
- Returns an error when Genderize has no prediction.
- Adds `Access-Control-Allow-Origin: *` to responses.

## Run Locally

Requires Node.js 18 or newer.

```bash
npm start
```

Then test:

```bash
curl "http://localhost:3000/api/classify?name=john"
```

## Deploy

This repo includes `api/classify.js`, so it can be deployed directly to Vercel.

Set the base URL from your deployment as the submission URL, for example:

```text
https://your-app.vercel.app
```

The full endpoint will be:

```text
https://your-app.vercel.app/api/classify?name=john
```
