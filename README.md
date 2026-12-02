# React + TypeScript + Vite

## Admin tools

Admins can manage member profiles and learning content at `/dashboard/admin`. Content documents are edited as JSON so nested lesson dialogues, quiz questions, and conversation quizzes can be maintained without dropping fields. Members can receive and read in-app messages from the admin panel.

On the current Firebase Spark plan, admins can block a member's access to the app. The app checks this status at sign-in and while the member is signed in, then signs them out when access is blocked. This does not disable the Firebase Authentication account itself.

Lessons, learning content, and quizzes are cached in the browser for 24 hours to reduce Firestore reads on reload. Saving or deleting content in the admin panel invalidates the relevant caches in that browser; other browsers may take up to 24 hours to see updates. Clearing browser storage also forces a fresh read. If browser storage is blocked or full, caching lasts only until the page is reloaded and a warning is logged. Account access checks and user progress still use Firestore.

Run the cache and mocked Firestore read-count tests with Node.js 22:

```sh
node --experimental-strip-types --experimental-vm-modules --test scripts\tests\contentCache.test.mjs scripts\tests\firestoreReads.test.mjs
```

To disable the Firebase Authentication account itself, upgrade the project to Firebase Blaze, then deploy the included callable function and Firestore rules:

```sh
firebase deploy --only functions:setAccountDisabled,firestore:rules
```

Cloud Functions may incur charges on the Blaze plan. The Firebase project alias is in `.firebaserc`. Admin pages require the `admin` or `super_admin` custom claim.

When assigning an admin role with `node scripts/setAdminClaim.js <uid> [admin|super_admin|user]`, the script synchronizes the role claim and an existing Firestore member profile.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
