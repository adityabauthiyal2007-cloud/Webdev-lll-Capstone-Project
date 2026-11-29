# SocietyHub

Apartment society management capstone built with React, Vite, Express, and MongoDB.

## Project layout

- `frontend/` — React/Vite user interface
- `backend/` — Express API, MongoDB models, and Postman collection

## Run locally

Install dependencies once in each application folder:

```powershell
cd backend
npm install
cd ..\frontend
npm install
```

Set up `backend/.env` using `backend/.env.example`, then start the API and frontend in separate terminals:

```powershell
cd backend
npm run dev
```

```powershell
cd frontend
npm run dev
```

Vite serves the frontend at `http://localhost:5173` and proxies `/api` requests to the backend at `http://localhost:8080`.

Never commit `.env` files or publish database credentials and JWT secrets. Only the example environment file belongs in Git.
