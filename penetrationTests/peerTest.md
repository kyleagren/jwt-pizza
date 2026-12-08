Attack Record 1: Login with curl without password
Date: December 7, 2026
Target: pizza-service.kyleagren.com
Classification: Identification & Authentication Failures
Severity: 2
Description: Was able to log in by curling the login as an admin without using a password.
Images:![Admin Curl](image.png)
Corrections: Login (PUT /api/auth) now requires both an email and a password and returns 400 if either is missing. Before, getUser skipped the password check when no password was sent, so an email alone was enough to get a token.

Attack Record 2: Attempt to inject SQL
Date: December 7, 2026
Target: pizza-service.kyleagren.com
Classification: Injection
Severity: 4
Description: All users were overwritten in the DB
Images:![Evilly Hacked](image-1.png)
Corrections: Corrections: Changed updateUser to use parameterized queries (? placeholders) instead of building the UPDATE statement out of user input. The injected name closed the string and commented out the WHERE id= clause, so the update hit every user. updateUser now also returns the updated user by id. I also found and fixed a second injection point in GET /api/franchise: page and limit were put straight into the LIMIT/OFFSET clause. They are now converted to whole numbers, and limit is capped at 100. Restored the admin account and deleted the attacker-modified users through the API.

Attack Record 3: Try to delete franchise while not authenticated
Date: December 7, 2026
Target: pizza-service.kyleagren.com
Classification: Broken Access Control
Severity: 2
Description: Able to delete franchise while unauthenticated
Images:![Goodbye Franchise](image-2.png)
Corrections: Corrections: DELETE /api/franchise/:franchiseId now requires a valid token (authenticateToken) and the Admin role, and returns 403 otherwise. Recreated the deleted franchise and its store.

Attack Record 4: Try to change the price of a pizza in the console
Date: December 7, 2026
Target: pizza-service.kyleagren.com
Classification: Insecure Design
Severity: 2
Description: Was able to order a pizza and set my own price in the console ($0). Also discovered a bug that you can order pizza if there are no franchises through the console
Images:![Free pizza](image-3.png)
Corrections: Corrections: Order items are now priced from the menu table. The price and description in the request are ignored, and an unknown menuId returns 400. The order sent to the pizza factory and returned to the client is built from those menu rows, not from the request body.

Attack Record 5: Try to get API info we shouldn't be able to access
Date: December 7, 2026
Target: pizza-service.kyleagren.com
Classification: Security Misconfiguration
Severity: 1
Description: You can get a lot of info out of the api/docs
Images: ![Free API info](image-4.png)
Corrections: Corrections: Removed the database host from the config section of /api/docs. Also masked the database password in the "Error initializing database" log message.
