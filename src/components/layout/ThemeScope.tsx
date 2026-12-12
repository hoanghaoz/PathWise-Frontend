import { useLayoutEffect } from "react";

import { useTheme } from "../../hooks/useTheme";

const LIGHT_BAR = "#F6F4EF";
const DARK_BAR = "#0F1713";

/**
 * Puts the saved theme on <html> while a logged-in screen is shown, and takes
 * it off again on leaving, so the landing and sign-in pages stay light.
 */
const ThemeScope = () => {
  const [theme] = useTheme();

  useLayoutEffect(() => {
    const root = document.documentElement;
    const bar = document.querySelector('meta[name="theme-color"]');
    if (theme === "dark") root.dataset.theme = "dark";
    else delete root.dataset.theme;
    bar?.setAttribute("content", theme === "dark" ? DARK_BAR : LIGHT_BAR);
    return () => {
      delete root.dataset.theme;
      bar?.setAttribute("content", LIGHT_BAR);
    };
  }, [theme]);

  return null;
};

export default ThemeScope;
