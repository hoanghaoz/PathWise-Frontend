import { useTheme } from "../../hooks/useTheme";
import Icon from "../Icon";

/** Round sun/moon button for pages without the sidebar scene (landing, sign-in). */
const ThemeToggle = ({ className }: { className?: string }) => {
  const [theme, toggle] = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      className={className ? `theme-toggle ${className}` : "theme-toggle"}
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}
      title={dark ? "Chế độ sáng" : "Chế độ tối"}
    >
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
};

export default ThemeToggle;
