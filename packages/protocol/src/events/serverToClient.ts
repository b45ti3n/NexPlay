import { z } from "zod";
import { ProtocolErrorSchema } from "../errors";
import { PlayerIdSchema } from "../models/identifiers";
import { InputPayloadSchema } from "../models/input";
import { LayoutSchema } from "../models/layout";
import { RoomStateSchema } from "../models/room";
import { HapticPatternSchema, HapticPresetSchema } from "./clientToServer";

export const RoomClosedPayloadSchema = z.object({
  reason: z.string().optional(),
});
export type RoomClosedPayload = z.infer<typeof RoomClosedPayloadSchema>;

export const PadLayoutReceivePayloadSchema = z.object({
  layout: LayoutSchema,
  layoutRev: z.number().int().nonnegative(),
});
export type PadLayoutReceivePayload = z.infer<
  typeof PadLayoutReceivePayloadSchema
>;

export const PrivateMessagePayloadSchema = z.object({
  title: z.string().optional(),
  text: z.string(),
});
export type PrivateMessagePayload = z.infer<typeof PrivateMessagePayloadSchema>;

export const HapticReceivePayloadSchema = z.union([
  z.object({ pattern: HapticPatternSchema }),
  z.object({ preset: HapticPresetSchema }),
]);
export type HapticReceivePayload = z.infer<typeof HapticReceivePayloadSchema>;

export const InputEventSchema = InputPayloadSchema.and(
  z.object({
    playerId: PlayerIdSchema,
    st: z.number().nonnegative(),
    filtered: z.boolean().optional(),
  }),
);
export type InputEvent = z.infer<typeof InputEventSchema>;

export const KickedPayloadSchema = z.object({
  reason: z.string().optional(),
});
export type KickedPayload = z.infer<typeof KickedPayloadSchema>;

const RttValueSchema = z.number().nonnegative().nullable();

/** Last RTT the server knows for each client of the room, null if unknown (§10). */
export const RttReportPayloadSchema = z.object({
  console: RttValueSchema,
  players: z.array(z.object({ playerId: PlayerIdSchema, rtt: RttValueSchema })),
});
export type RttReportPayload = z.infer<typeof RttReportPayloadSchema>;

export const S2C_SCHEMAS = {
  "room:state": RoomStateSchema,
  "room:closed": RoomClosedPayloadSchema,
  "pad:layout": PadLayoutReceivePayloadSchema,
  "private:message": PrivateMessagePayloadSchema,
  haptic: HapticReceivePayloadSchema,
  "input:event": InputEventSchema,
  kicked: KickedPayloadSchema,
  "rtt:report": RttReportPayloadSchema,
  error: ProtocolErrorSchema,
} as const;

export type ServerToClientEventName = keyof typeof S2C_SCHEMAS;
