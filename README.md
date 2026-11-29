<div align="center">

<img src="docs/assets/logo.svg" alt="Logo Nexplay" width="600" />

[![CI](https://github.com/b45ti3n/NexPlay/actions/workflows/ci.yml/badge.svg)](https://github.com/b45ti3n/NexPlay/actions/workflows/ci.yml)
[![Licence](https://img.shields.io/github/license/b45ti3n/NexPlay)](LICENSE)
[![Dernier commit](https://img.shields.io/github/last-commit/b45ti3n/NexPlay)](https://github.com/b45ti3n/NexPlay/commits)
![Statut](https://img.shields.io/badge/statut-v1%20en%20développement-orange)
![Node.js](https://img.shields.io/badge/Node.js-LTS-339933?logo=node.js&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=white)

[Quickstart](#quickstart) •
[Documentation](#documentation)

</div>

# NexPlay

Nexplay is a web game console that runs directly in your browser, without install. The screen shows the game, and players can join using their smartphones as controllers by scanning a QR code or entering the room code.

## Functionalities

_todo_

## Screenshots

_todo_

## Quickstart

### Prerequistes

| Tool    | Version | Link                                |
| ------- | ------- | ----------------------------------- |
| Git     | latest  | [git-scm.com](https://git-scm.com/) |
| Node.js | LTS     | [nodejs.org](https://nodejs.org/)   |
| pnpm    | 12.18.0 | [pnpm.io](https://pnpm.io/)         |

If pnpm is not installed, install the version used by this project from outside
the repository:

```bash
cd ~
npm install --global pnpm@12.18.0
```

### Installing

```bash
# 1. Clone the repo
git clone https://github.com/<organisation>/<depot>.git
cd nexplay

# 2. Install dependencies
pnpm install
```

### Launch

```bash
pnpm dev
```

This starts the frontend and the Socket.IO server. Open the Vite URL (usually
[`http://localhost:5173`](http://localhost:5173)); if that port is already in
use, Vite will print the available URL in the terminal. To join from a phone,
open the network URL printed by Vite on a device on the same Wi-Fi.

## Tests

```bash
# Start the test suite
pnpm test
```

## Pipeline CI/CD

_todo_

## Documentation

- [Local development: start the backend and frontend, then create a room](docs/LOCAL_DEVELOPMENT.md)
- [Realtime protocol](docs/protocol.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Team

<table align="center">
  <tr>
    <td align="center" width="140"><a href="https://github.com/b45ti3n"><img src="https://github.com/b45ti3n.png?size=160" width="80" alt="b45ti3n"><br><b>b45ti3n</b></a></td>
    <td align="center" width="140"><a href="https://github.com/GGleretour"><img src="https://github.com/GGleretour.png?size=160" width="80" alt="GGleretour"><br><b>GGleretour</b></a></td>
  </tr>
</table>
