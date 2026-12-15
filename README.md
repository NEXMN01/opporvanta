# OPPORVANTA

A public platform for discovering opportunities, trusted resources and pathways to education and career growth.

## Current architecture

- TanStack Start and TanStack Router with React and TypeScript
- Firebase Authentication and Cloud Firestore for account features
- Tailwind CSS with Radix-based interface components
- Cloud Storage remains deferred until plan and pricing requirements are confirmed

## Development

Node.js 20.19.0 or newer is required.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Fill in the Firebase web configuration in `.env.local`. The web configuration is public client configuration; never place Firebase Admin credentials or service-account private keys in a `VITE_*` variable.

## Commands

- `npm run dev` - start the development server
- `npm run build` - create a production build
- `npm run lint` - run ESLint
- `npm test` - run unit tests
- `npm run check` - run lint, tests and build
