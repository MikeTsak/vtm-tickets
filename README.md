<div align="center">

# Athens Through Time: Tickets

**Online ticket sales for the Athens Through Time *Vampire: The Masquerade* LARP.**

Buy with a portal account or as a guest, pay by card through Viva, and get the tickets by email with a QR code and an "add to Google Calendar" link.

[![Vue](https://img.shields.io/badge/Vue-3-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white)](https://vuejs.org)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![i18n](https://img.shields.io/badge/i18n-EL_%7C_EN-0D5EAF?style=flat-square)](#internationalisation)

[tickets.attlarp.gr](https://tickets.attlarp.gr) · [Website](https://attlarp.gr) · [Player portal](https://portal.attlarp.gr)

</div>

---

## How it fits together

This folder is **only the storefront**: a static Vue single-page app. It has no server and no database of its own. Everything runs on the shared backend and database in [`../back`](../back):

| Piece | Where |
| --- | --- |
| Storefront (this repo) | `tickets/`, served at `tickets.attlarp.gr` |
| API routes | `back/routes/tickets.js` under `/api/tickets/*` and `/api/admin/tickets/*` |
| Order rules (pricing, capacity holds, paid transition) | `back/services/tickets.js` |
| Viva Smart Checkout client | `back/services/viva.js` |
| Confirmation email (SMTP) | `back/services/ticketMail.js` |
| Tables | `back/migrations/list/0102_tickets.js` |
| Tests | `back/tests/tickets.test.js` |

Login is the portal's own. The API sets its session cookie on `api.attlarp.gr` with `SameSite=Lax`, and `tickets.attlarp.gr` is same-site with it, so someone already logged in to the portal is logged in here too. Guests only give a name and an email.

Ticketed dates live on the admin **Calendar**: an event is created there as usual, and Admin > Tickets only adds the selling side (venue, sales window, ticket types) to it.

## Buying flow

1. The buyer picks tickets and fills in name and email (`/event/:id`).
2. `POST /api/tickets/orders` prices the basket **on the server**, holds the seats for 15 minutes and returns the Viva checkout URL.
3. Viva takes the card payment and sends the buyer back to `/return`.
4. The server asks Viva whether that transaction really paid that order (amount and order code must match). Viva's webhook does the same independently. **The redirect alone never marks anything paid.**
5. The first confirmation marks the order paid, creates one QR code per seat and sends the email. Repeats (webhook retries, page reloads) change nothing and send nothing.

Seats are counted as paid orders plus unexpired pending ones, so there is nothing to clean up: an abandoned order stops counting after 15 minutes.

The email is an **order confirmation, not a fiscal receipt**. The legal receipt comes from the cash register; the admin pastes its number into the order and it is shown to the buyer.

## Admin

Log in with an admin portal account and open **Admin**:

- **Events**: pick a Calendar event to put on sale, set venue, sales window and per-order limit, add ticket types (price, seats), publish. Per event: sold / checked-in / revenue, the order list, receipt number per order, resend email, mark refunded (the money is refunded in the Viva dashboard), CSV export.
- **Door**: type or scan (camera, where the browser supports `BarcodeDetector`) a ticket code. Each ticket is accepted once.

## Setup

### 1. Backend environment (`back/.env`)

```
# Viva Smart Checkout. Demo unless VIVA_ENV=live.
VIVA_ENV=demo
VIVA_CLIENT_ID=
VIVA_CLIENT_SECRET=
VIVA_SOURCE_CODE=
VIVA_MERCHANT_ID=
VIVA_API_KEY=

# SMTP for the confirmation email (a mailbox on the domain, for example tickets@attlarp.gr)
SMTP_HOST=
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
MAIL_FROM="Athens Through Time <tickets@attlarp.gr>"

# Where order links in the emails point
TICKETS_BASE_URL=https://tickets.attlarp.gr
```

### 2. Viva dashboard

- **Payment source** (Sales > Online Payments > Websites/Apps): success and failure URL are both `https://tickets.attlarp.gr/return`.
- **Webhook** (Settings > API Access > Webhooks): URL `https://api.attlarp.gr/api/tickets/viva/webhook`, event **Transaction Payment Created**. Viva verifies the URL with a GET; the API answers it.
- Develop against the **demo** environment first (`demo.vivapayments.com`) and switch `VIVA_ENV=live` with the live credentials only after a full test purchase.

### 3. Database

Deploying the backend applies migration `0102_tickets` on boot. To prepare the database by hand: `npm run migrations` in `back/`.

### 4. This site

```bash
npm install            # from the repo root (npm workspaces)
npm run dev            # http://localhost:3003, proxies /api to the backend on :3001
npm run build
```

Deploy (non-destructive FTPS upload of `dist/`, like the main site):

```bash
cp deploy.config.example.json deploy.config.json   # then fill in the password; the file is gitignored
npm run deploy          # build + upload
npm run deploy:dry      # show what would upload
npm run deploy:rollback # restore the previous index.html
```

The web root needs the SPA fallback in `public/.htaccess` (shipped with the build).

## Internationalisation

Greek (default) and English, in `src/locales/`. The language choice is stored under the same key as the main site (`attlarp_lang`) so it carries over. The email follows the language the buyer used at checkout.

## License

[GPL-3.0](LICENSE).
