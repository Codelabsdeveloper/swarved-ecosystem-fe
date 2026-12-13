# Swarved Setu

Centralized institutional management console for Swarved Mandir Dham. This repository is the React application. Institutional records, permissions, and accounting are designed to live on ERPNext. Until that site is connected, the console runs against a local workspace that enforces the same roles, geography, and approval rules in the browser.

## Pinned versions

Verified for a new deployment in December 2026. Do not mix ERPNext 15 and 16.

| Layer | Version |
| --- | --- |
| ERPNext | 16 (supported through the end of 2029) |
| Frappe Framework | 16 |
| Frappe HR | 16 |
| Python | 3.14 |
| Node.js | 24 |
| MariaDB | 11.8 |
| Redis or Valkey | 6 or newer |
| Yarn | 1.22 or newer |
| pip | 25.3 or newer |
| Host OS for the bench | Ubuntu 24.04+ or Debian 13+ |

Frontend packages are pinned by `package-lock.json`:

| Package | Version |
| --- | --- |
| React | 19.3 |
| Vite | 8.4 |
| TypeScript | 7.0 |
| Material UI | 6.5 |
| React Router | 7.18 |
| TanStack Query | 5.108 |
| React Hook Form | 7.93 |
| Zod | 4.6 |

## Run locally

```bash
npm ci
npm run dev
```

Open http://localhost:5173. The default data source is `local` (see `.env.example`).

In development, the sign-in page lists workspace accounts. Every seeded account uses the password `Setu@2026`. That password is compiled into the local workspace so the console can be used before ERPNext is available. Do not publish a `local` build as the institution’s system of record. Donations, expenses, employees, stock, and purchases in local mode are operational records with the same fields ERPNext expects. They are not a second general ledger.

Primary accounts:

A separate sign-in is `test@test.com` with password `1234`. That account is a Director.

| Email | Role |
| --- | --- |
| test@test.com | Director (`1234`) |
| anand.mishra@swarved.org | Super Administrator |
| meera.tiwari@swarved.org | Trust Member |
| rajesh.pandey@swarved.org | Director |
| kavita.singh@swarved.org | Central Administrator |
| suresh.gupta@swarved.org | Finance Administrator |
| pooja.yadav@swarved.org | HR Administrator |
| amit.dubey@swarved.org | Department Head, Events & Programmes |
| ramesh.chauhan@swarved.org | State Coordinator, Uttar Pradesh |
| sunita.devi@swarved.org | Regional Coordinator, Purvanchal |
| vijay.kumar@swarved.org | District Coordinator, Ballia |
| neha.srivastava@swarved.org | Local Centre Coordinator, Swarved Dham |
| arun.patel@swarved.org | Employee |
| kiran.joshi@swarved.org | Volunteer |
| lakshmi.sharma@swarved.org | Follower, SWV-2025-00001 |

Other centre coordinators sign in as `{centre-code}@swarved.org` with the same password.

`npm run typecheck` and `npm run build` are the checks used in CI.

## Connect ERPNext

Set these at build time. Vite inlines them, so a running container does not read a later `.env`.

```
VITE_DATA_SOURCE=frappe
VITE_FRAPPE_URL=https://erp.example.org
```

Leave the API key and secret empty to use the Frappe session cookie. Sign-in calls `/api/method/login`, then `swarved_setu.api.dispatch` with method `restore`.

Every other call is `POST /api/method/swarved_setu.api.dispatch` with `{ method, args }`. The browser does not send the signed-in role. The Frappe method must read `frappe.session.user`, ignore any client-supplied role, and apply the same permission and geography rules as the local workspace. Methods that run before a session exists are `selfRegister`, `publicGeography`, `listWorkspaceAccounts`, and `restore`.

Use ERPNext Accounts for donations, expenses, and ledgers; Frappe HR for employees, attendance, leave, and holidays; Stock and Buying for inventory, suppliers, purchase orders, and goods receipt. The custom `swarved_setu` app should hold only institution-specific doctypes: followers, families, centres, geography, events, volunteers, rooms, meals, maintenance, approvals, and audit.

## Access

Fourteen roles are defined in `src/domain/permissions.ts`. Super Administrator always has every permission. Everyone else is limited by the grants stored for their role and by their state, region, district, centre, and department. Route guards in the console are a convenience. The local workspace rejects out-of-scope reads and writes, and the Frappe method must do the same.

Approval types: follower verification, follower transfer, profile update, centre creation, coordinator transfer, expense, purchase, and leave. A person cannot approve their own request. Only an approved expense is included in totals. Stock from a purchase increases when the goods are received after approval.

## Container

```bash
docker compose up --build
```

The image serves the built console on port 8080. Pass `VITE_DATA_SOURCE` and `VITE_FRAPPE_URL` in the environment used by Compose so they are available as build arguments.

GitHub Actions runs `npm ci`, `npm run typecheck`, and `npm run build` on Node.js 24.
