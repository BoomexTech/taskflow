import { z } from "zod";

export const DEFAULT_LIST_COLOR = "#6366f1";

export const listIdSchema = z.uuid("Invalid list ID.");

export const listNameSchema = z
  .string()
  .trim()
  .min(1, "List name is required.")
  .max(80, "List name must be 80 characters or fewer.");

export const listColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a valid hex code like #6366f1.")
  .transform((value) => value.toLowerCase());

export const optionalListIconSchema = z
  .string()
  .trim()
  .max(40, "Icon must be 40 characters or fewer.")
  .refine(
    (value) => !/[\u0000-\u001F\u007F]/.test(value),
    "Icon contains invalid characters."
  )
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional();

export const createListSchema = z.object({
  name: listNameSchema,
  color: listColorSchema.default(DEFAULT_LIST_COLOR),
  icon: optionalListIconSchema,
});

export const updateListSchema = z
  .object({
    id: listIdSchema,
    name: listNameSchema.optional(),
    color: listColorSchema.optional(),
    icon: optionalListIconSchema,
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.color !== undefined ||
      data.icon !== undefined,
    {
      message: "Provide at least one field to update.",
    }
  );

export const deleteListSchema = z.object({
  id: listIdSchema,
});