import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import type { MotionValue } from "framer-motion";
import { useRef } from "react";

interface LetterProps {
  char: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}

/** Stable pseudo-random number in [0, 1) from a letter index and a salt. */
const rand = (index: number, salt: number) => {
  const s = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

const Letter = ({ char, index, total, progress }: LetterProps) => {
  // Letters land one after the other across the first half of the scroll.
  const start = (index / total) * 0.5;
  const local = useTransform(progress, [start, start + 0.5], [0, 1]);
  const x = useTransform(local, [0, 1], [(rand(index, 1) - 0.5) * 260, 0]);
  const y = useTransform(local, [0, 1], [(rand(index, 2) - 0.35) * 280, 0]);
  const rotate = useTransform(local, [0, 1], [(rand(index, 3) - 0.5) * 80, 0]);
  const opacity = useTransform(local, [0, 0.4], [0, 1]);
  return (
    <motion.span
      className="pwl-letter"
      style={{ x, y, rotate, opacity }}
      aria-hidden="true"
    >
      {char}
    </motion.span>
  );
};

interface LettersAssembleProps {
  id: string;
  text: string;
}

/**
 * A big statement whose letters fly into place as it scrolls into view. The
 * words stay as real text for screen readers; with reduced motion it is a
 * plain heading.
 */
const LettersAssemble = ({ id, text }: LettersAssembleProps) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });

  if (reduce) {
    return (
      <h2 id={id} className="pwl-statement" tabIndex={-1}>
        {text}
      </h2>
    );
  }

  const words = text
    .split(" ")
    .map((word) => Array.from(word.normalize("NFC")));
  const total = words.reduce((sum, word) => sum + word.length, 0);
  // Index of each word's first letter in the whole statement.
  const starts = words.map((_, w) =>
    words.slice(0, w).reduce((sum, word) => sum + word.length, 0),
  );

  return (
    <h2
      id={id}
      ref={ref}
      className="pwl-statement"
      tabIndex={-1}
      aria-label={text}
    >
      {words.map((word, w) => (
        <span key={starts[w]} className="pwl-word" aria-hidden="true">
          {word.map((char, c) => (
            <Letter
              key={starts[w] + c}
              char={char}
              index={starts[w] + c}
              total={total}
              progress={scrollYProgress}
            />
          ))}
        </span>
      ))}
    </h2>
  );
};

export default LettersAssemble;
