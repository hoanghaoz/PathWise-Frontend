import { useEffect, useRef } from "react";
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
        <div className="rm-time-option">
          <h3 className="small strong">Tăng giờ học mỗi tuần</h3>
          <p>
            {minHoursPerWeek !== null
              ? `Tăng lên ít nhất ${minHoursPerWeek} giờ/tuần.`
              : "Ngay cả 60 giờ/tuần cũng chưa đủ, nên bạn cần lùi hạn hoàn thành hoặc bỏ bớt mục tiêu."}
          </p>
        </div>
        {reduceTargets.length > 0 && (
          <div className="rm-time-option">
            <h3 className="small strong">Hoặc bỏ bớt mục tiêu</h3>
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
          </div>
        )}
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
