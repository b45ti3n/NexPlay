# Frontend NexPlay

## Prérequis

- Node.js (version LTS)
- pnpm (version indiquée dans `package.json` à la racine)

Si `pnpm` n'est pas installé, installe-le depuis un répertoire hors du dépôt :

```bash
npm install --global pnpm@12.18.0
```

## Lancer en développement

Depuis la racine du dépôt :

```bash
pnpm install
pnpm dev
```

Ouvre ensuite l’adresse affichée par Vite (habituellement [http://localhost:5173](http://localhost:5173)). Le serveur Socket.IO démarre également sur le port 3001 ; le frontend lui transmet les connexions en développement. Pour rejoindre depuis un téléphone sur le même réseau, ouvre l’adresse réseau affichée par Vite. Définis `NEXPLAY_SERVER_PORT` pour choisir un autre port.

Depuis l’accueil, crée un salon sur l’écran principal. Scanne le QR code ou ouvre `/c/<code>` sur un téléphone, puis entre un pseudo pour rejoindre. Les joueurs présents et l’hôte sont mis à jour en direct.

Pour démarrer uniquement le frontend sans le raccourci racine :

```bash
pnpm --filter @nexplay/web dev
```

## Compiler pour la production

```bash
pnpm --filter @nexplay/web build
```
