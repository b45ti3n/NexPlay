# NexPlay frontend

## Requirements

- Node.js (LTS version)
- pnpm (version given in the root `package.json`)

If `pnpm` is not installed, install it from a directory outside the repository:

```bash
npm install --global pnpm@12.18.0
```

## Run in development

From the repository root:

```bash
pnpm install
pnpm dev
```

Then open the address printed by Vite (usually [http://localhost:5173](http://localhost:5173)). The frontend connects to the Socket.IO server given by `VITE_API_URL` in the root `.env` file. `VITE_PORT` sets the port of the Vite dev server. To join from a phone on the same network, open the network address printed by Vite.

From the home page, create a room on the main screen. Scan the QR code or open `/c/<code>` on a phone, then enter a nickname to join. The players in the room and the host are updated live.

To start only the frontend, without the root shortcut:

```bash
pnpm --filter @nexplay/web dev
```

## Build for production

```bash
pnpm --filter @nexplay/web build
```
