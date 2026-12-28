# CloudShare

CloudShare is a cloud storage and file-sharing web app. Users can upload files, organize them in folders, share them through links, and collect files from people without an account.

## Features

- **Drive:** upload with drag and drop, folders, search, previews and a trash
- **Share links:** with a password, an expiry date and a download limit
- **File requests:** a link where anyone can send you files
- **Ask AI:** an assistant that finds, renames and sorts your files, with live answers
- **Image thumbnails:** made in the background after an upload
- **Sign in:** with email and password or with Google, and password reset by email
- **Settings:** profile, password, logged-in devices, theme, storage details, and account deletion
- **Plans and billing:** Free, Standard and Pro with limits, paid through Stripe

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router |
| 3D and animation | Three.js, Anime.js |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| File storage | AWS S3 or any S3-compatible storage |
| Live updates | Socket.IO |
| AI assistant | Vercel AI SDK with Groq |
| Payments | Stripe |
| Sign in and email | Google OAuth, Resend |
| Tools | Docker, GitHub Actions |
