import { z } from "zod";

export const ANALYTICS_RANGE_DAYS = {
  "7d": 7,
  "14d": 14,
  "30d": 30,
  "90d": 90,
} as const;

export const analyticsRangeSchema = z
  .enum(["7d", "14d", "30d", "90d"])
  .catch("30d");

export const analyticsQuerySchema = z.object({
  range: analyticsRangeSchema,
});

export type AnalyticsRange = z.infer<typeof analyticsRangeSchema>;
export type AnalyticsQueryParams = z.infer<typeof analyticsQuerySchema>;

function firstString(value: string | string[] | undefined): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }
  return undefined;
}

export function parseAnalyticsQueryParams(
  raw: Record<string, string | string[] | undefined> = {}
): AnalyticsQueryParams {
  return analyticsQuerySchema.parse({
    range: firstString(raw.range),
  });
}