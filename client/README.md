# MeetUp client

React 19 and Vite client for MeetUp. It uses Tailwind CSS v4, React Router, Clerk, lucide-react, react-hot-toast, and Socket.IO Client.

## Setup

From this directory, create `.env` with `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_BASE_URL`, then run:

```sh
npm install
npm run dev
```

Set `VITE_BASE_URL` to the server origin (for example `http://localhost:3000`). Never place Clerk secret keys, database URLs, or webhook secrets in client environment variables. See the repository [README](../README.md) for full-stack setup.

## Checks

```sh
npm run lint
npm run build
```
