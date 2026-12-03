import type { GameAccessibility, GameManifest } from "../lib/gameManifest";

type GameCardProps = {
  game: GameManifest;
  onLaunch: (game: GameManifest) => void;
};

const accessibilityOptions: {
  key: keyof GameAccessibility;
  label: string;
}[] = [
  { key: "largeText", label: "Texte agrandi" },
  { key: "reduceFlashing", label: "Flashs réduits" },
  { key: "noVibration", label: "Sans vibrations" },
];

const gameTypeLabels = {
  action: "Action",
  party: "Jeu de groupe",
  other: "Autre",
} as const;

function playerRange(game: GameManifest) {
  if (game.players.min === game.players.max) {
    return `${game.players.min} joueur${game.players.min === 1 ? "" : "s"}`;
  }

  return `${game.players.min}–${game.players.max} joueurs`;
}

export function GameCard({ game, onLaunch }: GameCardProps) {
  return (
    <article className="game-card">
      <header className="game-card-heading">
        <div>
          <span className="game-type">{gameTypeLabels[game.type]}</span>
          <h2>{game.name}</h2>
        </div>
        <span aria-hidden="true" className="game-mark">
          {game.name.slice(0, 1).toLocaleUpperCase("fr")}
        </span>
      </header>

      <p className="game-description">{game.description}</p>

      <dl className="game-facts">
        <div>
          <dt>Joueurs</dt>
          <dd>{playerRange(game)}</dd>
        </div>
        <div>
          <dt>Durée</dt>
          <dd>Environ {game.durationMinutes} min</dd>
        </div>
      </dl>

      <section
        aria-label={`Options d’accessibilité de ${game.name}`}
        className="game-accessibility"
      >
        <h3>Accessibilité</h3>
        <ul>
          {accessibilityOptions.map(({ key, label }) => {
            const supported = game.accessibility[key];
            return (
              <li
                className={
                  supported
                    ? "accessibility-option accessibility-option-supported"
                    : "accessibility-option"
                }
                key={key}
              >
                <span aria-hidden="true" className="accessibility-check">
                  {supported ? "✓" : "—"}
                </span>
                <span>{label}</span>
                <span className="accessibility-status">
                  {supported ? "Disponible" : "Non disponible"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <button
        className="game-launch-button"
        onClick={() => onLaunch(game)}
        type="button"
      >
        Lancer
      </button>
    </article>
  );
}
