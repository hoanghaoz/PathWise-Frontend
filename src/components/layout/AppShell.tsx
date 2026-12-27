import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../contexts/useAuth";
import { useToast } from "../../contexts/useToast";
import { useTheme } from "../../hooks/useTheme";
import { cx } from "../../shared/cx";
import { ROUTES, homePathFor } from "../../shared/routes";
import Brand from "../Brand";
import Icon from "../Icon";
import type { IconName } from "../Icon";
import SideLandscape from "./SideLandscape";
import SkipLink from "./SkipLink";
import ThemeScope from "./ThemeScope";

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
}

const USER_NAV: NavItem[] = [
  { to: ROUTES.roadmap, label: "Lộ trình học", icon: "route" },
  { to: ROUTES.result, label: "Sơ đồ học tập", icon: "graph" },
  { to: ROUTES.progress, label: "Tiến độ", icon: "chart" },
  { to: ROUTES.community, label: "Hỏi đáp", icon: "info" },
  { to: ROUTES.profile, label: "Hồ sơ", icon: "user" },
];

const ADMIN_NAV: NavItem[] = [
  { to: ROUTES.adminDirections, label: "Hướng học", icon: "compass" },
  { to: ROUTES.adminSkills, label: "Kỹ năng", icon: "list" },
  { to: ROUTES.adminGraph, label: "Skill graph", icon: "graph" },
  { to: ROUTES.adminContent, label: "Tài liệu & câu hỏi", icon: "layers" },
  { to: ROUTES.adminStats, label: "Thống kê", icon: "chart" },
  { to: ROUTES.adminExercises, label: "Bài tập", icon: "play" },
  { to: ROUTES.adminQuestions, label: "Câu hỏi đầu vào", icon: "list" },
  { to: ROUTES.adminCommunity, label: "Hỏi đáp", icon: "info" },
  { to: ROUTES.adminUsers, label: "Người dùng", icon: "user" },
];

/**
 * Logged-in layout: a sidebar with the logo, the screens and the account, and
 * a main area that takes the whole rest of the window. Under 900px the sidebar
 * becomes a top bar with the screens as a scrolling row of tabs.
 */
const AppShell = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [theme, toggleTheme] = useTheme();

  if (!user) return null; // RequireAuth renders this only with a user
  const admin = user.role === "ADMIN";
  const nav = admin ? ADMIN_NAV : USER_NAV;

  const onLogout = async () => {
    await logout();
    showToast("Đã đăng xuất.");
    navigate(ROUTES.landing);
  };

  const links = (className: string) =>
    nav.map((item) => (
      <NavLink key={item.to} className={className} to={item.to}>
        <Icon name={item.icon} />
        <span>{item.label}</span>
      </NavLink>
    ));

  const logoutButton = (
    <button
      type="button"
      className="icon-btn"
      onClick={onLogout}
      aria-label={`Đăng xuất (${user.email})`}
      title="Đăng xuất"
    >
      <Icon name="logout" />
    </button>
  );
  const avatar = (
    <span className="avatar" aria-hidden="true">
      {user.username.charAt(0).toUpperCase()}
    </span>
  );

  return (
    <>
      <SkipLink />
      <ThemeScope />
      <div className={cx("dsh", admin && "dsh-admin")}>
        <aside className="dsh-side">
          <Brand to={homePathFor(user.role)} admin={admin} />
          <nav className="dsh-nav" aria-label="Điều hướng chính">
            {links("dsh-link")}
          </nav>
          <div className="dsh-foot">
            <SideLandscape theme={theme} onToggle={toggleTheme} />
            {!admin && (
              <p className="dsh-cheer">
                <strong>Cố lên nhé!</strong>
              </p>
            )}
            <div className="dsh-user">
              {avatar}
              <span className="dsh-user-text">
                <strong className="od-truncate">{user.username}</strong>
              </span>
              {logoutButton}
            </div>
          </div>
        </aside>

        <div className="dsh-body">
          <header className="dsh-mobile">
            <div className="dsh-mobile-bar">
              <Brand to={homePathFor(user.role)} admin={admin} />
              <span className="dsh-mobile-user">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={toggleTheme}
                  aria-pressed={theme === "dark"}
                  aria-label={
                    theme === "dark"
                      ? "Chuyển sang chế độ sáng"
                      : "Chuyển sang chế độ tối"
                  }
                >
                  <Icon name={theme === "dark" ? "sun" : "moon"} />
                </button>
                {avatar}
                {logoutButton}
              </span>
            </div>
            <nav className="dsh-tabs" aria-label="Điều hướng chính">
              {links("dsh-tab")}
            </nav>
          </header>
          <main id="main" tabIndex={-1} className="dsh-main">
            <div key={pathname} className="route-enter">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </>
  );
};

export default AppShell;
