export type Theme = "light" | "dark";

export const THEME_COOKIE_NAME = "taskflow-theme";

export function parseTheme(value: string | undefined): Theme {
  return value === "dark" ? "dark" : "light";
}