import { useEffect, useState } from "react";

export function FullscreenButton() {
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
      <button
        aria-pressed={isFullscreen}
        className="min-h-11 cursor-pointer rounded-full border border-line-control bg-white/5 px-4 py-2.5 transition-colors hover:bg-white/10 motion-reduce:transition-none max-sm:max-w-37.5 max-sm:px-3 max-sm:text-sm"
        onClick={() => void toggle()}
        type="button"
      >
        {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
      </button>
      {error && (
        <span
          className="absolute top-[calc(100%+8px)] right-0 w-max max-w-[min(280px,80vw)] text-right text-sm text-danger-ink"
          role="status"
        >
          {error}
        </span>
      )}
    </div>
  );
}
