# Carbon Footprint Calculator - Conference CFP

## Overview
A full-stack web application for calculating Carbon Footprint (CFP) from academic conferences held at hotels. Tracks emissions from participant travel, accommodation, food, and operational activities like energy usage, materials, and waste.

## Architecture
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui + Recharts
- **Backend**: PHP 8.3 (API server on port 8080, proxied via Express on port 5000)
- **Database**: PostgreSQL (Neon) via PDO
- **Auth**: Local username/password authentication (PHP password_hash/password_verify + PHP sessions stored in PostgreSQL)
- **Frontend Language**: TypeScript
- **Backend Language**: PHP

## Authentication & Roles
- Local username/password login (no OIDC/Replit Auth)
- Single admin account pre-seeded: username "Admin", password "Stab1234"
- Dashboard and participant registration are publicly accessible (no login required)
- Admin login at `/login` for full management access
- Auth handled in PHP: `api/index.php` (login, logout, session check)
- Session storage: PostgreSQL `sessions` table via custom PgSessionHandler
- Frontend auth hook: `client/src/hooks/use-auth.ts`

## Project Structure
- `api/` - PHP API backend
  - `index.php` - Main router handling all API endpoints
  - `config.php` - Database connection (PDO PostgreSQL)
  - `session.php` - Custom session handler storing sessions in PostgreSQL
  - `helpers.php` - Utility functions (JSON response, auth middleware, user formatting)
  - `seed.php` - Database seeding (admin user, sample conference, participants, carbon entries)
- `client/src/pages/` - Page components (Dashboard, Participants, Emissions, Settings, Login, Register, AdminUsers)
- `client/src/components/` - Reusable components (AppSidebar, ThemeProvider, ThemeToggle)
- `server/index.ts` - Express proxy server (proxies /api to PHP, serves Vite in dev)
- `shared/schema.ts` - Database schemas, types, emission factors, Thai labels (used by frontend)
- `shared/models/auth.ts` - User/Session auth models (used by frontend types)

## Key Features
- Public dashboard with pie/bar charts showing CO₂ breakdown by category and travel mode
- Public participant self-registration with real-time CO₂ preview (no login needed)
- Admin: Participant management with travel/hotel/meal data
- Admin: Operational emissions tracking (energy, materials, waste)
- Admin: Conference settings configuration
- Admin: User role management (promote/demote)
- Dark/light theme toggle
- Thai language UI throughout

## App Flow
- Public visitors see dashboard + can register as participants
- Admin logs in at `/login` to access full management sidebar
- No user registration (admin is pre-seeded)

## Data Models
- `users` - Auth user data (id, username, password, firstName, lastName, email, role, timestamps)
- `sessions` - Session storage for PHP sessions (sid, sess as JSONB, expire)
- `conferences` - Conference info (name, hotel, dates, location)
- `participants` - Individual attendee data (travel mode, distance, hotel nights, meals)
- `carbonEntries` - Operational emission entries (category, quantity, unit, emission factor)

## Emission Factors (kg CO₂e per unit)
- Airplane: 0.255/km, Car: 0.171/km, Train: 0.041/km, Bus: 0.089/km
- Hotel night: 21.0, Meal: 2.5
- Electricity: 0.527/kWh, AC: 0.9/hour
- Paper: 1.84/kg, Printing: 0.005/page, Banner: 3.5/sqm

## API Endpoints (served by PHP)
- `GET /api/auth/user` - Current authenticated user (requires session)
- `POST /api/auth/login` - Login with username/password
- `POST /api/auth/logout` - Logout
- `GET /api/conference` - Conference settings (public)
- `PUT /api/conference` - Update conference (admin only)
- `GET /api/participants` - Participant list (public)
- `POST /api/participants` - Register as participant (public)
- `DELETE /api/participants/:id` - Delete participant (admin only)
- `GET /api/carbon-entries` - Carbon entries (public)
- `POST /api/carbon-entries` - Create carbon entry (admin only)
- `DELETE /api/carbon-entries/:id` - Delete carbon entry (admin only)
- `GET /api/summary` - Aggregated carbon summary (public)
- `GET /api/users` - List all users (admin only)
- `PATCH /api/users/:id/role` - Update user role (admin only)

## Running
- `npm run dev` starts Express (port 5000) which spawns PHP (port 8080) and Vite dev server
- Express proxies `/api/*` requests to PHP backend
- Vite handles frontend hot module replacement in development
- `npm run db:push` pushes schema to database
