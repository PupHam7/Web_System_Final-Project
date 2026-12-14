# Bus Link Backend (Express + Supabase)

This starter backend uses the existing Bus Link Supabase schema. Passenger CRUD is implemented as the first complete CRUD example. Read-only endpoints are included for buses, routes, conductors, payment methods, and transactions.

## 1. Requirements
- Node.js 20 or newer
- Your existing Supabase project with the Bus Link tables already imported

## 2. Install
Open this folder in VS Code, then run:

```bash
npm install
```

Copy `.env.example` to `.env`, then fill in:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Find the project URL and publishable/anon key in the Supabase project's API settings (or the Connect dialog). Do not use or expose the `service_role` secret. Do not upload `.env` to GitHub.

## 3. Start the API

```bash
npm run dev
```

Open `http://localhost:5000/api/health`. Expected response:

```json
{"status":"ok","service":"Bus Link API"}
```

## 4. API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/passengers?limit=50&offset=0` | List passengers |
| GET | `/api/passengers/:id` | Get one passenger |
| POST | `/api/passengers` | Create passenger |
| PATCH | `/api/passengers/:id` | Update passenger |
| DELETE | `/api/passengers/:id` | Permanently delete passenger |
| GET | `/api/buses` | List buses |
| GET | `/api/routes` | List routes |
| GET | `/api/conductors` | List conductors |
| GET | `/api/payment-methods` | List payment methods |
| GET | `/api/transactions?limit=50` | List latest transactions |

### Example passenger JSON for POST

```json
{
  "full_name": "Test Passenger",
  "contact_no": "09171234567",
  "qr_code": "TEST-QR-001",
  "passenger_type": "REGULAR",
  "card_number": "TEST-CARD-001",
  "balance": 0,
  "status": "ACTIVE"
}
```

Use unique QR and card numbers. The database generates `passenger_id` and `created_at`.

## 5. Important database access note

The Supabase anon/publishable key is intended for client-facing use and is subject to Row Level Security (RLS). If RLS is enabled and no policies allow these operations, requests will be denied. For a real deployment, configure appropriate RLS policies and authentication. Never put a service-role key in a browser app or commit it to GitHub.

The DELETE endpoint permanently deletes a passenger. Test with a newly created test record only. Existing transaction or top-up foreign keys may prevent deletion, which is expected to protect historical records.

## 6. Frontend URL

Your React + Vite frontend can call the API at `http://localhost:5000/api`. Keep the backend running while testing the frontend.
