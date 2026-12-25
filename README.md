# CloudShare

CloudShare is a cloud storage and file-sharing web app. Users can upload files, organize them in folders, and share them through links.

- **Frontend** (`client`): React, Vite and Tailwind CSS
- **Backend** (`server`): Node.js, Express and PostgreSQL, with files kept in S3-compatible storage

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

Run `npm run setup` again whenever a new database migration is added.

## Tests

With the Docker services running:

```bash
cd server
npm test
```

The tests use a separate database (`cloudshare_test`) and storage bucket (`cloudshare-test`), so your local data is not affected.

## Project status

Under development.
