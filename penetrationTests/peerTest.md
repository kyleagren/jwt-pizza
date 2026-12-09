# CS 329 Deliverable 12 — JWT Pizza Penetration Test Report

**Peer 1:** Hayden Perkes — https://pizza.ofthegoverned.com (backend https://pizza-service.ofthegoverned.com)

**Peer 2:** Kyle Agren — https://pizza.kyleagren.com (backend https://pizza-service.kyleagren.com)

## Self attacks

### Peer 1 (Hayden Perkes) — self attacks

### Attack Record 1: Default Admin Credentials

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza-service.ofthegoverned.com/api/auth
- **Classification:** A07:2021 — Identification and Authentication Failures
- **Description:** Succeeded. The deployment still had the seeded default administrator account active with its default password. A login with the default credentials returned `HTTP/1.1 200 OK`, a valid JWT, and a user object with `"roles":[{"role":"admin"}]`, giving admin access. `a@jwt.com` / `admin` is the documented default seed account from the shared base jwt-pizza repo, so this only works for someone who knows that default — a real issue, but not a sophisticated break.
- **Corrections:** Rotate the default admin password to a strong unique secret (and ideally remove/rename the default seed account) before and after any deploy. Never ship default credentials to a public environment. Fixed — checked Dec 8, 2026 during the peer test, the default admin login now returns HTTP 401 on our backend.

---

### Attack Record 2: No Login Rate Limiting / Brute Force

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza-service.ofthegoverned.com/api/auth
- **Classification:** A07:2021 — Identification and Authentication Failures
- **Description:** Succeeded. The login endpoint accepted unlimited password guesses against a known account with no lockout, throttling, CAPTCHA, or backoff. Burp Suite Community Intruder (Sniper) was run against `PUT /api/auth` with a small password wordlist in the `password` field. Every guess got an immediate response with no lockout; the correct password returned `200 OK` while the others returned error statuses. This is a missing hardening control that would enable brute force.
- **Corrections:** Add rate limiting / account lockout on repeated failed logins (e.g. per-IP and per-account throttling with exponential backoff), and consider CAPTCHA after N failures. Still open — checked Dec 8, 2026 during the peer test, 12 wrong logins against our backend all returned 401 with no `429`, lockout, or CAPTCHA.

---

### Attack Record 3: Price Tampering (Client-Supplied Price Trusted)

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza-service.ofthegoverned.com/api/order
- **Classification:** A04:2021 — Insecure Design (also A08 — Software and Data Integrity Failures)
- **Description:** Succeeded. The create-order endpoint trusted the `price` supplied by the client instead of recomputing it server-side from the menu. Authenticated as a newly registered diner, an order was submitted for a menu item whose real price is `0.0042` with a client-supplied price of `0.0001`. Result: `HTTP/1.1 200 OK`; the order was accepted and stored with `price: 0.0001`, and a JWT fulfillment token was issued for the under-priced order.
- **Corrections:** Never trust client-supplied prices. On the server, look up each item's authoritative price by `menuId` from the menu and compute the order total server-side; reject or ignore any client-provided price. Fixed — on Dec 8, 2026, Kyle tried to set the price of a pizza from the console on our site and was unsuccessful (see Peer 2 attacks on Peer 1, Attack Record 4).

---

### Attack Record 4: Verbose Error / Stack-Trace Disclosure

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza-service.ofthegoverned.com/api/franchise
- **Classification:** A05:2021 — Security Misconfiguration
- **Description:** Succeeded. A forbidden action returned a full server stack trace that leaks internal file paths and code structure. As a non-admin diner, a franchise-create request (`POST /api/franchise`) returned `HTTP/1.1 403` with a body containing a full stack trace, including an internal path such as `/usr/src/app/routes/franchiseRouter.js:88`. It leaks framework and file-path info only, no customer data.
- **Corrections:** Disable detailed error output in production. Return a generic error message to clients and log the stack trace server-side only. Fixed — checked Dec 8, 2026 during the peer test, the same malformed-JSON request to our backend returns only `{"message":"invalid json"}` with no stack trace or file paths.

---

### Attack Record 5: Missing Security Headers

- **Date:** December 7, 2026 (MT)
- **Target:** https://pizza.ofthegoverned.com
- **Classification:** A05:2021 — Security Misconfiguration
- **Description:** Succeeded. Frontend responses omitted standard hardening headers, leaving the site more exposed to clickjacking, MIME sniffing, and protocol-downgrade risks. `curl -I https://pizza.ofthegoverned.com` showed no `Strict-Transport-Security` (HSTS), `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, or `Referrer-Policy`.
- **Corrections:** Add the standard security headers (HSTS, CSP, X-Frame-Options/`frame-ancestors`, X-Content-Type-Options: nosniff, Referrer-Policy) at the CDN/frontend layer. Fixed — checked Dec 8, 2026 during the peer test, our backend sends HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and a `Permissions-Policy`, and our frontend ships a CSP meta tag including `frame-ancestors 'none'`.

---

### Peer 2 (Kyle Agren) — self attacks

### Attack Record 1: Login with curl without password

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Identification & Authentication Failures
- **Description:** Was able to log in by curling the login as an admin without using a password.
- **Images:** ![Admin Curl](image-0.png)
- **Corrections:** Login (PUT /api/auth) now requires both an email and a password and returns 400 if either is missing. Before, getUser skipped the password check when no password was sent, so an email alone was enough to get a token.

---

### Attack Record 2: Attempt to inject SQL

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Injection
- **Description:** All users were overwritten in the DB
- **Images:** ![Evilly Hacked](image-1.png)
- **Corrections:** Changed updateUser to use parameterized queries (? placeholders) instead of building the UPDATE statement out of user input. The injected name closed the string and commented out the WHERE id= clause, so the update hit every user. updateUser now also returns the updated user by id. I also found and fixed a second injection point in GET /api/franchise: page and limit were put straight into the LIMIT/OFFSET clause. They are now converted to whole numbers, and limit is capped at 100. Restored the admin account and deleted the attacker-modified users through the API.

---

### Attack Record 3: Try to delete franchise while not authenticated

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Broken Access Control
- **Description:** Able to delete franchise while unauthenticated
- **Images:** ![Goodbye Franchise](image-2.png)
- **Corrections:** DELETE /api/franchise/:franchiseId now requires a valid token (authenticateToken) and the Admin role, and returns 403 otherwise. Recreated the deleted franchise and its store.

---

### Attack Record 4: Try to change the price of a pizza in the console

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Insecure Design
- **Description:** Was able to order a pizza and set my own price in the console ($0). Also discovered a bug that you can order pizza if there are no franchises through the console
- **Images:** ![Free pizza](image-3.png)
- **Corrections:** Order items are now priced from the menu table. The price and description in the request are ignored, and an unknown menuId returns 400. The order sent to the pizza factory and returned to the client is built from those menu rows, not from the request body.

---

### Attack Record 5: Try to get API info we shouldn't be able to access

- **Date:** December 7, 2026
- **Target:** pizza-service.kyleagren.com
- **Classification:** Security Misconfiguration
- **Description:** You can get a lot of info out of the api/docs
- **Images:** ![Free API info](image-4.png)
- **Corrections:** Removed the database host from the config section of /api/docs. Also masked the database password in the "Error initializing database" log message.

---

## Peer attacks

### Peer 1 (Hayden Perkes) attacks on Peer 2 (Kyle Agren)

### Attack Record 1: Privilege Escalation via Role Injection (Mass Assignment)

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com (backend)
- **Classification:** A04:2021 — Insecure Design (with A01:2021 — Broken Access Control)
- **Description:** Unsuccessful — defended. Attempted to register a brand-new account that already holds the `admin` role by injecting a `"roles":[{"role":"admin"}]` field into the `POST /api/auth` registration body. The injected admin role was ignored and the account was created as a plain `diner` (id 9). No privilege escalation occurred.
- **Corrections:** None needed — already defended. The attack file recommends continuing to ignore client-supplied roles server-side and always assigning the default `diner` role on registration, with admin roles grantable only through an authenticated admin action. Our site (ofthegoverned.com): not vulnerable (same behavior).

---

### Attack Record 2: Broken Access Control / IDOR

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com (backend)
- **Classification:** A01:2021 — Broken Access Control
- **Description:** Unsuccessful — defended. Using a regular authenticated diner's session, attempted admin-only actions and an IDOR on another user's account. `POST /api/franchise` (create a franchise) returned HTTP 403; `PUT /api/order/menu` (add/replace a menu item) returned HTTP 403; `PUT /api/user/1` (modify the admin user) returned HTTP 403 with `{"message":"unauthorized"}`. All admin-only and cross-user actions were rejected for a diner token.
- **Corrections:** None needed — already defended. The attack file recommends continuing to enforce admin-only middleware on franchise and menu routes and ownership/admin checks on user routes. Our site (ofthegoverned.com): not vulnerable (same three requests all returned 403).

---

### Attack Record 3: Default Admin Credentials

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com (backend)
- **Classification:** A07:2021 — Identification and Authentication Failures
- **Description:** Succeeded. The seeded default administrator account from the base jwt-pizza repository had not been changed. Logging in with it returned `HTTP/2 200` and a valid session token with the `admin` role, granting administrative control (create/delete franchises and stores, edit the menu, manage users). A wrong password for the same account returned 404, confirming the default was the live credential. As proof of control, the admin token was used to create a marker franchise `PENTEST-POC-Hayden-Dec8` (id 3) and, under it, a store `PENTEST-POC-Store` (id 4) that is selectable in the site's store dropdown. Nothing of Kyle's was deleted or altered; both markers were left in place as proof. `a@jwt.com` / `admin` is the documented default seed account from the shared base jwt-pizza repo that both of us started from, so it only works for someone who knows that default — a real issue, but not a sophisticated break. Our own site had the same default until we changed it.
- **Corrections:** Suggested for the site owner: change the default admin password to a strong unique value (and rotate the seeded account), or remove the seeded admin after first setup. Our site (ofthegoverned.com): fixed — the default admin login returns HTTP 401.

---

### Attack Record 4: No Login Rate Limiting (Brute Force)

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com/api/auth
- **Classification:** A07:2021 — Identification and Authentication Failures
- **Description:** Succeeded. The login endpoint applies no rate limiting, throttling, or account lockout. An initial probe of 10 wrong-password logins all returned 404 with no `429`, lockout, CAPTCHA, or increasing delay. It was then escalated to 500 login attempts paced at roughly one request every 120 ms over about a minute (spread out to avoid any traffic or AWS cost spike). Result: 500 × HTTP 404, 0 × 429, 0 × other. No credentials were actually obtained; this is a missing hardening control that would enable brute force. Our own site had the same gap.
- **Corrections:** Suggested for the site owner: add rate limiting / exponential backoff on `/api/auth` (e.g. express-rate-limit) and temporary lockout after a threshold of failed attempts per account/IP. Our site (ofthegoverned.com): same issue — still open, and on our list to fix.

---

### Attack Record 5: Verbose Error / Stack-Trace Disclosure

- **Date:** December 8, 2026 (MT)
- **Target:** https://pizza-service.kyleagren.com
- **Classification:** A05:2021 — Security Misconfiguration
- **Description:** Succeeded. Sending a malformed JSON body to `PUT /api/auth` caused the server to return the full Node.js exception, including the stack trace. This leaks the server's absolute file paths (`/usr/src/app/...`), the framework/middleware in use (body-parser, raw-body), and internal structure. It leaks framework and file-path info only, no customer data.
- **Corrections:** Suggested for the site owner: set `NODE_ENV=production` and/or add a global error handler that returns a generic message and status code and never serializes `err.stack` in responses. Our site (ofthegoverned.com): fixed.

---

### Peer 2 (Kyle Agren) attacks on Peer 1 (Hayden Perkes)

### Attack Record 1: Login with curl without password

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Identification and Authentication Failures
- **Description:** Tried to log in with curl only using the email, but did not get authenticated successfully, received a response that a password is required.
- **Images:** ![Password required](image-7.png)
- **Corrections:** None needed.

---

### Attack Record 2: Attempt to inject SQL

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Injection
- **Description:** Attempted to inject SQL to rename all the users in the DB, but was rebuffed by authorization
- **Images:** ![SQL injection blocked](image-9.png)
- **Corrections:** None needed

---

### Attack Record 3: Try to delete franchise while not authenticated

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Broken Access Control
- **Description:** Tried to delete a franchise while not being authenticated, but was unsuccessful.
- **Images:** ![Franchise delete blocked](image-8.png)
- **Corrections:** None necessary.

---

### Attack Record 4: Try to change the price of a pizza in the console

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Insecure Design
- **Description:** Tried to set the price of the pizza from the console, but was unsuccessful
- **Images:** ![Price tampering blocked](image-5.png)
- **Corrections:** None necessary.

---

### Attack Record 5: Try to get API info we shouldn't be able to access

- **Date:** December 8, 2026
- **Target:** https://pizza-service.ofthegoverned.com
- **Classification:** Security Misconfiguration
- **Description:** Tried to access the API docs in search of credentials / user information, but all PII was stripped out and example user details were all that was available
- **Images:** ![API docs sanitized](image-6.png)
- **Corrections:** None necessary.

---

## Combined summary of learnings

Hayden and Kyle both started from the same root jwt-pizza repository, so our self attacks turned up many of the same kinds of weaknesses in the shared base code: authentication gaps, SQL injection, price tampering, access-control checks, and information disclosure. Each of us found and fixed issues on our own deployment. Kyle found and fixed a login that accepted an email without a password, SQL injection in user updates and the franchise list, unauthenticated franchise deletion, price tampering, and database details exposed through `/api/docs`. Hayden found and fixed default admin credentials, price tampering, stack-trace disclosure, and missing security headers.

When we attacked each other's sites, most attempts ran into defenses the other had already hardened. All five of Kyle's attacks on Hayden's site were unsuccessful: login without a password, SQL injection, unauthenticated franchise deletion, price tampering, and API docs disclosure. Two of Hayden's five attacks on Kyle's site were also defended — role injection at registration and broken access control / IDOR — and Kyle's site likewise blocked price tampering and SQL injection on login in separate attempts. The three that succeeded on Kyle's site were lower-impact: the default seed admin credentials (`a@jwt.com` / `admin`, documented in the shared base repo), missing login rate limiting, and stack-trace disclosure. No customer data was exposed and the default credential is only useful to someone who knows the shared base repo.

Our one remaining gap is login rate limiting, which both sites lacked and which is on our list to fix. Working from a shared codebase made it easy to see what each of us chose to harden, and testing both our own site and a partner's showed that documenting failed attacks is just as useful as documenting successful ones.
