# CS 329 Deliverable 12 — JWT Pizza Penetration Test Report

**Peer 1:** Hayden Perkes — https://pizza.ofthegoverned.com (backend https://pizza-service.ofthegoverned.com)

**Peer 2:** Kyle Agren — https://pizza.kyleagren.com (backend https://pizza-service.kyleagren.com)

## Self attacks

### Peer 1 (Hayden Perkes) — self attacks

### Attack Record 1: Default Admin Credentials

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza-service.ofthegoverned.com/api/auth
- **Classification:** A07:2021 — Identification and Authentication Failures
- **Description:** Succeeded. The seeded default admin account (`a@jwt.com` / `admin`, documented in the base jwt-pizza repo) was still active. Logging in returned `200 OK` and a JWT with the `admin` role.
- **Corrections:** Rotate the default admin password (or remove the seed account) and never ship default credentials. Fixed — as of Dec 8, the default login returns 401.

---

### Attack Record 2: No Login Rate Limiting / Brute Force

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza-service.ofthegoverned.com/api/auth
- **Classification:** A07:2021 — Identification and Authentication Failures
- **Description:** Succeeded. Burp Suite Intruder ran a password wordlist against `PUT /api/auth`. Every guess got an immediate response with no lockout or throttling, and the correct password returned `200 OK`.
- **Corrections:** Add per-IP and per-account rate limiting with backoff, and consider CAPTCHA after repeated failures. Still open — as of Dec 8, 12 wrong logins all returned 401 with no `429` or lockout.

---

### Attack Record 3: Price Tampering (Client-Supplied Price Trusted)

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza-service.ofthegoverned.com/api/order
- **Classification:** A04:2021 — Insecure Design
- **Description:** Succeeded. As a new diner, ordered an item priced `0.0042` with a client-supplied price of `0.0001`. The order was accepted and stored at `0.0001`, and a fulfillment JWT was issued.
- **Corrections:** Look up each item's price by `menuId` on the server and ignore client-supplied prices. Fixed — Kyle's price-tampering attempt on Dec 8 failed (see Peer 2 attacks on Peer 1, Record 4).

---

### Attack Record 4: Verbose Error / Stack-Trace Disclosure

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza-service.ofthegoverned.com/api/franchise
- **Classification:** A05:2021 — Security Misconfiguration
- **Description:** Succeeded. As a diner, `POST /api/franchise` returned 403 with a full stack trace, leaking internal paths like `/usr/src/app/routes/franchiseRouter.js:88`. No customer data was exposed.
- **Corrections:** Return generic error messages in production and log stack traces server-side only. Fixed — as of Dec 8, a malformed-JSON request returns only `{"message":"invalid json"}`.

---

### Attack Record 5: Missing Security Headers

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza.ofthegoverned.com
- **Classification:** A05:2021 — Security Misconfiguration
- **Description:** Succeeded. `curl -I` showed no HSTS, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, or `Referrer-Policy`, leaving the site open to clickjacking and MIME sniffing.
- **Corrections:** Fixed — as of Dec 8, the backend sends HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy`, and the frontend has a CSP with `frame-ancestors 'none'`.

---

### Peer 2 (Kyle Agren) — self attacks

### Attack Record 1: Login with curl without password

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Identification & Authentication Failures
- **Description:** Logged in as admin with curl using only an email, no password.
- **Images:** ![Admin Curl](image-0.png)
- **Corrections:** `getUser` skipped the password check when no password was sent. Login (`PUT /api/auth`) now requires both email and password and returns 400 if either is missing.

---

### Attack Record 2: Attempt to inject SQL

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Injection
- **Description:** An injected name closed the string and commented out the `WHERE id=` clause in `updateUser`, overwriting every user in the DB.
- **Images:** ![Evilly Hacked](image-1.png)
- **Corrections:** `updateUser` now uses parameterized queries. Also fixed a second injection point in `GET /api/franchise`, where `page` and `limit` went straight into `LIMIT`/`OFFSET`; they are now coerced to integers and `limit` is capped at 100. Restored the admin account and deleted the modified users.

---

### Attack Record 3: Try to delete franchise while not authenticated

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Broken Access Control
- **Description:** Deleted a franchise without authenticating.
- **Images:** ![Goodbye Franchise](image-2.png)
- **Corrections:** `DELETE /api/franchise/:franchiseId` now requires a valid token and the Admin role, returning 403 otherwise. Recreated the deleted franchise and store.

---

### Attack Record 4: Try to change the price of a pizza in the console

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Insecure Design
- **Description:** Ordered a pizza for $0 by setting the price in the console. Also found that orders could be placed through the console with no franchises.
- **Images:** ![Free pizza](image-3.png)
- **Corrections:** Order items are now priced from the menu table; request prices and descriptions are ignored, and an unknown `menuId` returns 400.

---

### Attack Record 5: Try to get API info we shouldn't be able to access

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Security Misconfiguration
- **Description:** `/api/docs` exposed config details, including the database host.
- **Images:** ![Free API info](image-4.png)
- **Corrections:** Removed the database host from `/api/docs` and masked the database password in the "Error initializing database" log message.

---

## Peer attacks

### Peer 1 (Hayden Perkes) attacks on Peer 2 (Kyle Agren)

### Attack Record 1: Privilege Escalation via Role Injection (Mass Assignment)

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com
- **Classification:** A04:2021 — Insecure Design / A01:2021 — Broken Access Control
- **Description:** Unsuccessful. Added `"roles":[{"role":"admin"}]` to a `POST /api/auth` registration body. The role was ignored and the account was created as a `diner`.
- **Corrections:** None needed. Hayden's site: also not vulnerable.

---

### Attack Record 2: Broken Access Control / IDOR

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com
- **Classification:** A01:2021 — Broken Access Control
- **Description:** Unsuccessful. With a diner token, `POST /api/franchise`, `PUT /api/order/menu`, and `PUT /api/user/1` (the admin) all returned 403.
- **Corrections:** None needed. Hayden's site: also not vulnerable.

---

### Attack Record 3: Default Admin Credentials

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com
- **Classification:** A07:2021 — Identification and Authentication Failures
- **Description:** Succeeded. The default seed admin (`a@jwt.com` / `admin`) returned a valid admin token. As proof, created franchise `PENTEST-POC-Hayden-Dec8` and store `PENTEST-POC-Store`; nothing was deleted or altered.
- **Corrections:** Change the default admin password or remove the seeded admin after setup. Hayden's site: fixed.

---

### Attack Record 4: No Login Rate Limiting (Brute Force)

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com/api/auth
- **Classification:** A07:2021 — Identification and Authentication Failures
- **Description:** Succeeded. 500 wrong-password logins over about a minute all returned 404, with no `429`, lockout, or delay. No credentials were obtained.
- **Corrections:** Add rate limiting (e.g. express-rate-limit) and temporary lockout after repeated failures. Hayden's site: same issue, still open.

---

### Attack Record 5: Verbose Error / Stack-Trace Disclosure

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com
- **Classification:** A05:2021 — Security Misconfiguration
- **Description:** Succeeded. A malformed JSON body to `PUT /api/auth` returned the full stack trace, leaking `/usr/src/app/...` paths and middleware (body-parser, raw-body). No customer data was exposed.
- **Corrections:** Add a global error handler that returns a generic message and never sends `err.stack`. Hayden's site: fixed.

---

### Peer 2 (Kyle Agren) attacks on Peer 1 (Hayden Perkes)

### Attack Record 1: Login with curl without password

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Identification and Authentication Failures
- **Description:** Unsuccessful. Logging in with only an email returned "password required."
- **Images:** ![Password required](image-7.png)
- **Corrections:** None needed.

---

### Attack Record 2: Attempt to inject SQL

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Injection
- **Description:** Unsuccessful. An injection to rename all users was rejected by authorization.
- **Images:** ![SQL injection blocked](image-9.png)
- **Corrections:** None needed.

---

### Attack Record 3: Try to delete franchise while not authenticated

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Broken Access Control
- **Description:** Unsuccessful. Unauthenticated franchise delete was rejected.
- **Images:** ![Franchise delete blocked](image-8.png)
- **Corrections:** None needed.

---

### Attack Record 4: Try to change the price of a pizza in the console

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Insecure Design
- **Description:** Unsuccessful. Setting the price from the console had no effect.
- **Images:** ![Price tampering blocked](image-5.png)
- **Corrections:** None needed.

---

### Attack Record 5: Try to get API info we shouldn't be able to access

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Security Misconfiguration
- **Description:** Unsuccessful. `/api/docs` showed only example user details, no credentials or PII.
- **Images:** ![API docs sanitized](image-6.png)
- **Corrections:** None needed.

---

## Combined summary of learnings

Hayden and Kyle both started from the same root jwt-pizza repository, so our self attacks turned up many of the same kinds of weaknesses in the shared base code: authentication gaps, SQL injection, price tampering, access-control checks, and information disclosure. Each of us found and fixed issues on our own deployment. Kyle found and fixed a login that accepted an email without a password, SQL injection in user updates and the franchise list, unauthenticated franchise deletion, price tampering, and database details exposed through `/api/docs`. Hayden found and fixed default admin credentials, price tampering, stack-trace disclosure, and missing security headers.

When we attacked each other's sites, most attempts ran into defenses the other had already hardened. All five of Kyle's attacks on Hayden's site were unsuccessful: login without a password, SQL injection, unauthenticated franchise deletion, price tampering, and API docs disclosure. Two of Hayden's five attacks on Kyle's site were also defended — role injection at registration and broken access control / IDOR — and Kyle's site likewise blocked price tampering and SQL injection on login in separate attempts. The three that succeeded on Kyle's site were lower-impact: the default seed admin credentials (`a@jwt.com` / `admin`, documented in the shared base repo), missing login rate limiting, and stack-trace disclosure. No customer data was exposed and the default credential is only useful to someone who knows the shared base repo.

Our one remaining gap is login rate limiting, which both sites lacked and which is on our list to fix. Working from a shared codebase made it easy to see what each of us chose to harden, and testing both our own site and a partner's showed that documenting failed attacks is just as useful as documenting successful ones.
