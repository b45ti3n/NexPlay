import { useEffect, useState } from "react";

export function FullscreenButton() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const updateFullscreenState = () => {
      setIsFullscreen(document.fullscreenElement !== null);
    };

    document.addEventListener("fullscreenchange", updateFullscreenState);
    return () =>
      document.removeEventListener("fullscreenchange", updateFullscreenState);
  }, []);

  const toggleFullscreen = async () => {
    setErrorMessage(null);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setErrorMessage("Fullscreen mode could not be enabled.");
    }
  };

  return (
    <div className="fullscreen-control">
      <button
        aria-pressed={isFullscreen}
        className="fullscreen-button"
        onClick={toggleFullscreen}
        type="button"
      >
        {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
      </button>
      {errorMessage && (
        <span className="fullscreen-error" role="status">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
