import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

import { ROUTES } from "../../shared/routes";
import "../../styles/auth-split.css";
import mascot from "../../assets/pathwise-mascot.png";
import SkipLink from "./SkipLink";

interface AuthLayoutProps {
  title: string;
  lead: string;
  /** Show the "no account? sign up" / "have an account? sign in" line (login and register). */
  withTabs?: boolean;
  children: ReactNode;
}

/**
 * Split layout of the auth screens: a framed photo panel on the left (the
 * desk, with the PathWise motto over it) and the form on the right, all on the
 * same photo as the page background. Under 900px the photo panel is dropped and
 * the form card sits on the photo.
 */
const AuthLayout = ({
  title,
  lead,
  withTabs = false,
  children,
}: AuthLayoutProps) => {
  const { pathname } = useLocation();
  const onRegister = pathname === ROUTES.register;

  return (
    <>
      <SkipLink />
      <div className="as-shell">
        <div className="as-frame">
          <aside className="as-visual" aria-hidden="true">
            <p className="as-eyebrow">
              <span>Lộ trình của bạn</span>
            </p>
            <div className="as-motto">
              <p className="as-motto__title">
                Biết mình đang ở đâu. Biết nên học gì tiếp theo.
              </p>
              <p className="as-motto__lead">
                Quiz ngắn tìm kỹ năng bạn đã nắm, rồi xếp phần còn thiếu thành
                lộ trình theo tuần.
              </p>
            </div>
          </aside>
          <main id="main" className="as-panel" tabIndex={-1}>
            <header className="as-top">
              <span aria-hidden="true" />
              <Link
                className="as-logo"
                to={ROUTES.landing}
                aria-label="PathWise — trang chủ"
              >
                <img src={mascot} width={960} height={579} alt="" />
                <span aria-hidden="true">PathWise</span>
              </Link>
              <Link className="as-home" to={ROUTES.landing}>
                Về trang chủ
              </Link>
            </header>
            <div className="as-form">
              <div className="as-head">
                <h1 id="page-title" tabIndex={-1}>
                  {title}
                </h1>
                <p>{lead}</p>
              </div>
              {children}
            </div>
            <footer className="as-foot">
              {withTabs &&
                (onRegister ? (
                  <p>
                    Đã có tài khoản? <Link to={ROUTES.login}>Đăng nhập</Link>
                  </p>
                ) : (
                  <p>
                    Chưa có tài khoản? <Link to={ROUTES.register}>Đăng ký</Link>
                  </p>
                ))}
            </footer>
          </main>
        </div>
      </div>
    </>
  );
};

export default AuthLayout;
