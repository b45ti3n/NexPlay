import type { HostCommand } from "@nexplay/protocol";
import { useState } from "react";
import type { ClientError, ConsoleSession } from "../../realtime";

/**
 * Sends host commands from the console (§7) and keeps what the screen needs:
 * which command is on its way, and the last refusal. The room itself changes
 * only when the server's `room:state` arrives.
 */
export function useHostCommand(session: ConsoleSession) {
  const [pending, setPending] = useState<HostCommand["cmd"] | null>(null);
  const [error, setError] = useState<ClientError | null>(null);

  const send = async (command: HostCommand): Promise<boolean> => {
    setPending(command.cmd);
    setError(null);
    const result = await session.hostCommand(command);
    setPending(null);
    if (!result.ok) setError(result.error);
    return result.ok;
  };

  return { send, pending, error };
}
