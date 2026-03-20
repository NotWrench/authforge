# AuthForge Monorepo

AuthForge is a monorepo with two apps:

- `apps/backend`: Flask + SQLite API-only auth backend (session auth)
- `apps/frontend`: Next.js + shadcn UI frontend

## Structure

```text
authforge/
├── apps/
│   ├── backend/
│   │   ├── app/
│   │   ├── migrations/
│   │   ├── .env
│   │   ├── .env.example
│   │   ├── requirements.txt
│   │   ├── run.py
│   │   └── wsgi.py
│   └── frontend/
│       ├── app/
│       ├── components/
│       ├── lib/
│       ├── package.json
│       └── tsconfig.json
├── .github/
├── .gitignore
├── package.json
└── README.md
```

## Frontend Setup

1. Install frontend dependencies:

```bash
cd apps/frontend
bun install
```

1. Run frontend dev server:

```bash
bun run dev
```

The frontend expects backend at `http://localhost:5000` by default.

## Backend Setup

1. Create and activate a Python environment in `apps/backend`.
1. Install backend dependencies:

```bash
cd apps/backend
pip install -r requirements.txt
```

1. Configure environment variables:

```bash
copy .env.example .env
```

1. Apply migrations:

```bash
python -m flask --app run.py db upgrade
```

1. Run backend:

```bash
python run.py
```

## API Endpoints

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `POST /api/v1/auth/change-password`
- `GET /api/v1/dashboard`
- `GET /api/v1/health`

## Root Scripts

From repo root:

- `bun run dev:frontend`
- `bun run dev:backend`
- `bun run migrate:backend`
