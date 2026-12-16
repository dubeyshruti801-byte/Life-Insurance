# Changes requested to shared files
- Auth switched from opaque `sessions` table tokens to stateless HS256 JWT (`backend/src/utils/jwt.js`, `authService.js`, `authMiddleware.js`) per user request using Node's built-in `crypto` (no new dependencies).
