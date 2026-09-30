# Nexus CRM — PRD

**Problem**: "Crea un crm per la gestione dei clienti e dei lead con sezioni per creare tunnel drag and drop"

## Architecture
- FastAPI + MongoDB (motor) + JWT httpOnly cookies (bcrypt) + Emergent Google Auth
- React 19 + React Router + Tailwind + shadcn/ui + Recharts + Sonner
- Native HTML5 drag-and-drop with keyboard alternatives (accessibility)
- Dark mode, testi/icone bianchi (bordi con colori propri), WCAG AAA, high-contrast toggle, skip link, aria-live
- Stripe (Flow A — sandbox reclamabile, tax mode "full"/Managed Payments con fallback Stripe Tax)

## User personas
- **Admin owner (mazonimariano79@gmail.com)**: gestisce CRM, lead, clienti, funnel, prenotazioni, pagamenti
- **Public visitor**: prenota consulenza (`/prenota`), si abbona a un piano dalla landing via Stripe

## Core requirements
- Auth JWT + Google, dati scoped per owner_id
- Clienti CRUD + note; Lead Kanban 5 fasi; Funnel Builder ClickFunnels-style + Page Builder drag&drop a sezioni
- Dashboard KPI + grafici + anelli di avanzamento
- Prenotazioni pubblico/admin; Pagamenti CRUD + Stripe Checkout
- Landing page pubblica con hero animata e transizioni allo scroll

## Implemented
- v1.0 (Feb 2026): CRUD, Kanban, Funnel, Dashboard, Bookings, Auth, Payments, Landing, Page Builder, tema bianco
- v1.1 (Giu 2026):
  - Rimosso override bordi bianchi (index.css) — restano bianchi testi e icone
  - Stripe: `POST /api/payments/checkout` (piani pro_monthly €39, agenzia_monthly €99 EUR), `POST /api/payments/{id}/checkout` (pagamento CRM ad-hoc), `GET /api/payments/status/{session_id}`, `POST /api/stripe/webhook`; collezione `payment_transactions`; pagamento CRM → status paid automatico
  - Frontend: bottoni "Paga con Stripe"/"Link" in Pagamenti, CTA piani in landing, pagine `/payment/success` (polling) e `/payment/cancel`
  - Dashboard: sezione "Avanzamento" con 4 ProgressRing SVG (conversione, lead qualificati, pipeline chiusa, pagamenti riscossi)
  - Landing: hero con aurora/griglia, reveal parola per parola, mockup 3D con count-up e badge flottanti, strip statistiche, reveal allo scroll (IntersectionObserver, prefers-reduced-motion)
  - `setup_stripe.py` catalogo idempotente
- v1.2 (Giu 2026):
  - Prenotazione consulenza → Stripe Checkout €99 (`CONSULTATION_PRICE_EUR`) + mail "richiesta ricevuta" (link primo-party `/prenota/paga/{id}`) e mail "consulenza confermata" dopo pagamento (Emergent email proxy, `emailer.py`); pagamento CRM creato per l'admin e chiuso automaticamente; badge pagamento in Prenotazioni
  - Sezione **Reel & Social** (`/reel`, g+r): upload video a chunk (4MB) → Emergent object storage (`storage.py`), URL pubblico `/api/media/{id}.{ext}` con Range; editor didascalia/profili/programmazione; pubblicazione/programmazione via Ayrshare (`social.py`, `AYRSHARE_API_KEY` — vuota finché l'utente non la fornisce → 503 gestito); calendario mensile, filtri stato (bozza/in_coda/in_elaborazione/pubblicato/fallito)
  - Cron `.emergent/crons.yml` `reels-sync` ogni 15 min → `POST /api/cron/reels-sync` (Bearer `WEBHOOK_CRON_SECRET`) aggiorna stati da Ayrshare

## Backlog
- P0: Utente deve fornire `AYRSHARE_API_KEY` per attivare la pubblicazione reale sui social
- P1: Upload immagini nel Page Builder (object storage già integrato); pagine pubbliche `/p/{slug}` dei funnel; split di server.py in router
- P2: A/B test funnel; libreria template pagine; fatture PDF; portale abbonamenti Stripe; analytics reel (views/like da Ayrshare)
- P3: Export CSV; report email settimanali
