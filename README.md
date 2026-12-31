# LessHR backend

NestJS REST API for the LessTaxi Mini HR & Attendance Management System.

## Requirements

- Node.js 22.22.3+ or 24.15.0+
- MongoDB (local or MongoDB Atlas)

## Setup

```powershell
npm install
Copy-Item .env.example .env
```

Set these values in the local `.env` file:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port; defaults to `3000` |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Random secret of at least 32 bytes |
| `FRONTEND_ORIGIN` | Exact browser origin allowed by CORS |
| `DNS_SERVERS` | Optional comma-separated DNS resolver override |

Generate a JWT secret locally:

```powershell
node -p "require('node:crypto').randomBytes(48).toString('base64url')"
```

Paste the generated value into `.env` as `JWT_SECRET`. Never commit `.env` or
share its contents. `.env.example` contains placeholders only.

## Create the initial administrator

Only the seed command can create the first administrator. Add temporary
`ADMIN_EMAIL` and `ADMIN_PASSWORD` values to local `.env` (`ADMIN_PASSWORD`
must be at least 16 characters), then run:

```powershell
npm run seed:admin
```

The command is idempotent and never prints the password. Remove
`ADMIN_PASSWORD` from `.env` after the administrator has been created.
Administrators create employee accounts through the API; each response
includes a one-time temporary password that the employee must change.

## Run and validate

```powershell
npm run start:dev
npm run build
npm run lint
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

The API stores timestamps in UTC. The access token is a short-lived 15-minute
bearer JWT. Since no refresh token is issued, clients log out by discarding
the access token.

## Authentication API

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Public, rate-limited | Authenticate by email and password |
| `GET` | `/auth/me` | Authenticated | Return the current user's safe profile |
| `POST` | `/auth/change-password` | Authenticated | Change a temporary or current password |

Send the access token as `Authorization: Bearer <token>`. A login response
contains `mustChangePassword`; employees with a temporary password can only
change it or read their own profile until they do.

## Employee administration API

All employee-management routes require an active administrator account:

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/employees` | Create an employee and return a one-time temporary password |
| `GET` | `/employees?search=name` | List employees or search by name, email, or employee ID |
| `GET` | `/employees/:id` | View an employee profile |
| `PATCH` | `/employees/:id` | Edit employee details |
| `PATCH` | `/employees/:id/deactivate` | Deactivate an employee and reject their future tokens |

Request bodies are validated on the server. Unknown fields are rejected, and
password hashes are never returned.
