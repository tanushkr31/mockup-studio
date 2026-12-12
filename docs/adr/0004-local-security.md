# ADR 0004 — Local service and file boundaries

Accepted for R0 · 2026-12-12

Bind FastAPI and the Vite development server to loopback and allowlist their exact Host values. Serve the production UI and API from one origin. Proxy development API and WebSocket requests through Vite. Validate the exact browser Origin for mutations and WebSocket connections. Keep the health check free of user data and system details.

Authorize protected API and event access with a random per-launch capability. The launcher supplies it in the initial URL fragment. The UI removes the fragment and keeps the token in tab-scoped storage for reloads. Send it in the HTTP Authorization header and the initial WebSocket message. Require authentication before sending events and close unauthenticated sockets after a short timeout. Exclude the token from logs and URL queries. This boundary addresses access from other browser origins. Keep local static assets under project control. [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) · [OWASP WebSocket security guidance](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html)

Resolve approved local roots and validate paths after resolving Windows reparse points. Check archive members, expanded size and image dimensions before writing or allocating large buffers. Use explicit subprocess arguments. Verify manifest checksums for downloaded runtimes and models. T02 checks listener binding and authorized versus rejected requests. File, archive and runtime checks follow in T05, T09 and T14.
