# LessHR frontend

Next.js App Router frontend for the LessHR attendance and employee management system.

## Requirements

- Node.js 22.22.3+ or 24.15.0+
- The LessHR NestJS backend running on port 3000

## Setup and run

From this directory:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3001`. The backend API defaults to `http://localhost:3000`.

Set `NEXT_PUBLIC_API_URL` in `.env.local` if the backend is hosted elsewhere.
The backend's `FRONTEND_ORIGIN` must include the frontend's exact browser origin.

## Validation

```powershell
npm run lint
npm run build
```

Never commit `.env.local`. Use test accounts only when sharing access.
