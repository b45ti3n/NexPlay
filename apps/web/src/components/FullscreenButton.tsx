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
      setErrorMessage("Le mode plein écran n’a pas pu être activé.");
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
        {isFullscreen ? "Quitter le plein écran" : "Plein écran"}
      </button>
      {errorMessage && (
        <span className="fullscreen-error" role="status">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
