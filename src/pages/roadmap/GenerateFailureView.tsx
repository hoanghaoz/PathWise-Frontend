import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import Icon from "../../components/Icon";
import { cx } from "../../shared/cx";
import { ROUTES } from "../../shared/routes";
import type { InsufficientTimeDetails } from "../../types/roadmapTypes";
import type { GenerateFailure } from "./generateFailure";
import { formatMinutes } from "./roadmapFormat";

interface Props {
  failure: GenerateFailure;
  /** A roadmap is already shown; it stays ACTIVE whatever happened here. */
  hasRoadmap: boolean;
  onRetry: () => void;
  onDismiss: () => void;
}

/** Moves focus to the panel's heading when it appears, so it is announced. */
function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}

const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);

const weeksText = (weeks: number) =>
  weeks < 1 ? "chưa đến một tuần" : `${weeks} tuần`;

/** 422 INSUFFICIENT_TIME: what is missing and how to make it fit. */
function InsufficientTimePanel({
  details,
  hasRoadmap,
  onDismiss,
}: {
  details: InsufficientTimeDetails;
  hasRoadmap: boolean;
  onDismiss: () => void;
}) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const { minHoursPerWeek, reduceTargets } = details.suggestions;

  // Hours advice only when some number of hours would fit, dropping targets
  // only when the backend named some; moving the deadline is always possible
  // and leads when nothing else can help.
  const options: { key: string; title: string; body: ReactNode }[] = [];
  if (minHoursPerWeek !== null) {
    options.push({
      key: "hours",
      title: "Tăng giờ học mỗi tuần",
      body: <p>Tăng lên ít nhất {minHoursPerWeek} giờ/tuần.</p>,
    });
  }
  if (reduceTargets.length > 0) {
    options.push({
      key: "reduce",
      title: "Bỏ bớt mục tiêu",
      body: (
        <>
          <p>Bỏ lần lượt các mục tiêu sau, cho đến khi vừa:</p>
          <ul className="rm-reduce list-reset">
            {reduceTargets.map((target) => (
              <li key={target.publicId}>
                <span className="strong">{target.name}</span>
                <span className="small muted">
                  bớt khoảng {formatMinutes(target.savedMinutes)}
                </span>
              </li>
            ))}
          </ul>
        </>
      ),
    });
  }
  options.push({
    key: "deadline",
    title: "Lùi hạn hoàn thành",
    body: (
      <p>
        {minHoursPerWeek === null
          ? "Ngay cả 60 giờ/tuần cũng chưa đủ cho hạn hiện tại, nên bạn có thể lùi hạn hoàn thành để có thêm tuần học."
          : "Dời hạn hoàn thành ra xa hơn trong hồ sơ học tập để có thêm tuần học."}
      </p>
    ),
  });

  return (
    <section className="card card-pad rm-time" aria-labelledby="rm-time-title">
      <div className="rm-time-head">
        <span className="rm-time-icon" aria-hidden="true">
          <Icon name="alert" />
        </span>
        <h2 id="rm-time-title" className="h3" tabIndex={-1} ref={headingRef}>
          Chưa đủ thời gian
        </h2>
      </div>
      <p>
        Với số giờ học mỗi tuần hiện tại, các kỹ năng mục tiêu cần khoảng{" "}
        <strong>{weeksText(details.requiredWeeks)}</strong>, nhưng từ nay đến
        hạn hoàn thành bạn chỉ còn{" "}
        <strong>{weeksText(details.availableWeeks)}</strong>.
      </p>
      <p className="small muted">
        Chưa có gì được lưu và lượt này không bị tính vào số lượt hôm nay.
        {hasRoadmap ? " Lộ trình hiện tại của bạn vẫn giữ nguyên." : ""}
      </p>

      <div className="rm-time-options">
        {options.map((option, index) => (
          <div key={option.key} className="rm-time-option">
            <h3 className="small strong">
              {index > 0 ? `Hoặc ${lowerFirst(option.title)}` : option.title}
            </h3>
            {option.body}
          </div>
        ))}
      </div>

      <div className="od-cluster">
        <Link to={ROUTES.profile} className="btn btn-primary">
          Chỉnh hồ sơ học tập
        </Link>
        <button type="button" className="btn btn-ghost" onClick={onDismiss}>
          {hasRoadmap ? "Đóng" : "Quay lại"}
        </button>
      </div>
    </section>
  );
}

const TONE_CLASS = {
  info: "",
  warn: "alert-warn",
  danger: "alert-danger",
} as const;

/** Every other reason generation did not give a roadmap. */
function GenerateErrorAlert({
  failure,
  onRetry,
  onDismiss,
}: {
  failure: Extract<GenerateFailure, { kind: "message" }>;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const titleRef = useFocusOnMount<HTMLSpanElement>();
  return (
    <div
      className={cx("alert rm-alert", TONE_CLASS[failure.tone])}
      role={failure.tone === "info" ? "status" : "alert"}
    >
      <Icon name={failure.tone === "info" ? "info" : "alert"} />
      <div className="alert-body">
        <span className="alert-title" tabIndex={-1} ref={titleRef}>
          {failure.title}
        </span>
        <p>{failure.message}</p>
        <div className="od-cluster">
          {failure.link && (
            <Link to={failure.link.to} className="btn btn-secondary btn-sm">
              {failure.link.label}
            </Link>
          )}
          {failure.canRetry && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRetry}
            >
              Thử lại
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onDismiss}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export function GenerateFailureView({
  failure,
  hasRoadmap,
  onRetry,
  onDismiss,
}: Props) {
  if (failure.kind === "time") {
    return (
      <InsufficientTimePanel
        details={failure.details}
        hasRoadmap={hasRoadmap}
        onDismiss={onDismiss}
      />
    );
  }
  return (
    <GenerateErrorAlert
      failure={failure}
      onRetry={onRetry}
      onDismiss={onDismiss}
    />
  );
}
