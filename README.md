# kisiau-frontend

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

This project uses strict TypeScript without `allowJs`. Vue components with scripts should use `<script setup lang="ts">` so their imports retain component types. Check them with `pnpm exec vue-tsc --noEmit -p tsconfig.app.json`.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
pnpm install
```

Environment files (`.env` and `.env.*`) are ignored, except `.env.example` for non-secret examples. Never put secrets in `VITE_*` variables: Vite exposes those values to the browser.

### Compile and Hot-Reload for Development

```sh
pnpm dev
```

Routes are defined in `src/router/index.ts`. Use explicit top-level paths (`/`, `/login`, and `/register`); an empty top-level auth path can match `/` without a child view and hide the landing page.

### Page layouts

- `src/App.vue` contains the root `RouterView`. Routes select their layouts; individual views should not import a layout again.
- `layouts/BaseLayout.vue` renders the shared navbar, a nested `RouterView`, and the footer for `/` (`Landing`).
- `layouts/DashboardLayout.vue` uses Nuxt UI's `UDashboardGroup` and `UDashboardSidebar` with custom navigation and a nested `RouterView` for protected pages. The sidebar footer's 個人設置 popover contains links to settings, profile, and home, plus logout. On desktop, drag the sidebar's right edge to resize or collapse it, double-click to reset its width to 220px, or use the sidebar button to collapse and expand it. At widths of 700px or less, `UDashboardSidebarToggle` opens a left-side slideover without moving the main content. It closes on navigation and does not change the desktop sidebar state. `/dashboard` redirects to `/dashboard/overview` (`Overview`).
- `layouts/AuthLayout.vue` renders the Go Back link and a nested `RouterView` for `/login` (`Login`) and `/register` (`Register`). Each has an explicit top-level path with a default child view, keeping the auth layout from matching `/`.
- `views/auth/auth.css` contains shared form styles. Keep authentication page content in `LoginView.vue` and `RegisterView.vue`, and reusable UI components in `components/`.
- `src/utils/` holds reusable frontend helpers, including amount and date formatting. Keep view-specific state and handlers in their views.
- `src/styles/globals.css` defines shared `.ks-btn` and `.ks-input` styles. The login `UButton` uses a local flex layout so the loading icon and label stay on one line.

To add a public page with the site navigation, add its route under `BaseLayout`'s `children`. To add a protected dashboard page with the sidebar, add its route under `DashboardLayout`'s `children`; it inherits `requiresAuth: true` from the parent. Child paths should be relative, such as `profile`, to retain the parent URL prefix.

The dashboard breadcrumb links back to `Overview`. Set `meta.breadcrumb` to the page label when adding another dashboard route.

Brand icons live in `public/icon-light.svg` and `public/icon-dark.svg`. The landing hero, navbar, and SVG favicon use the light variant by default and switch to the dark variant when `prefers-color-scheme: dark` matches. This switches the icons only, not the page theme.

The site uses [LINE Seed TW](https://seed.line.me/index_tw.html), self-hosted in `public/fonts/line-seed-tw/` with the original SIL Open Font License in `license.txt`. Global `@font-face` rules in `src/styles/globals.css` load Regular (400), Bold (700), and ExtraBold (800) as needed with `font-display: swap`; form controls inherit the same family.

### Authentication API

Open the frontend at `http://localhost:5173`. The Vite development proxy forwards `/api` and `/sanctum` to `http://localhost:8000`.

| Page                                     | POST endpoint           | JSON fields                                          |
| ---------------------------------------- | ----------------------- | ---------------------------------------------------- |
| `/login`                                 | `/api/v1/auth/login`    | `email`, `password`                                  |
| `/register`                              | `/api/v1/auth/register` | `name`, `email`, `password`, `password_confirmation` |
| `/dashboard/profile` (dashboard sidebar) | `/api/v1/auth/logout`   | No body                                              |

Requests use Laravel session cookies, not bearer tokens. `src/api/http.ts` shares the transport for authentication and finance requests: every write first requests `/sanctum/csrf-cookie`, then submits JSON with credentials and the decoded `X-XSRF-TOKEN` header. The backend must include `localhost:5173` in `SANCTUM_STATEFUL_DOMAINS`; if you change the frontend host or port, update that setting to match.

On submit, login uses Nuxt UI's `UForm` with Zod to trim and validate the email and require a non-empty password without modifying it. On success it returns to the `redirect` query path or `/dashboard` (which redirects to `/dashboard/overview`). Registration requires matching passwords of at least 8 characters and redirects to `/login` with a success notice. Backend validation and authentication errors appear above the form.

On the first navigation after loading or refreshing any page (including `/`, `/login`, and `/register`), the route guard calls `GET /api/user` to restore the Pinia user from the backend session cookie. A valid session restores the member menu; a 401 leaves public pages accessible as a guest. Other verification failures leave public pages accessible and log an error to the console. Protected pages still deny access when verification fails. No user or login flag is persisted in local storage.

`/dashboard/profile` is a login-only page showing the current user's name and email. The dashboard parent route requires authentication, so all its children inherit that requirement. The route guard calls `GET /api/user` on each protected navigation, including reloads. A 401 redirects to `/login?redirect=...`; login returns to that original URL. Other verification failures deny entry and display an error on the login page.

The dashboard sidebar's logout button uses CSRF protection. A successful logout (including a 401 for an already-expired session) clears the Pinia user, redirects to login, and shows a success Toast. A failed logout shows an error Toast with the reason, keeps the current page and session, and allows another attempt.

Frontend guards control navigation, not API authorization. Keep sensitive backend endpoints protected with `auth:sanctum`; this page reads its user data from the existing protected `/api/user` endpoint rather than local storage.

The Vite proxy is development-only. Production must reverse-proxy `/api` and `/sanctum` to Laravel on the frontend's origin and configure Sanctum for that origin.

### Dashboard appearance

In the Dashboard sidebar (inside the navigation menu on mobile), open **個人設置 → 設置** and choose **System**, **Light**, or **Dark** under **主題**. **System** follows device appearance by default; **Light** and **Dark** override it. VueUse saves the choice in this browser. The dashboard and its menus use the selected appearance. Toasts follow the current route and remain visible during navigation; the landing, login, and registration pages and their notifications stay light.

### Accounts and transactions

The dashboard sidebar links to `/dashboard/accounts` and `/dashboard/transactions`. Both inherit the dashboard session guard.

New registrations automatically receive a `預設` account in TWD with a zero opening balance. The overview loads and shows active accounts on entry. `GET /api/user` returns `default_account_id`; the new-transaction form preselects that account only if it is active, and the user can choose another. Existing users keep their accounts and have no default assigned by the migration.

On the Accounts page, **預設帳戶** saves immediately when changed. Select **不設定** to clear it; only active owned accounts can be selected. **顯示小數位數** can be set when creating an account or changed from its row. The preference applies to balances and transaction amounts (using the source account for transfers). It never changes the decimal strings sent to the backend.

The Accounts page uses `USelect` for both settings and shows save results and load failures through Toast notifications.

Select an account card to open its details page at `/dashboard/accounts/:id`. The page shows its currency, opening balance, current balance, display precision, and status. Deletion requires confirmation and is blocked if the account still has transactions or transfers. Deleting the default account clears the default selection.

Account and transaction forms use Nuxt UI's `UForm`, `UFormField`, and form controls. `UInput`, `UTextarea`, and `USelect` share site-wide styles; text inputs and textareas default to size `lg`. Dashboard menus are portalled into `#dashboard` so they inherit its color scheme.

Nuxt UI buttons select their appearance with `color` and `variant`: neutral and primary solid buttons use the branded style, ghost buttons use the quiet style, and error soft and solid buttons use the destructive style. Use `color="error" variant="soft"` to open a delete confirmation and `color="error" variant="solid"` to confirm. Native buttons and button-styled links use `.ks-btn`; keep layout on the caller.

Use `.error-alert` for inline errors and `text-muted` for secondary text. Keep auth-only and finance-only semantic classes in their scoped stylesheets.

| Method | Endpoint                             | Frontend behavior                                                                         |
| ------ | ------------------------------------ | ----------------------------------------------------------------------------------------- |
| GET    | `/api/v1/accounts`                   | Show owned accounts, currencies, opening/current balances and archived status             |
| POST   | `/api/v1/accounts`                   | Create a named account with an uppercase three-letter currency and signed opening balance |
| GET    | `/api/v1/accounts/{account}`         | Open the selected account's details from its card                                         |
| PATCH  | `/api/v1/accounts/{account}`         | Save `display_decimal_places` (`0`–`2`) on an owned account                               |
| DELETE | `/api/v1/accounts/{account}`         | Permanently remove an account with no linked transactions after confirmation               |
| PATCH  | `/api/v1/user/default-account`       | Save an active account’s ID as `default_account_id`, or clear it with `null`              |
| GET    | `/api/v1/transactions?account_id=…`  | Show all transactions or filter by account, including incoming transfers                  |
| POST   | `/api/v1/transactions`               | Record income, expenses and transfers                                                     |
| GET    | `/api/v1/transactions/{transaction}` | Open the selected transaction's details from the list                                     |
| PATCH  | `/api/v1/transactions/{transaction}` | Save changed fields from the transaction editor                                           |
| DELETE | `/api/v1/transactions/{transaction}` | Permanently remove a transaction after confirmation                                       |

`src/api/finance.ts` models amounts as decimal strings. Enter a positive magnitude in the transaction form: income is sent positive; expenses and transfers are sent negative. The frontend does not send `type` or calculate balances. Income/expenses require a free-text category; transfers require different, active accounts using the same currency. Local transaction times are sent as UTC ISO timestamps and displayed in the browser's timezone.

The transaction list opens to the current month. Use the arrows above the list to move one month at a time. The month filter uses the browser's timezone and applies to the loaded results for the selected account.

Select a transaction in the list to open its details, edit it, or delete it after confirmation. Failed edits preserve the draft and show an inline error. Successful writes show a success Toast even if the following list refresh fails; refresh errors appear separately. The account details page links to the transaction page with an `account_id` filter.

`TransactionsView.vue` coordinates account filters and transaction creation. `TransactionList.vue` handles month navigation and transaction rows. `TransactionDetailsDialog.vue` puts transaction actions in the modal footer; its save button submits the same `TransactionForm.vue` used for creation.

`src/stores/accounts.ts` and `src/stores/transactions.ts` share backend lists, loading errors and write flags through Pinia. Each finance page reloads on entry; only the latest list request may update state. Creating, editing, or deleting a transaction refreshes both the current transaction filter and account balances. Form drafts and inline validation errors remain page-local and are discarded on leaving the page.

Confirmed user-id changes (including logout or a 401 session check) reset both finance stores and invalidate pending results. Refreshing the same user retains finance data; failed session checks and failed logout do not clear it. No finance state is persisted to browser storage.

Run `php artisan migrate --no-interaction` in `kisiau-backend` to add account display precision or upgrade an existing database with the obsolete required `transactions.type` column. Do not use `migrate:fresh` on data you need to keep.

### Type-Check, Compile and Minify for Production

```sh
pnpm build
```

### Lint with [ESLint](https://eslint.org/)

```sh
pnpm lint
```
