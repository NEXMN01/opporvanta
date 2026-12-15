# Project architecture

- Keep public page definitions in a shared browser-safe module and distinct TanStack route files per page; this gives each page its own metadata without duplicate layouts.
- Mount the public shell once around the root Outlet; modules can evolve independently in later phases.
- Availability notices prevent unfinished services from being mistaken for working ones.
- Use TanStack server functions for future app-internal backend logic, matching the supported runtime.
- Backend is Firebase Authentication and Cloud Firestore. Analytics is optional and must never prevent app startup.
- Cloud Storage remains deferred until plan and pricing requirements are confirmed.
- Firestore rules are the client-side authorization boundary: public content requires published/public fields, private records require owner identity, and unmatched collections default to deny.
- Role checks and privileged writes must come from trusted server-side code using Firebase Admin SDK custom claims. UI checks are not security controls.
- Protected account pages live under the client-only `_authenticated` layout; every private server function must independently validate the bearer token.
- The root AuthProvider owns the sole Firebase Auth listener; sign-out clears the account cache before removing the session.
- Account deletion requires recent password verification and removes only the validated caller's personal Firestore data.
- Never put Firebase Admin credentials or service-account private keys in the repository or in a `VITE_*` variable.
