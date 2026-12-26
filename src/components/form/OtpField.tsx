/**
 * Sigil — Animated OTP Input (Verification Code), a free piece by Code and Chill.
 * Full version: https://codeandchill.store/components/sigil?utm_source=21st&utm_medium=code
 */

import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  ClipboardEvent,
  FormEvent,
  KeyboardEvent,
  ReactNode,
  Ref,
} from "react";

import "../../styles/otp.css";

/* A one-time-code field that seals itself. One phase drives the whole look
   (data-state on the section):
     idle → filling → checking → ok   (a wrong code goes to error, a failed
   request to failed, and both go back to filling). The code is checked by the
   server through `onVerify`; this component never compares it. */

type Phase = "idle" | "filling" | "checking" | "ok" | "error" | "failed";

/**
 * `wrong`: the server rejected the code. `failed`: it could not be checked
 * (offline, rate limit, server error), so the digits are kept.
 */
export type OtpCheck =
  { ok: true } | { ok: false; reason: "wrong" | "failed"; message: string };

export interface OtpFieldHandle {
  /** Clear the cells and focus the first one, e.g. after a new code is sent. */
  reset: () => void;
}

interface OtpFieldProps {
  ref?: Ref<OtpFieldHandle>;
  title: string;
  okTitle: string;
  /** Line under the title, e.g. where the code was sent. */
  description: ReactNode;
  okText: string;
  onVerify: (code: string) => Promise<OtpCheck>;
  /** Called once the confirmation seal has been drawn. */
  onVerified: () => void;
  /** Under the cells: resend button, hints. */
  footer?: ReactNode;
}

interface DigitAnim {
  i: number;
  prev: string;
  next: string;
  delay: number;
}

const LENGTH = 6;
/** Long enough for the seal (ends at ~1.5s) before moving on. */
const SEAL_MS = 1700;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const subscribeMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;

const emptyCode = () => Array.from({ length: LENGTH }, () => "");

const OtpField = ({
  ref,
  title,
  okTitle,
  description,
  okText,
  onVerify,
  onVerified,
  footer,
}: OtpFieldProps) => {
  const n = LENGTH;
  const uid = useId();
  const reduced = useSyncExternalStore(subscribeMotion, prefersReducedMotion);

  const [vals, setVals] = useState<string[]>(emptyCode);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [focused, setFocused] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState("");

  const valsRef = useRef(vals);
  const phaseRef = useRef<Phase>("idle");
  const pending = useRef<DigitAnim[]>([]);
  const running = useRef<Animation[]>([]);
  const timers = useRef<number[]>([]);
  // Bumped on reset and unmount so that a late answer is ignored.
  const generation = useRef(0);
  const redirecting = useRef(false);

  const rowRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const cellRefs = useRef<(HTMLLabelElement | null)[]>([]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const winRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const digitRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const flashRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sparkRefs = useRef<(SVGSVGElement | null)[]>([]);
  const arcRefs = useRef<(SVGRectElement | null)[]>([]);
  const sealSvgRef = useRef<SVGSVGElement>(null);
  const sealRingRef = useRef<SVGRectElement>(null);
  const sealCheckRef = useRef<SVGPathElement>(null);
  const sealPulseRef = useRef<HTMLSpanElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const play = useCallback(
    (
      el: Element | null,
      frames: Keyframe[],
      opts: KeyframeAnimationOptions,
    ) => {
      if (el) running.current.push(el.animate(frames, opts));
    },
    [],
  );

  const say = useCallback((text: string) => {
    setStatus("");
    requestAnimationFrame(() => setStatus(text));
  }, []);

  /* ---------- the value ---------- */

  const commit = useCallback((next: string[], anims: DigitAnim[]) => {
    valsRef.current = next;
    pending.current.push(...anims);
    setVals(next);
  }, []);

  const firstEmpty = () => {
    const i = valsRef.current.findIndex((v) => !v);
    return i === -1 ? n - 1 : i;
  };

  const focusCell = useCallback(
    (i: number) => {
      const el = inputRefs.current[Math.max(0, Math.min(n - 1, i))];
      if (!el) return;
      el.focus({ preventScroll: true });
      el.select();
    },
    [n],
  );

  useEffect(() => focusCell(0), [focusCell]);

  /* Digit animations run after React has written the new glyph. */
  useLayoutEffect(() => {
    const list = pending.current;
    pending.current = [];
    if (reduced) return;
    for (const { i, prev, next, delay } of list) {
      const win = winRefs.current[i];
      const digit = digitRefs.current[i];
      if (prev && win && digit) {
        // the outgoing glyph drops out on its own throwaway node
        const ghost = digit.cloneNode(false) as HTMLSpanElement;
        ghost.textContent = prev;
        ghost.setAttribute("data-ghost", "");
        win.appendChild(ghost);
        const out = ghost.animate(
          [
            { transform: "translateY(0)", opacity: 1 },
            { transform: "translateY(26%)", opacity: 0 },
          ],
          {
            duration: 280,
            delay,
            easing: "cubic-bezier(0.4, 0, 1, 1)",
            fill: "backwards",
          },
        );
        const drop = () => ghost.remove();
        out.finished.then(drop, drop);
      }
      if (!next) continue;
      // the glyph drops in from the top and settles, no overshoot
      play(
        digit,
        [
          { transform: "translateY(-30%)", opacity: 0 },
          { transform: "translateY(0)", opacity: 1 },
        ],
        { duration: 440, delay, easing: EASE, fill: "backwards" },
      );
      // the charge runs once round the border
      play(
        arcRefs.current[i],
        [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
        { duration: 720, delay, easing: "cubic-bezier(0.35, 0, 0.15, 1)" },
      );
      play(
        sparkRefs.current[i],
        [
          { opacity: 0, offset: 0 },
          { opacity: 1, offset: 0.12 },
          { opacity: 1, offset: 0.72 },
          { opacity: 0, offset: 1 },
        ],
        { duration: 760, delay, easing: "linear" },
      );
      // and leaves a soft afterglow
      play(
        flashRefs.current[i],
        [
          { transform: "scale(0.92)", opacity: 0 },
          { transform: "scale(1.02)", opacity: 0.7, offset: 0.5 },
          { transform: "scale(1.16)", opacity: 0 },
        ],
        { duration: 900, delay: delay + 120, easing: EASE },
      );
    }
  }, [vals, reduced, play]);

  /* ---------- the ring that travels between cells ---------- */

  const placeCursor = useCallback(
    (i: number, glide: boolean) => {
      const cur = cursorRef.current;
      const cell = cellRefs.current[i];
      if (!cur || !cell || !cell.offsetWidth) return;
      cur.style.width = `${cell.offsetWidth}px`;
      cur.style.height = `${cell.offsetHeight}px`;
      const to = `translate3d(${cell.offsetLeft}px, ${cell.offsetTop}px, 0)`;
      if (glide) {
        cur.style.transform = to;
      } else {
        cur.style.transition = "none";
        cur.style.transform = to;
        void cur.offsetWidth;
        cur.style.transition = "";
      }
      cur.setAttribute("data-moving", "");
      window.setTimeout(
        () => cur.removeAttribute("data-moving"),
        glide && !reduced ? 420 : 0,
      );
    },
    [reduced],
  );

  useEffect(() => {
    if (focused === null) return;
    const onResize = () => placeCursor(focused, false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [focused, placeCursor]);

  /* ---------- verify ---------- */

  const check = useCallback(
    (entered: string) => {
      setPhase("checking");
      say("Đang kiểm tra mã.");
      const run = generation.current;
      const settle = (result: OtpCheck) => {
        if (run !== generation.current) return;
        if (result.ok) {
          setPhase("ok");
          say(okText);
          later(onVerified, reduced ? 400 : SEAL_MS);
          return;
        }
        setMessage(result.message);
        setPhase(result.reason === "wrong" ? "error" : "failed");
        say(result.message);
      };
      onVerify(entered).then(settle, () =>
        settle({
          ok: false,
          reason: "failed",
          message: "Chưa kiểm tra được mã. Thử lại.",
        }),
      );
    },
    [later, okText, onVerified, onVerify, reduced, say, setPhase],
  );

  const maybeSubmit = () => {
    // a short settle so the last digit lands before the row is taken away
    later(
      () => {
        const p = phaseRef.current;
        if (
          valsRef.current.every(Boolean) &&
          p !== "checking" &&
          p !== "ok" &&
          p !== "error" &&
          p !== "failed"
        )
          check(valsRef.current.join(""));
      },
      reduced ? 0 : 320,
    );
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const p = phaseRef.current;
    if (p === "checking" || p === "ok") return;
    if (!valsRef.current.every(Boolean)) {
      focusCell(firstEmpty());
      return;
    }
    check(valsRef.current.join(""));
  };

  /* After an outcome, focus follows it. */
  useEffect(() => {
    if (phase === "failed") retryRef.current?.focus({ preventScroll: true });
    if (phase === "error") focusCell(0);
  }, [phase, focusCell]);

  /* The seal: the cells fly together and fuse into one verified mark. */
  useEffect(() => {
    if (phase !== "ok" || reduced) return;
    const row = rowRef.current;
    if (!row) return;
    const box = row.getBoundingClientRect();
    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;
    const mid = (n - 1) / 2;
    cellRefs.current.slice(0, n).forEach((cell, i) => {
      if (!cell) return;
      const r = cell.getBoundingClientRect();
      const dx = centerX - (r.left + r.width / 2);
      const dy = centerY - (r.top + r.height / 2);
      play(
        cell,
        [
          { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.34)`,
            opacity: 0,
          },
        ],
        {
          duration: 640,
          delay: (mid - Math.abs(i - mid)) * 70,
          easing: "cubic-bezier(0.7, 0, 0.3, 1)",
          fill: "forwards",
        },
      );
    });
    play(
      sealSvgRef.current,
      [
        { transform: "scale(0.4)", opacity: 0 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 720, delay: 460, easing: EASE, fill: "both" },
    );
    play(
      sealRingRef.current,
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      {
        duration: 700,
        delay: 520,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        fill: "both",
      },
    );
    play(
      sealCheckRef.current,
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { duration: 420, delay: 1060, easing: EASE, fill: "both" },
    );
    play(
      sealPulseRef.current,
      [
        { transform: "scale(0.86)", opacity: 0.8 },
        { transform: "scale(2.1)", opacity: 0 },
      ],
      { duration: 1250, delay: 1120, easing: EASE },
    );
  }, [phase, reduced, n, play]);

  /* Stop timers and animations, and drop any answer still on its way. */
  const cancelAll = useCallback(() => {
    generation.current += 1;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    running.current.forEach((a) => a.cancel());
    running.current = [];
  }, []);

  useEffect(() => cancelAll, [cancelAll]);

  useImperativeHandle(
    ref,
    () => ({
      reset: () => {
        if (phaseRef.current === "ok") return;
        cancelAll();
        pending.current = [];
        commit(emptyCode(), []);
        setPhase("idle");
        setStatus("");
        requestAnimationFrame(() => focusCell(0));
      },
    }),
    [cancelAll, commit, focusCell, setPhase],
  );

  /* ---------- typing ---------- */

  /* Typing over a wrong code starts again from an empty row. */
  const leaveError = () => {
    if (phaseRef.current !== "error") return false;
    commit(emptyCode(), []);
    setPhase("filling");
    return true;
  };

  const distribute = (str: string, from: number) => {
    const chars = str.slice(0, n).split("");
    const start = chars.length >= n ? 0 : from;
    const next = [...valsRef.current];
    const anims: DigitAnim[] = [];
    let i = start;
    for (const ch of chars) {
      if (i >= n) break;
      anims.push({ i, prev: next[i], next: ch, delay: (i - start) * 62 });
      next[i] = ch;
      i += 1;
    }
    commit(next, anims);
    setPhase("filling");
    focusCell(Math.min(i, n - 1));
    maybeSubmit();
  };

  const clearAt = (i: number) => {
    const old = valsRef.current[i];
    if (!old) return;
    commit(
      valsRef.current.map((v, k) => (k === i ? "" : v)),
      [{ i, prev: old, next: "", delay: 0 }],
    );
  };

  const onChange = (i: number, raw: string) => {
    const wasError = leaveError();
    const old = wasError ? "" : valsRef.current[i];
    const typed = raw.replace(/\D/g, "");
    if (!typed) {
      if (old) clearAt(i);
      return;
    }
    let ch = typed;
    if (old && typed.length === old.length + 1)
      ch = typed.startsWith(old) ? typed.slice(old.length) : typed.slice(0, 1);
    if (ch.length > 1) {
      distribute(ch, wasError ? 0 : i);
      return;
    }
    const at = wasError ? 0 : i;
    const next = valsRef.current.map((v, k) => (k === at ? ch : v));
    commit(next, [{ i: at, prev: wasError ? "" : old, next: ch, delay: 0 }]);
    setPhase("filling");
    if (at < n - 1) {
      // move on to the next empty cell, or the next cell when the row is full
      const after = next.findIndex((v, k) => k > at && !v);
      const before = next.findIndex((v) => !v);
      focusCell(after !== -1 ? after : before !== -1 ? before : at + 1);
    }
    maybeSubmit();
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case "Backspace":
        e.preventDefault();
        if (leaveError()) {
          focusCell(0);
          return;
        }
        if (valsRef.current[i]) clearAt(i);
        else if (i > 0) {
          clearAt(i - 1);
          focusCell(i - 1);
        }
        setPhase("filling");
        break;
      case "Delete":
        e.preventDefault();
        if (leaveError()) {
          focusCell(0);
          return;
        }
        clearAt(i);
        break;
      case "ArrowLeft":
        e.preventDefault();
        focusCell(i - 1);
        break;
      case "ArrowRight":
        e.preventDefault();
        focusCell(i + 1);
        break;
      case "Home":
        e.preventDefault();
        focusCell(0);
        break;
      case "End":
        e.preventDefault();
        focusCell(firstEmpty());
        break;
      default:
        // Retyping the selected digit changes nothing, so no `onChange`: move
        // on to the next cell here.
        if (e.key === valsRef.current[i] && phaseRef.current !== "error") {
          const input = e.currentTarget;
          if (input.selectionStart === 0 && input.selectionEnd === 1) {
            e.preventDefault();
            focusCell(i + 1);
          }
        }
        break;
    }
  };

  const onPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    const only = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!only) return;
    e.preventDefault();
    const wasError = leaveError();
    distribute(only, wasError ? 0 : i);
  };

  /* Clicking into the middle of a half-typed code lands where the next digit
     goes. */
  const onFocus = (i: number) => {
    inputRefs.current[i]?.select();
    const target = firstEmpty();
    let landed = i;
    if (!redirecting.current && !valsRef.current.every(Boolean) && i > target) {
      redirecting.current = true;
      focusCell(target);
      requestAnimationFrame(() => {
        redirecting.current = false;
      });
      landed = target;
    }
    placeCursor(landed, focused !== null);
    setFocused(landed);
  };

  const onBlur = () => {
    window.setTimeout(() => {
      if (!rowRef.current?.contains(document.activeElement)) setFocused(null);
    }, 0);
  };

  const busy = phase === "checking" || phase === "ok";
  const titleId = "page-title";
  const errId = `${uid}-err`;

  return (
    <section
      className="sg"
      data-state={phase}
      data-reduced={reduced ? "" : undefined}
      aria-label="Mã xác minh"
    >
      <span className="sg-flood" aria-hidden="true" />

      <form className="sg-form" onSubmit={onSubmit} noValidate>
        <h1 className="sg-title" id={titleId} tabIndex={-1}>
          <span className="sg-swap sg-swap--idle" aria-hidden={phase === "ok"}>
            {title}
          </span>
          <span className="sg-swap sg-swap--ok" aria-hidden={phase !== "ok"}>
            {okTitle}
          </span>
        </h1>
        <p className="sg-sub">
          <span className="sg-swap sg-swap--idle" aria-hidden={phase === "ok"}>
            {description}
          </span>
          <span className="sg-swap sg-swap--ok" aria-hidden={phase !== "ok"}>
            {okText}
          </span>
        </p>

        <div className="sg-wrap">
          <div
            ref={rowRef}
            className="sg-row"
            role="group"
            aria-labelledby={titleId}
            aria-describedby={errId}
          >
            <span
              ref={cursorRef}
              className="sg-cursor"
              data-on={focused !== null && !busy ? "" : undefined}
              data-digit={focused !== null && vals[focused] ? "" : undefined}
              aria-hidden="true"
            />
            {vals.map((v, i) => (
              <label
                key={i}
                ref={(el) => {
                  cellRefs.current[i] = el;
                }}
                className="sg-cell"
                data-filled={v ? "" : undefined}
              >
                <span className="sr-only">
                  Số {i + 1} trên {n}
                </span>
                <input
                  ref={(el) => {
                    inputRefs.current[i] = el;
                  }}
                  className="sg-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={n}
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  enterKeyHint="done"
                  // The visible digit is `.sg-digit`. After an error the input
                  // is emptied, so retyping the same digit still fires a change.
                  value={phase === "error" ? "" : v}
                  disabled={busy}
                  aria-invalid={phase === "error" ? true : undefined}
                  onChange={(e) => onChange(i, e.target.value)}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  onPaste={(e) => onPaste(i, e)}
                  onFocus={() => onFocus(i)}
                  onBlur={onBlur}
                />
                <span
                  ref={(el) => {
                    winRefs.current[i] = el;
                  }}
                  className="sg-win"
                  aria-hidden="true"
                >
                  <span
                    ref={(el) => {
                      digitRefs.current[i] = el;
                    }}
                    className="sg-digit"
                  >
                    {v}
                  </span>
                </span>
                <span
                  ref={(el) => {
                    flashRefs.current[i] = el;
                  }}
                  className="sg-flash"
                  aria-hidden="true"
                />
                <svg
                  ref={(el) => {
                    sparkRefs.current[i] = el;
                  }}
                  className="sg-spark"
                  viewBox="0 0 60 70"
                  aria-hidden="true"
                  focusable="false"
                >
                  <rect
                    ref={(el) => {
                      arcRefs.current[i] = el;
                    }}
                    className="sg-arc"
                    x="0.9"
                    y="0.9"
                    width="58.2"
                    height="68.2"
                    rx="10"
                    pathLength={1}
                    strokeLinecap="round"
                  />
                </svg>
              </label>
            ))}
          </div>

          <span className="sg-scan" aria-hidden="true" />

          <div className="sg-seal" aria-hidden="true">
            <span ref={sealPulseRef} className="sg-pulse" />
            <svg
              ref={sealSvgRef}
              className="sg-seal-svg"
              viewBox="0 0 64 64"
              fill="none"
              focusable="false"
            >
              <rect
                className="sg-plate"
                x="5"
                y="5"
                width="54"
                height="54"
                rx="12"
              />
              <rect
                ref={sealRingRef}
                className="sg-ring"
                x="5"
                y="5"
                width="54"
                height="54"
                rx="12"
                pathLength={1}
                strokeLinecap="round"
              />
              <path
                ref={sealCheckRef}
                className="sg-check"
                d="M20 33 L28.5 41.5 L45 23.5"
                pathLength={1}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        <p className="sg-err" id={errId}>
          {phase === "error" || phase === "failed" ? message : ""}
        </p>

        {phase === "failed" && (
          <button
            ref={retryRef}
            type="submit"
            className="btn btn-secondary btn-sm"
          >
            Thử lại
          </button>
        )}

        <div className="sg-actions" inert={phase === "ok"}>
          {footer}
        </div>

        <button type="submit" className="sr-only" disabled={busy}>
          Kiểm tra mã
        </button>
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
};

export default OtpField;
