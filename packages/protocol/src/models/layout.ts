import { z } from "zod";
import {
  COMPONENT_SIZES,
  COMPONENT_VARIANTS,
  CONTROLLER_ICONS,
  LAYOUT_ORIENTATIONS,
  LAYOUT_ZONES,
  LIMITS,
} from "../constants";

export const LayoutZoneSchema = z.enum(LAYOUT_ZONES);
export type LayoutZone = z.infer<typeof LayoutZoneSchema>;

export const ComponentVariantSchema = z.enum(COMPONENT_VARIANTS);
export type ComponentVariant = z.infer<typeof ComponentVariantSchema>;

export const ComponentSizeSchema = z.enum(COMPONENT_SIZES);
export type ComponentSize = z.infer<typeof ComponentSizeSchema>;

export const ControllerIconSchema = z.enum(CONTROLLER_ICONS);
export type ControllerIcon = z.infer<typeof ControllerIconSchema>;

// zone, variant and size are optional for game creators and always set after parsing.
const ComponentBaseSchema = z.object({
  id: z.string().min(1).max(32),
  label: z.string().min(1).max(64),
  zone: LayoutZoneSchema.default("center"),
  variant: ComponentVariantSchema.default("neutral"),
  size: ComponentSizeSchema.default("md"),
});

export const ButtonComponentSchema = ComponentBaseSchema.extend({
  type: z.literal("button"),
  icon: ControllerIconSchema.optional(),
});

export const DpadComponentSchema = ComponentBaseSchema.extend({
  type: z.literal("dpad"),
  directions: z.union([z.literal(4), z.literal(8)]),
});

export const JoystickComponentSchema = ComponentBaseSchema.extend({
  type: z.literal("joystick"),
  deadzone: z.number().min(0).max(0.5).optional(),
});

export const TextComponentSchema = ComponentBaseSchema.extend({
  type: z.literal("text"),
  maxLength: z.int().min(1).max(LIMITS.maxTextLength),
  submitLabel: z.string().min(1).max(32),
  placeholder: z.string().max(64).optional(),
});

export const ChoiceOptionSchema = z.object({
  id: z.string().min(1).max(32),
  label: z.string().min(1).max(64),
});

export const ChoiceComponentSchema = ComponentBaseSchema.extend({
  type: z.literal("choice"),
  options: z.array(ChoiceOptionSchema).min(1).max(LIMITS.maxChoiceOptions),
  min: z.int().min(0),
  max: z.int().min(1),
  submitLabel: z.string().min(1).max(32),
});

export const ComponentSchema = z.discriminatedUnion("type", [
  ButtonComponentSchema,
  DpadComponentSchema,
  JoystickComponentSchema,
  TextComponentSchema,
  ChoiceComponentSchema,
]);
/** A component as the pad receives it: zone, variant and size are always set. */
export type Component = z.infer<typeof ComponentSchema>;
/** A component as a game creator writes it: zone, variant and size are optional. */
export type ComponentInput = z.input<typeof ComponentSchema>;

export const LayoutSchema = z
  .object({
    title: z.string().min(1).max(64),
    orientation: z.enum(LAYOUT_ORIENTATIONS),
    components: z.array(ComponentSchema).min(1).max(LIMITS.maxLayoutComponents),
  })
  .superRefine((layout, ctx) => {
    const seen = new Set<string>();
    for (const comp of layout.components) {
      if (seen.has(comp.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate component id: ${comp.id}`,
        });
      }
      seen.add(comp.id);
    }
    const byteLength = new TextEncoder().encode(
      JSON.stringify(layout),
    ).byteLength;
    if (byteLength > LIMITS.maxLayoutBytes) {
      ctx.addIssue({
        code: "custom",
        message: `Serialized layout exceeds ${LIMITS.maxLayoutBytes} bytes`,
      });
    }
  });

export type Layout = z.infer<typeof LayoutSchema>;
export type LayoutInput = z.input<typeof LayoutSchema>;
