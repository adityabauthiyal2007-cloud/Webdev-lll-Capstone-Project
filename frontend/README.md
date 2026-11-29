# SocietyHub frontend

Blue, responsive React interface for the SocietyHub API. HTML, JavaScript, and CSS are kept in separate files under `index.html` and `src/`.

## Run it

Keep the backend running from the `backend` folder on port 8080. In a second terminal:

```powershell
cd "C:\Users\Dell\OneDrive\Desktop\Web dev III Capstone\frontend"
npm install
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api` requests to the backend at `http://localhost:8080`.

## Try each role

- **Admin:** Sign in with the account created by `npm run seed:admin`. Post notices, manage complaints and dues, create guard/admin accounts, and review the report.
- **Resident:** Use **Create an account**. New registrations are residents. Residents can read notices, track their complaints and dues, and request visitor passes.
- **Guard:** Sign in with a guard account created by an admin. Guards can update complaints, verify visitor codes, and manage gate status.

The access token is kept per browser tab. Open a separate tab and sign in as another account to test different roles side by side. The refresh token stays in an HttpOnly cookie.
