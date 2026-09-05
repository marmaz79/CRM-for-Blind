# Nexus CRM — PRD

**Problem**: "Crea un crm per la gestione dei clienti e dei lead con sezioni per creare tunnel drag and drop"

## Architecture
- FastAPI + MongoDB (motor) + JWT httpOnly cookies (bcrypt)
- React 19 + React Router + Tailwind + shadcn/ui + Recharts + Sonner
- Native HTML5 drag-and-drop with keyboard alternatives (accessibility)
- Dark mode + WCAG AAA + High-contrast toggle + skip link + aria-live regions

## User personas
- **Admin owner (mazonimariano79@gmail.com)**: gestisce CRM, lead, clienti, funnel, prenotazioni
- **Public visitor**: prenota una consulenza tramite modulo pubblico (`/prenota`)

## Core requirements
- Auth (JWT + Google button placeholder), role-scoped data (owner_id)
- Clienti CRUD + ricerca + note/attività per cliente
- Lead Pipeline Kanban con drag-and-drop tra 5 fasi + alternative tastiera
- Funnel Builder drag-and-drop con step personalizzati (tipo, titolo, descrizione)
- Dashboard KPI (lead, clienti, conversione, valore pipeline, fatturato mensile)
- Prenotazioni consulenza: form pubblico + gestione admin (conferma/rifiuta/completa)

## Implemented (v1.0 — Feb 2026)
- Backend: /api/auth (register/login/logout/me), /api/customers, /api/leads (+ /stage), /api/funnels, /api/notes, /api/bookings, /api/stats/dashboard
- Frontend routes: /login, /register, /prenota (pubblico), /dashboard, /clienti, /lead, /funnel, /prenotazioni
- Admin seed auto on startup
- Design: Outfit + IBM Plex Sans + Fira Code, palette slate/amber/sky, high-contrast mode toggle

## Backlog (P1/P2)
- Google OAuth reale (Emergent-managed)
- Email di notifica conferma prenotazione (Resend)
- Export CSV clienti/lead
- Filtri avanzati e tag colorati per clienti
- Attività ricorrenti / promemoria calendario
