import { useSyncExternalStore } from "react";

import { getTheme, setTheme, subscribeTheme } from "../shared/theme";
import type { Theme } from "../shared/theme";

/** Current theme and a switch for it. */
export function useTheme(): [Theme, () => void] {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getTheme,
    (): Theme => "light",
  );
  return [theme, () => setTheme(theme === "dark" ? "light" : "dark")];
}
