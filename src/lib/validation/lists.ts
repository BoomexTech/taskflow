import { z } from "zod";

export const DEFAULT_LIST_COLOR = "#6366f1";

export const listIdSchema = z.uuid("Invalid list ID.");

export const listNameSchema = z
  .string()
  .trim()
  .min(1, "List name is required.")
  .max(50, "List name must be 50 characters or fewer.")
  .refine(
    (value) => !/[\u0000-\u001F\u007F]/.test(value),
    "List name contains invalid characters."
  );

export const listColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a valid 6-digit hex code.")
  .transform((value) => value.toLowerCase());

export const optionalListDescriptionSchema = z
  .string()
  .trim()
  .max(200, "Description must be 200 characters or fewer.")
  .refine(
    (value) => !value.includes("\u0000"),
    "Description contains invalid characters."
  )
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional();

export const optionalListIconSchema = z
  .string()
  .trim()
  .max(50, "Icon name must be 50 characters or fewer.")
  .refine(
    (value) => !/[\u0000-\u001F\u007F]/.test(value),
    "Icon name contains invalid characters."
  )
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional();

export const createListSchema = z.object({
  name: listNameSchema,
  description: optionalListDescriptionSchema,
  color: listColorSchema.default(DEFAULT_LIST_COLOR),
  icon: optionalListIconSchema,
});

export const updateListSchema = z
  .object({
    id: listIdSchema,
    name: listNameSchema.optional(),
    description: optionalListDescriptionSchema,
    color: listColorSchema.optional(),
    icon: optionalListIconSchema,
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.description !== undefined ||
      data.color !== undefined ||
      data.icon !== undefined,
    {
      message: "Provide at least one field to update.",
    }
  );

export const deleteListSchema = z.object({
  id: listIdSchema,
});