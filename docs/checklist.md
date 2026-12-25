# Backend checklist

Stack: Node.js, Express, PostgreSQL and S3-compatible storage.

A part is ticked once its code is written and tested.

## Setup

- [x] **1. Server project:** packages, scripts and checked environment variables
- [x] **2. Local services:** PostgreSQL and S3-compatible storage in Docker
- [x] **3. Database connection:** connection pool, transactions and per-user lock

## Database

- [x] **4. Migrations:** migration runner, `users` and `sessions` tables
- [x] **5. Drive tables:** `folders`, `files` and `shares`

## Foundations

- [x] **6. Errors and validation:** clear error messages and checked input
- [x] **7. Security:** security headers, CORS and rate limits
- [x] **8. File storage:** upload, delete and temporary links on S3
- [x] **9. Storage cleanup:** remove stored files after they are deleted

## Accounts

- [x] **10. Passwords and sessions:** password hashing and login cookies
- [x] **11. Auth API:** register, log in, log out and current user

## Drive

- [x] **12. Folders API:** create, list, search, open, rename and move
- [x] **13. Uploads API:** streamed uploads with a storage limit
- [x] **14. Files API:** list, search, sort, preview, rename and move
- [x] **15. Trash API:** delete, restore, delete permanently and empty trash

## Sharing

- [x] **16. Share links API:** create, list and revoke
- [x] **17. Public share access:** open a link without an account

## Finish

- [x] **18. App and server:** connect all routes and start the server
- [x] **19. Automated tests:** test the API on a real database and storage
- [x] **20. Connect the frontend:** replace the mock API with the real one
