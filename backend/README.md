# SocietyHub backend

Express and MongoDB REST API for the apartment society manager capstone.

## Setup

1. In a terminal, change to the `backend` directory and install the declared modules:

   ```powershell
   cd backend
   npm install
   ```

2. Copy `.env.example` to `.env`. Add your MongoDB Atlas connection string, then replace both JWT secrets with different random strings of at least 32 characters. Keep `.env` private and out of Git.
3. Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` to values for your first admin. The seed requires an admin password with at least 12 characters.
4. Create the admin and start the API:

   ```powershell
   npm run seed:admin
   npm run dev
   ```

The API listens on `http://localhost:8080` by default. Its health check is `GET /api/health`. The app uses Google DNS for MongoDB SRV resolution by default to work around the DNS issue seen on this machine; set `MONGODB_DNS_SERVER` in `.env` to another resolver if needed.

## Roles

- **Resident:** can register, read notices, create and track their own complaints, view their own dues and visitor passes, and request visitor passes.
- **Guard:** can view and update complaints, inspect visitor passes, verify pass codes, and update visitor entry status.
- **Admin:** can create staff accounts, publish notices, create and update maintenance dues, manage complaints and visitor passes, and view the dashboard report.

Public registration always creates a resident. Create the first admin with the seed command. An admin can create guard/admin staff accounts through `POST /api/users/staff`.

## API map

| Route | Access | Purpose |
|---|---|---|
| `POST /api/auth/register` | Public | Resident registration |
| `POST /api/auth/login` | Public | Access JWT plus HttpOnly refresh cookie |
| `POST /api/auth/refresh` | Refresh cookie | Rotate refresh JWT and issue a new access JWT |
| `POST /api/auth/logout` | Refresh cookie | Revoke current refresh session |
| `GET /api/auth/me` | Signed in | Current user profile |
| `/api/notices` | Signed in; writes admin | Read and manage notices |
| `/api/complaints` | Signed in; writes resident/staff | Submit and track complaints |
| `/api/dues` | Resident/admin | View dues; admin creates and updates them |
| `/api/visitor-passes` | Signed in; actions by role | Request and manage passes; guard/admin verify codes |
| `GET /api/users/residents` | Admin | Resident list for assigning dues |
| `POST /api/users/staff` | Admin | Create a guard or another admin |
| `GET /api/reports/admin-summary` | Admin | Aggregated complaints, dues, roles and visitor counts |

Send access tokens as `Authorization: Bearer <accessToken>`. The refresh JWT is HttpOnly, stored as a hash in the user's embedded refresh-session list, rotated on refresh, and revoked on logout. The API includes request validation, a small in-memory auth rate limiter, role checks, MongoDB indexes, and centralized errors.

Import `postman/SocietyHub.postman_collection.json` to try the endpoints. Use a separate Postman environment for your local base URL and test accounts.
