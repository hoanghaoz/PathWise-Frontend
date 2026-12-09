import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";

import { cx } from "../../shared/cx";
import { ROUTES } from "../../shared/routes";
import { AuthMapPanel, AuthRouteStrip } from "../auth/AuthMapPanel";
import type { AuthJourney } from "../auth/AuthMapPanel";
import Brand from "../Brand";
import { CompanionNote } from "../journey/CompanionNote";
import Mascot from "../Mascot";
import SkipLink from "./SkipLink";

interface AuthLayoutProps {
  title: string;
  lead: string;
  /** Short companion line; the bear then speaks it from a bubble. */
  note?: string;
  /** Show the "Đăng nhập | Đăng ký" tabs (login and register pages). */
  withTabs?: boolean;
  /**
   * Login/register: show the journey map beside the card (>= 960px) or a
   * route strip above it. The bear and `note` then move to the map.
   */
  journey?: AuthJourney;
  children: ReactNode;
}

/**
 * Focused layout of the design's /auth screen: top bar + centered card with
 * the bear. With `journey`, the card sits beside a journey map instead.
 */
const AuthLayout = ({
  title,
  lead,
  note,
  withTabs = false,
  journey,
  children,
}: AuthLayoutProps) => (
  <>
    <SkipLink />
    <div className="auth-wrap">
      <header className="focus-bar">
        <Brand to={ROUTES.landing} />
        <Link className="btn btn-ghost btn-sm" to={ROUTES.landing}>
          Về trang chủ
        </Link>
      </header>
      <main
        id="main"
        className={cx("auth-body", journey && "auth-body--map")}
        tabIndex={-1}
      >
        {journey && <AuthRouteStrip journey={journey} />}
        <div className="card auth-card">
          {journey ? null : note ? (
            <CompanionNote>{note}</CompanionNote>
          ) : (
            <Mascot className="auth-mascot" />
          )}
          <div className="od-stack">
            <h1 id="page-title" tabIndex={-1} className="h-auth">
              {title}
            </h1>
            <p className="muted">{lead}</p>
          </div>
          {withTabs && (
            <nav className="tabs" aria-label="Chọn chế độ">
              <NavLink className="tab" to={ROUTES.login}>
                Đăng nhập
              </NavLink>
              <NavLink className="tab" to={ROUTES.register}>
                Đăng ký
              </NavLink>
            </nav>
          )}
          {children}
        </div>
        {journey && <AuthMapPanel journey={journey} note={note} />}
      </main>
    </div>
  </>
);

export default AuthLayout;
