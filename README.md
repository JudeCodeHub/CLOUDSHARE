# CloudShare

[![Tests](https://github.com/JudeCodeHub/CLOUDSHARE/actions/workflows/tests.yml/badge.svg)](https://github.com/JudeCodeHub/CLOUDSHARE/actions/workflows/tests.yml)

CloudShare is a cloud storage and file-sharing web app. Users can upload files, organize them in folders, share them through links, and collect files from people without an account.

![My Drive with folders and image thumbnails](.github/screenshots/drive.png)

## Features

- **Drive:** upload with drag and drop, folders, search, previews and a trash
- **Share links:** with a password, an expiry date and a download limit
- **File requests:** a link where anyone can send you files
- **Ask AI:** an assistant that finds, renames and sorts your files, with live answers
- **Image thumbnails:** made in the background after an upload
- **Settings:** profile, password, logged-in devices, theme, storage details, and account deletion
- **Plans and billing:** Free, Standard and Pro with limits, paid through Stripe

| Protected share link | File request for visitors |
|---|---|
| ![Share window with a password and a download limit](.github/screenshots/share-link.png) | ![Page where a visitor sends files](.github/screenshots/file-request.png) |

## How it is built

- **Frontend** (`client`): React, Vite and Tailwind CSS
- **Backend** (`server`): Node.js, Express and PostgreSQL, with files kept in S3-compatible storage

```mermaid
flowchart LR
  Browser["Browser<br/>React app"] -->|requests and uploads| API["Express API"]
  API -->|users, folders, jobs| DB[(PostgreSQL)]
  API -->|stores uploads| S3[(S3 storage)]
  Browser -->|"downloads and previews<br/>through signed links"| S3
  DB -->|next job| Worker["Background worker<br/>thumbnails"]
  Worker --> S3
```

A few details worth a look:

- Uploads stream straight to storage, so large files don't fill up the server's memory ([receive.js](server/src/modules/files/receive.js))
- A lock per user keeps storage limits exact during parallel uploads ([pool.js](server/src/db/pool.js))
- The job queue in PostgreSQL survives crashes and works with several servers ([fileJobs.js](server/src/jobs/fileJobs.js))
- Deleted files are removed from storage reliably through a database trigger and a cleanup job ([cleanup.js](server/src/jobs/cleanup.js))
- The AI assistant works only through a small set of tools that are bound to the logged-in user, and it cannot delete anything ([tools.js](server/src/modules/assistant/tools.js))

## Run it locally

You need Node.js 22.9 or newer and Docker.

1. Start the database and file storage from the project root:

   ```bash
   docker compose up -d --wait
   ```

2. Set up and start the server:

   ```bash
   cd server
   npm install
   cp .env.example .env
   npm run setup
   npm run dev
   ```

3. In a second terminal, start the frontend:

   ```bash
   cd client
   npm install
   npm run dev
   ```

4. Open http://localhost:5173 and create an account.

The settings for emails, Google login and the AI assistant are explained in `server/.env.example`. Emails are printed in the server's terminal, and the Google and Ask AI buttons stay hidden, until you add the keys.

For paid plans, add a Stripe test key to `server/.env` and run `npm run billing:setup` once in `server`.

Run `npm run setup` again whenever a new database migration is added.

## Tests

With the Docker services running:

```bash
cd server
npm test
```

The tests use separate databases (`cloudshare_..._test`) and a separate storage bucket (`cloudshare-test`), so your local data is not affected. They never send real emails.

GitHub runs them on every push, and also builds the frontend and the Docker image.

## Deploy

The Dockerfile builds one image that serves the frontend and the API together:

```bash
docker build -t cloudshare .
docker run -p 4000:4000 --env-file production.env cloudshare
```

It prepares the database and the storage bucket each time it starts. `production.env` needs the settings from `server/.env.example`, with these changes:

- `DATABASE_URL`: your production PostgreSQL database
- `S3_*`: your AWS S3 settings, as explained in that file
- `CLIENT_URL`: the public address of the app
- `RESEND_API_KEY` and `EMAIL_FROM` for password reset emails
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Google login. Also add `https://your-address/api/auth/google/callback` as a redirect address in the Google Cloud Console
- `GROQ_API_KEY` for the AI assistant, which also needs a host that supports WebSockets
- `TRUST_PROXY=1` when the app runs behind one reverse proxy or load balancer, as on most hosting platforms

Leave out `NODE_ENV`, which the image sets itself. The app must be opened over HTTPS, because the login cookie is not sent over plain HTTP.

The storage credentials need the `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`, `s3:AbortMultipartUpload` and `s3:ListBucket` permissions. Create the bucket first, or also allow `s3:CreateBucket`.
