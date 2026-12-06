/** Full class names, so Tailwind can find them in the source. */
const PLAYER_FILLS = [
  "fill-player-0",
  "fill-player-1",
  "fill-player-2",
  "fill-player-3",
] as const;
const PHONES = [46, 150, 254, 358] as const;

/** A TV with four phones as controllers, beside the home headline. */
export function HomeIllustration({ className }: { className?: string }) {
  return (
    <svg
      aria-label="A TV screen with four phones as controllers"
      className={className}
      role="img"
      // Fitted to the drawing, so it lines up with the page column. The shadow
      // spills past it: the svg is overflow-visible and the filter region
      // covers the spill, so the blur fades out instead of being cut.
      overflow="visible"
      viewBox="30 20 440 424"
    >
      <defs>
        {/* The same warm shadow as the `shadow-card` token, over the whole
            drawing so no edge of the blur is clipped. */}
        <filter
          filterUnits="userSpaceOnUse"
          height="570"
          id="clay-shadow"
          width="580"
          x="-40"
          y="-30"
        >
          <feDropShadow
            dx="0"
            dy="18"
            floodColor="rgb(120 80 100)"
            floodOpacity=".18"
            stdDeviation="16"
          />
        </filter>
      </defs>
      <rect
        className="fill-card"
        filter="url(#clay-shadow)"
        height="280"
        rx="44"
        width="440"
        x="30"
        y="20"
      />
      <rect
        className={PLAYER_FILLS[0]}
        height="96"
        rx="30"
        width="96"
        x="62"
        y="52"
      />
      <rect
        className={PLAYER_FILLS[1]}
        height="96"
        rx="30"
        width="96"
        x="172"
        y="52"
      />
      <rect
        className={PLAYER_FILLS[2]}
        height="96"
        rx="30"
        width="96"
        x="282"
        y="52"
      />
      <rect
        className={PLAYER_FILLS[3]}
        height="96"
        rx="23"
        width="46"
        x="392"
        y="52"
      />
      <rect
        className="fill-chip"
        height="92"
        rx="30"
        width="376"
        x="62"
        y="172"
      />
      <circle className="fill-player-4" cx="108" cy="218" r="22" />
      <rect
        className="fill-player-4"
        height="14"
        rx="7"
        width="150"
        x="148"
        y="204"
      />
      <rect
        className="fill-blob-lilac"
        height="12"
        rx="6"
        width="96"
        x="148"
        y="226"
      />
      <g filter="url(#clay-shadow)">
        {PHONES.map((x) => (
          <rect
            className="fill-card"
            height="104"
            key={x}
            rx="24"
            width="76"
            x={x}
            y="340"
          />
        ))}
      </g>
      {PHONES.map((x, index) => (
        <g key={x}>
          <rect
            className="fill-line-soft"
            height="8"
            rx="4"
            width="36"
            x={x + 20}
            y="360"
          />
          <circle className={PLAYER_FILLS[index]} cx={x + 38} cy="394" r="19" />
        </g>
      ))}
    </svg>
  );
}
