import type { RoomCode } from "@nexplay/protocol";
import { AccessibilityLink } from "../components/AccessibilityLink";
import { BrandLogo } from "../components/BrandLogo";
import { FullscreenButton } from "../components/FullscreenButton";
import { JoinForm } from "../components/JoinForm";
import { errorMessage } from "../lib/errorMessages";
import { type PadState, usePadSession } from "../realtime";

type EndedState = Extract<PadState, { kind: "ended" }>;

function endMessage(state: EndedState): string {
  switch (state.reason) {
    case "left":
      return "You left the room.";
    case "closed":
      return "This room has been closed.";
    case "replaced":
      return errorMessage({ code: "REPLACED" });
    case "lost":
      return state.error
        ? errorMessage(state.error)
        : "The connection to the room was lost.";
  }
}

type JoinRoomPageProps = { code: RoomCode };

export function JoinRoomPage({ code }: JoinRoomPageProps) {
  const { session, state } = usePadSession(code);

  return (
    <div className="app-shell">
      <header className="site-header">
        <BrandLogo className="brand-logo" />
        <FullscreenButton />
      </header>
      <main className="home-page">
        <section aria-labelledby="join-title" className="hero">
          <p className="eyebrow">Room {code}</p>

          {state.kind === "form" && (
            <>
              <h1 id="join-title">Join the game.</h1>
              <p className="hero-description">
                Choose a nickname to enter the room.
              </p>
              <JoinForm
                errorMessage={state.error ? errorMessage(state.error) : null}
                initialProfile={state.profile}
                key={state.profile?.nickname ?? ""}
                onSubmit={(profile) => void session.join(profile)}
                submitting={state.submitting}
              />
            </>
          )}

          {state.kind === "rejoining" && (
            <>
              <h1 id="join-title">Rejoining the room…</h1>
              <p className="connection-notice" role="status">
                Reconnecting.
              </p>
            </>
          )}

          {state.kind === "joined" && (
            <>
              <h1 id="join-title">You joined the room.</h1>
              <p className="hero-description">
                Welcome,{" "}
                {state.room.players.find((p) => p.id === state.playerId)
                  ?.nickname ?? "player"}
                .
              </p>
              {state.link === "reconnecting" && (
                <p className="connection-notice" role="status">
                  Connection lost. Reconnecting…
                </p>
              )}
              {state.notice && (
                <p className="room-feedback room-feedback-error" role="alert">
                  {errorMessage(state.notice)}
                </p>
              )}
              <button
                className="action-button"
                onClick={() => void session.leave()}
                type="button"
              >
                Leave the room
              </button>
            </>
          )}

          {state.kind === "ended" && (
            <>
              <h1 id="join-title">You are no longer in the room.</h1>
              <p className="closed-notice" role="alert">
                {endMessage(state)}
              </p>
              {state.reason !== "closed" && (
                <button
                  className="action-button"
                  onClick={() => session.restart()}
                  type="button"
                >
                  Join again
                </button>
              )}
            </>
          )}
        </section>
      </main>
      <footer className="site-footer">
        <AccessibilityLink />
      </footer>
    </div>
  );
}
