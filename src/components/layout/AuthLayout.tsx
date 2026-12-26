import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

import { ROUTES } from "../../shared/routes";
import "../../styles/auth-split.css";
import mascot from "../../assets/pathwise-mascot.png";
import SkipLink from "./SkipLink";
import ThemeScope from "./ThemeScope";
import ThemeToggle from "./ThemeToggle";

interface AuthLayoutProps {
  /** Omit both when the content brings its own heading (the code step). */
  title?: string;
  lead?: string;
  /** Show the "no account? sign up" / "have an account? sign in" line (login and register). */
  withTabs?: boolean;
  children: ReactNode;
}

// The desk photo (src/assets/auth-desk.webp), in its own pixels.
const PHOTO_W = 1774;
const PHOTO_H = 887;
// Column of the photo that sits in the gap between the pen cup and the clock
// on the monitor (the cup ends at x 218, the "1" starts at x 232).
const PHOTO_GAP_X = 225;
// Thickness of the white frame around the photo panel (as-frame padding).
const FRAME_RING = 8;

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
  const shellRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  // The photo is a fixed background shared by the page and the photo panel.
  // Scale and shift it so the middle of the white ring (the frame's left edge)
  // lands in the gap between the pen cup and the clock, and the frame never
  // cuts through either.
  useLayoutEffect(() => {
    const shell = shellRef.current;
    const frame = frameRef.current;
    if (!shell || !frame) return;
    const place = () => {
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const anchor = frame.getBoundingClientRect().left + FRAME_RING / 2;
      // Cover the viewport, and keep the anchor reachable without a gap.
      const scale = Math.max(
        vw / PHOTO_W,
        vh / PHOTO_H,
        anchor / PHOTO_GAP_X,
        (vw - anchor) / (PHOTO_W - PHOTO_GAP_X),
      );
      const w = PHOTO_W * scale;
      const h = PHOTO_H * scale;
      shell.style.setProperty("--as-bg-size", `100% 100%, ${w}px ${h}px`);
      shell.style.setProperty(
        "--as-bg-pos",
        `0 0, ${anchor - PHOTO_GAP_X * scale}px ${(vh - h) / 2}px`,
      );
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(frame);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  return (
    <>
      <SkipLink />
      <ThemeScope />
      <div className="as-shell" ref={shellRef}>
        <div className="as-frame" ref={frameRef}>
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
              <div className="as-right">
                <ThemeToggle />
                <Link className="as-home" to={ROUTES.landing}>
                  Về trang chủ
                </Link>
              </div>
            </header>
            <div className="as-form">
              {title && (
                <div className="as-head">
                  <h1 id="page-title" tabIndex={-1}>
                    {title}
                  </h1>
                  <p>{lead}</p>
                </div>
              )}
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
