# @kubesec/api-client

The typed client of core-api. `openapi.json` is an unchanged copy of `api/openapi.json` in
kubesec-backend; `src/generated/schema.ts` is generated from it. Never edit either by hand.

When the API changes:

```sh
cp ../kubesec-backend/api/openapi.json packages/api-client/openapi.json
pnpm --filter @kubesec/api-client generate
pnpm typecheck
```

A unit test fails when the generated file does not match `openapi.json`.

```ts
const api = createApiClient({ baseUrl: "http://localhost:8080", token });
const course = await unwrap(api.GET("/api/v1/courses/{slug}", { params: { path: { slug } } }));
```

- `unwrap` returns the body or throws an `ApiError` with the status and the API's problem document.
- `Schemas["CourseDetail"]` is the type of a response or request body.
- The apps call the API only on the server, so the access token never reaches the browser.
