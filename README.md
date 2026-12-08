# MeetUp

MeetUp is a browser based video meeting app. The client uses React, Vite, Tailwind CSS, Clerk, and Socket.IO. The server uses Express, Socket.IO, Clerk token verification, and Neon Postgres. WebRTC carries peer-to-peer audio, video, and screen sharing.

## Requirements

- Node.js 20 or newer and npm
- A Clerk application with sign-in enabled
- A Neon Postgres database
- A public HTTPS origin for production camera, microphone, and screen sharing

## Local setup

1. Copy `client/.env.example` to `client/.env` and `server/.env.example` to `server/.env`.
2. Fill in the Clerk publishable and secret keys, Neon connection string, allowed origins, and Clerk webhook signing secret. Keep server secrets only in `server/.env`; never put them in a `VITE_` variable.
3. In Clerk, configure a webhook to `http://localhost:3000/api/clerk` for local development and subscribe to `user.created`, `user.updated`, and `user.deleted`. Use the signing secret Clerk gives that endpoint.
4. Install dependencies and run the client and server in separate terminals:

   ```sh
   cd server && npm install && npm run server
   ```

   ```sh
   cd client && npm install && npm run dev
   ```

5. Open the Vite URL, sign in, and allow camera/microphone permissions. To verify a meeting, sign in as two different Clerk users in separate browser profiles.

On startup, the server runs `CREATE TABLE IF NOT EXISTS` statements for the app's existing tables. It does not drop or recreate existing tables. Review `server/config/db.js` before deploying if you manage schema setup separately.

## Features

- Clerk sign-in and sign-up with return-to-route support
- Create and join meetings by code
- Responsive meeting lobby, participant grid, mic/camera controls, screen share, reactions, chat, and session history
- Six participant maximum for current peer-to-peer rooms
- Free plan meeting quota and usage summary
- Persistent meeting, participant attendance, and chat records in Neon Postgres

Premium checkout is not enabled. A TURN relay service is not configured, so peer-to-peer connectivity can depend on participant network and firewall conditions.

## Commands

```sh
cd client && npm run lint && npm run build
cd server && npm run server
```

The server currently has no dedicated automated test script. For a two-user smoke test, create a room with user A, join with user B using the meeting code, exchange chat messages, toggle audio/video, try screen share, and leave from both browsers. Confirm the participant list and session history update.

## Configuration

See `client/.env.example` and `server/.env.example` for the required environment variable names. Clerk's webhook endpoint must be reachable by Clerk in production; use a public HTTPS endpoint there.
