import { useEffect, useState } from "react";
import { Button } from "./Button";

/**
 * Puts the console in fullscreen, for the TV. Hidden where the browser has no
 * fullscreen for pages (Safari on iPhone): a button that can only fail is noise.
 */
export function FullscreenButton() {
  if (!document.fullscreenEnabled) return null;
  return <FullscreenToggle />;
}

function FullscreenToggle() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setIsFullscreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  const toggle = async () => {
    setError(null);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setError("Fullscreen mode could not be enabled.");
    }
  };

  return (
    <div className="relative">
      <Button aria-pressed={isFullscreen} onClick={() => void toggle()}>
        {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
      </Button>
      {error && (
        <span
          className="absolute top-[calc(100%+10px)] right-0 w-max max-w-[min(280px,80vw)] rounded-2xl bg-danger-bg px-3 py-1.5 text-right text-danger-ink"
          role="status"
        >
          {error}
        </span>
      )}
    </div>
  );
}
