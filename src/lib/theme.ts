export type Theme = "light" | "dark";

/** Kept in a cookie on each device, so the page arrives in the right colors with no flash. */
export const THEME_COOKIE = "ah_theme";

/** The browser bar around the app. */
export const THEME_BAR: Record<Theme, string> = { light: "#1f5e3b", dark: "#143d27" };
