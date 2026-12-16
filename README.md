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

## Deploy to Netlify

This project uses TanStack Start with Nitro's Netlify preset. `netlify.toml` configures the build command as `npm run build`, the publish directory as `dist`, Node.js 20.19.0, and `NITRO_PRESET=netlify`. Nitro generates the server function and its route configuration during the build.

Connect the GitHub repository to Netlify, or deploy locally after running `npx netlify login`:

```sh
npx netlify deploy --build --prod
```

Set these build environment variables in Netlify using the same Firebase web app configuration used locally:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID`

Add the deployed Netlify domain to Firebase Authentication authorized domains. Firestore rules are deployed separately with the Firebase CLI; Netlify only hosts the application and its server function. Do not add a `/* /index.html` SPA redirect because Nitro generates the SSR function route.
