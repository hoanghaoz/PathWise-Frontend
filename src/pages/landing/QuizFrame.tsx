import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

import { cx } from "../../shared/cx";
import { QUIZ_QUESTION, QUIZ_ROWS, QUIZ_STATE_LABEL } from "./landingContent";

const COUNTS = {
  all: QUIZ_ROWS.length,
  done: QUIZ_ROWS.filter((row) => row.state === "done").length,
  asking: QUIZ_ROWS.filter((row) => row.state === "asking").length,
  waiting: QUIZ_ROWS.filter((row) => row.state === "waiting").length,
};

/** Renders `code` segments (between backticks) as <code>. */
const inline = (text: string): ReactNode[] =>
  text
    .split("`")
    .map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part));

const LETTERS = ["A", "B", "C", "D"];

/**
 * One window: the skill list of a running quiz beside the open question.
 * Scrolled into view once, the picked option highlights and the verdict
 * appears. Illustration, not API data.
 */
const QuizFrame = () => {
  const reduce = useReducedMotion();
  const play = {
    viewport: { once: true, amount: 0.6 },
  } as const;
  const fade = (delay: number) => ({
    initial: reduce ? (false as const) : { opacity: 0, y: 6 },
    whileInView: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.4 },
    ...play,
  });

  return (
    <div
      className="pwl-app"
      role="img"
      aria-label="Phiên quiz hướng Backend Web: danh sách kỹ năng với trạng thái, bên cạnh câu hỏi về Express đang được trả lời"
    >
      <div className="pwl-app__list" aria-hidden="true">
        <div className="pwl-app__bar">
          <span className="pwl-dots">
            <i />
            <i />
            <i />
          </span>
          <span>
            <b>Quiz đầu vào</b> · Backend Web
          </span>
          <span className="pwl-app__count">Câu 5 / 30</span>
        </div>
        <div className="pwl-app__body">
          <nav className="pwl-side">
            <span className="is-on">
              Tất cả <em>{COUNTS.all}</em>
            </span>
            <span>
              Đã nắm <em>{COUNTS.done}</em>
            </span>
            <span>
              Đang hỏi <em>{COUNTS.asking}</em>
            </span>
            <span>
              Chưa hỏi <em>{COUNTS.waiting}</em>
            </span>
          </nav>
          <ul className="pwl-rows">
            {QUIZ_ROWS.map((row) => (
              <li key={row.name} className="pwl-row">
                <span className="pwl-avatar">{row.initials}</span>
                <span className="pwl-row__who">{row.name}</span>
                <span className="pwl-row__sub">{row.detail}</span>
                <span className={cx("pwl-state", `is-${row.state}`)}>
                  {QUIZ_STATE_LABEL[row.state]}
                </span>
                <span className="pwl-row__asked">{row.asked}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="pwl-quiz" aria-hidden="true">
        <div className="pwl-quiz__meta">
          <b>{QUIZ_QUESTION.skill}</b>
          <span>Độ khó 3</span>
          <span>Câu 5</span>
        </div>
        <p className="pwl-quiz__q">{QUIZ_QUESTION.question}</p>
        <div className="pwl-opts">
          {QUIZ_QUESTION.options.map((option, i) => {
            const picked = i === QUIZ_QUESTION.pickedIndex;
            return (
              <div
                key={option}
                className={cx("pwl-opt", picked && "is-picked")}
              >
                <span className="pwl-opt__letter">
                  {picked && (
                    <motion.b
                      className="pwl-opt__fill"
                      initial={reduce ? false : { scale: 0 }}
                      whileInView={{ scale: 1 }}
                      transition={{ delay: 0.7, duration: 0.3 }}
                      {...play}
                    />
                  )}
                  <i>{LETTERS[i]}</i>
                </span>
                <span>{inline(option)}</span>
                {picked && (
                  <motion.span
                    className="pwl-opt__ring"
                    initial={reduce ? false : { opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ delay: 0.7, duration: 0.3 }}
                    {...play}
                  />
                )}
              </div>
            );
          })}
        </div>
        <motion.div className="pwl-verdict" {...fade(1.1)}>
          <b>Đúng</b>
          <span>Node.js &amp; Express: đã nắm, không hỏi thêm</span>
        </motion.div>
        <motion.div className="pwl-verdict pwl-verdict--next" {...fade(1.4)}>
          <span>Câu tiếp theo: Async trong Node.js, độ khó 3</span>
        </motion.div>
      </div>
    </div>
  );
};

export default QuizFrame;
