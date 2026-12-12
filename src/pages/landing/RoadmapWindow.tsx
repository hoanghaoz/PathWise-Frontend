import { motion, useReducedMotion } from "framer-motion";

import { cx } from "../../shared/cx";
import { ROADMAP_RESOURCES, ROADMAP_WEEKS } from "./landingContent";

const CURRENT_WEEK = 3;
const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * The hero's picture: an example roadmap for "Authentication & JWT". Week 3 is
 * open; once on load its item ticks, the progress bar fills and the "on time"
 * chip appears. Illustration, not API data.
 */
const RoadmapWindow = () => {
  const reduce = useReducedMotion();
  const at = (delay: number, duration = 0.45) =>
    reduce ? { duration: 0 } : { delay, duration, ease: EASE };

  return (
    <div
      className="pwl-win"
      role="img"
      aria-label="Lộ trình Backend Web 5 tuần, 38 giờ: tuần 3 học NestJS cơ bản 10 giờ với 3 tài liệu, người học đánh dấu hoàn thành và lộ trình đạt 58%, đúng hạn"
    >
      <div className="pwl-win__bar" aria-hidden="true">
        <span className="pwl-dots">
          <i />
          <i />
          <i />
        </span>
        <span>
          <b>Lộ trình Backend Web</b> · mục tiêu Authentication &amp; JWT
        </span>
        <span className="pwl-win__bar-end">10 giờ mỗi tuần</span>
      </div>
      <div className="pwl-win__body" aria-hidden="true">
        <div className="pwl-weeks">
          {ROADMAP_WEEKS.map((row) => (
            <div
              key={row.week}
              className={cx("pwl-week", row.week === CURRENT_WEEK && "is-on")}
            >
              <b>Tuần {row.week}</b>
              <em>{row.hours} giờ</em>
              <span>{row.topic}</span>
            </div>
          ))}
        </div>
        <div className="pwl-plan">
          <div className="pwl-plan__head">
            <b>Tuần {CURRENT_WEEK}</b>
            <span>Dựng API đầu tiên với Module, Controller và Provider</span>
          </div>
          <div className="pwl-item">
            <span className="pwl-box">
              <motion.span
                className="pwl-box__fill"
                initial={reduce ? false : { scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={at(0.9, 0.3)}
              />
              <svg viewBox="0 0 16 16" fill="none">
                <motion.path
                  d="m4 8.2 2.6 2.6L12 5.4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={at(1.05, 0.35)}
                />
              </svg>
            </span>
            <span className="pwl-item__name">
              NestJS cơ bản: Module, Controller, Provider
            </span>
            <span className="pwl-item__hours">10 giờ</span>
            <span className="pwl-res">
              {ROADMAP_RESOURCES.map((res) => (
                <span key={res.label}>
                  {res.label} <i>{res.meta}</i>
                </span>
              ))}
            </span>
          </div>
          <div className="pwl-track">
            <motion.i
              initial={reduce ? false : { width: "0%" }}
              animate={{ width: "58%" }}
              transition={at(1.3, 0.9)}
            />
          </div>
          <motion.div
            className="pwl-result"
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={at(2.0)}
          >
            <span className="pwl-chip">Đúng hạn</span>
            <span>3 trên 5 kỹ năng · 22 trên 38 giờ</span>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default RoadmapWindow;
