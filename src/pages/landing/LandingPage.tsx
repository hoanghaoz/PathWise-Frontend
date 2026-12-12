import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { Link } from "react-router-dom";

import logo from "../../assets/pathwise-logo.png";
import ThemeScope from "../../components/layout/ThemeScope";
import ThemeToggle from "../../components/layout/ThemeToggle";
import { useTheme } from "../../hooks/useTheme";
import SkipLink from "../../components/layout/SkipLink";
import { useAuth } from "../../contexts/useAuth";
import { usePageTitle } from "../../hooks/usePageTitle";
import { ROUTES, homePathFor } from "../../shared/routes";
import "../../styles/landing.css";
import { FAQ, GRAPH_RULES, PRINCIPLES } from "./landingContent";
import LandingGraph from "./LandingGraph";
import LettersAssemble from "./LettersAssemble";
import QuizFrame from "./QuizFrame";
import RoadmapWindow from "./RoadmapWindow";

const NAV_LINKS: { id: string; label: string }[] = [
  { id: "danh-gia", label: "Quiz" },
  { id: "graph", label: "Skill graph" },
  { id: "nguyen-tac", label: "Nguyên tắc" },
  { id: "hoi-dap", label: "Hỏi đáp" },
];

const QUIZ_MENU: { id: string; label: string; hint: string }[] = [
  { id: "danh-gia", label: "Quiz đánh giá", hint: "Tối đa 2 câu mỗi kỹ năng" },
  { id: "graph", label: "Skill graph", hint: "Đã nắm, một phần, chưa nắm" },
  {
    id: "nguyen-tac",
    label: "Nguyên tắc",
    hint: "Thuật toán chọn, AI diễn giải",
  },
];

const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Scrolls to a section and focuses its heading. */
const scrollToSection = (id: string) => {
  const section = document.getElementById(id);
  if (!section) return;
  section.scrollIntoView({
    behavior: reducedMotion() ? "auto" : "smooth",
    block: "start",
  });
  section.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
};

const Arrow = () => (
  <svg className="pwl-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M1 6h8" />
    <path d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
);

/**
 * True once the hero's button has scrolled away and until the closing button
 * shows: the phone action bar must not repeat an action already on screen.
 */
const useActionBarVisible = () => {
  const heroRef = useRef<HTMLAnchorElement>(null);
  const closeRef = useRef<HTMLAnchorElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const seen = { hero: true, close: false };
    const update = () => setVisible(!seen.hero && !seen.close);
    const observe = (el: Element | null, key: keyof typeof seen) => {
      if (!el) return null;
      const io = new IntersectionObserver(([entry]) => {
        seen[key] = entry.isIntersecting;
        update();
      });
      io.observe(el);
      return io;
    };
    const observers = [
      observe(heroRef.current, "hero"),
      observe(closeRef.current, "close"),
    ];
    return () => observers.forEach((io) => io?.disconnect());
  }, []);

  return { heroRef, closeRef, visible };
};

const LandingPage = () => {
  usePageTitle("Lộ trình học IT cá nhân theo tuần");
  const { user } = useAuth();
  const enter = user ? homePathFor(user.role) : ROUTES.register;
  const cta = user ? "Mở lộ trình của tôi" : "Bắt đầu miễn phí";
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const { heroRef, closeRef, visible: barVisible } = useActionBarVisible();

  const go = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    setMenuOpen(false);
    scrollToSection(id);
  };

  return (
    <div className="pwl">
      <SkipLink />
      <ThemeScope />
      <header className="pwl-nav">
        <div className="pwl-wrap pwl-nav__bar">
          <Link
            className="pwl-brand"
            to={ROUTES.landing}
            aria-label="PathWise — trang chủ"
          >
            <img src={logo} width={256} height={256} alt="" />
            PathWise
          </Link>
          <nav className="pwl-nav__links" aria-label="Chính">
            <div className="pwl-nav__item">
              <a href="#danh-gia" onClick={go("danh-gia")}>
                Quiz
                <svg
                  className="pwl-chev"
                  viewBox="0 0 12 12"
                  aria-hidden="true"
                >
                  <path d="M3 4.5l3 3 3-3" />
                </svg>
              </a>
              <div className="pwl-menu">
                {QUIZ_MENU.map((item) => (
                  <a key={item.id} href={`#${item.id}`} onClick={go(item.id)}>
                    {item.label}
                    <span>{item.hint}</span>
                  </a>
                ))}
              </div>
            </div>
            {NAV_LINKS.slice(1).map((link) => (
              <div key={link.id} className="pwl-nav__item">
                <a href={`#${link.id}`} onClick={go(link.id)}>
                  {link.label}
                </a>
              </div>
            ))}
          </nav>
          <div className="pwl-nav__actions">
            <ThemeToggle />
            {!user && (
              <Link className="pwl-nav__login" to={ROUTES.login}>
                Đăng nhập
              </Link>
            )}
            <Link className="pwl-btn pwl-btn--primary" to={enter}>
              {user ? "Vào ứng dụng" : cta}
              <Arrow />
            </Link>
          </div>
          <button
            type="button"
            className="pwl-nav__toggle"
            aria-expanded={menuOpen}
            aria-controls="pwl-sheet"
            aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d={menuOpen ? "M3 3l12 12M15 3 3 15" : "M2 5h14M2 13h14"}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </button>
        </div>
        {menuOpen && (
          <div className="pwl-sheet" id="pwl-sheet">
            {NAV_LINKS.map((link) => (
              <a key={link.id} href={`#${link.id}`} onClick={go(link.id)}>
                {link.label}
              </a>
            ))}
            {!user && (
              <Link to={ROUTES.login} onClick={() => setMenuOpen(false)}>
                Đăng nhập
              </Link>
            )}
            <button
              type="button"
              className="pwl-sheet-theme"
              onClick={toggleTheme}
            >
              {theme === "dark" ? "Chế độ sáng" : "Chế độ tối"}
            </button>
            <Link
              className="pwl-btn pwl-btn--primary"
              to={enter}
              onClick={() => setMenuOpen(false)}
            >
              {user ? "Vào ứng dụng" : cta}
              <Arrow />
            </Link>
          </div>
        )}
      </header>

      <main id="main" tabIndex={-1}>
        <section
          className="pwl-hero"
          id="lo-trinh"
          aria-labelledby="page-title"
        >
          <div className="pwl-wrap pwl-hero__in">
            <div className="pwl-hero__text">
              <a className="pwl-pill" href="#danh-gia" onClick={go("danh-gia")}>
                <span>Quiz tối đa 30 câu</span>
                <span>Xem cách chấm</span>
              </a>
              <h1 id="page-title" tabIndex={-1}>
                Lộ trình học IT cá nhân theo tuần
              </h1>
              <p className="pwl-lead">
                Khai báo hướng học, deadline và số giờ rảnh mỗi tuần. Một quiz
                ngắn tìm kỹ năng bạn đã nắm, phần còn thiếu được xếp thành từng
                tuần theo đúng thứ tự tiên quyết.
              </p>
              <div className="pwl-actions">
                <Link
                  ref={heroRef}
                  className="pwl-btn pwl-btn--primary"
                  to={enter}
                >
                  {cta}
                  <Arrow />
                </Link>
                <a className="pwl-link" href="#graph" onClick={go("graph")}>
                  Xem skill graph
                  <Arrow />
                </a>
              </div>
            </div>
            <div className="pwl-hero__frame">
              <RoadmapWindow />
            </div>
          </div>
        </section>

        <section
          className="pwl-section"
          id="danh-gia"
          aria-labelledby="danh-gia-h"
        >
          <div className="pwl-wrap">
            <div className="pwl-split">
              <h2 id="danh-gia-h" tabIndex={-1}>
                Quiz biết bạn đã nắm gì
              </h2>
              <p className="pwl-lead pwl-lead--muted">
                Mỗi kỹ năng bắt đầu bằng câu độ khó 3. Đúng là đã nắm, sai thì
                thêm một câu dễ hơn. Chưa nắm kỹ năng nền thì các kỹ năng phụ
                thuộc được bỏ qua.
              </p>
            </div>
            <QuizFrame />
          </div>
        </section>

        <section className="pwl-section" id="graph" aria-labelledby="graph-h">
          <div className="pwl-wrap pwl-split pwl-split--graph">
            <div className="pwl-graph-text">
              <h2 id="graph-h" tabIndex={-1}>
                Kết quả hiện trên skill graph
              </h2>
              <p className="pwl-lead">
                Mỗi kỹ năng nhận một trạng thái và nằm đúng chỗ của nó trong
                chuỗi tiên quyết, nên bạn thấy vì sao mình học NestJS trước JWT.
              </p>
              <ul className="pwl-rules">
                {GRAPH_RULES.map(([status, rule]) => (
                  <li key={status}>
                    <b>{status}:</b> {rule}
                  </li>
                ))}
              </ul>
              <a className="pwl-link" href="#hoi-dap" onClick={go("hoi-dap")}>
                Đọc câu hỏi thường gặp
                <Arrow />
              </a>
            </div>
            <div className="pwl-graph-frame">
              <LandingGraph />
            </div>
          </div>
        </section>

        <section
          className="pwl-section pwl-principles"
          id="nguyen-tac"
          aria-label="Nguyên tắc"
        >
          <div className="pwl-wrap">
            <LettersAssemble id="nguyen-tac-h" text="AI không chọn kỹ năng" />
            <p className="pwl-lead pwl-lead--muted pwl-principles__lead">
              Thuật toán chọn kỹ năng, xếp thứ tự và chia tuần. AI chỉ viết lời
              giải thích cho từng tuần, và mọi kỹ năng, tài liệu trong lộ trình
              đều được đối chiếu với cơ sở dữ liệu.
            </p>
            <div className="pwl-rules3">
              {PRINCIPLES.map(([title, text]) => (
                <div key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          className="pwl-section"
          id="hoi-dap"
          aria-labelledby="hoi-dap-h"
        >
          <div className="pwl-wrap pwl-split pwl-split--faq">
            <h2 id="hoi-dap-h" tabIndex={-1}>
              Câu hỏi thường gặp
            </h2>
            <div className="pwl-faq">
              {FAQ.map(([question, answer]) => (
                <div key={question} className="pwl-faq__item">
                  <h3>{question}</h3>
                  <p>{answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="pwl-footer" id="contact" aria-labelledby="close-h">
        <div className="pwl-wrap pwl-footer__in">
          <div className="pwl-close">
            <h2 id="close-h">Bắt đầu lộ trình đầu tiên</h2>
            <p className="pwl-lead">
              Mỗi ngày tạo được 3 lộ trình; tạo lại không làm mất kỹ năng đã
              hoàn thành.
            </p>
            <Link
              ref={closeRef}
              className="pwl-btn pwl-btn--primary pwl-btn--xl"
              to={enter}
            >
              {cta}
              <Arrow />
            </Link>
          </div>
          <div className="pwl-links">
            <div className="pwl-links__grid">
              <div className="pwl-links__about">
                <span className="pwl-brand">
                  <img src={logo} width={256} height={256} alt="" />
                  PathWise
                </span>
                <p>Xếp kỹ năng IT còn thiếu thành lộ trình học theo tuần.</p>
              </div>
              <div>
                <h3>Sản phẩm</h3>
                <ul>
                  <li>
                    <a href="#danh-gia" onClick={go("danh-gia")}>
                      Quiz đánh giá
                    </a>
                  </li>
                  <li>
                    <a href="#graph" onClick={go("graph")}>
                      Skill graph
                    </a>
                  </li>
                  <li>
                    <a href="#lo-trinh" onClick={go("lo-trinh")}>
                      Lộ trình tuần
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h3>Tìm hiểu</h3>
                <ul>
                  <li>
                    <a href="#nguyen-tac" onClick={go("nguyen-tac")}>
                      Nguyên tắc
                    </a>
                  </li>
                  <li>
                    <a href="#hoi-dap" onClick={go("hoi-dap")}>
                      Hỏi đáp
                    </a>
                  </li>
                </ul>
              </div>
              {!user && (
                <div>
                  <h3>Tài khoản</h3>
                  <ul>
                    <li>
                      <Link to={ROUTES.login}>Đăng nhập</Link>
                    </li>
                    <li>
                      <Link to={ROUTES.register}>Đăng ký</Link>
                    </li>
                  </ul>
                </div>
              )}
            </div>
            <p className="pwl-legal">© 2026 PathWise · Đồ án 1</p>
          </div>
        </div>
      </footer>

      <nav
        className={barVisible ? "pwl-bar is-on" : "pwl-bar"}
        aria-label="Thao tác nhanh"
        inert={!barVisible}
      >
        <Link className="pwl-btn pwl-btn--primary" to={enter}>
          {cta}
        </Link>
      </nav>
    </div>
  );
};

export default LandingPage;
