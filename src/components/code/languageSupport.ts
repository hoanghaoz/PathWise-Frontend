import { javascript } from "@codemirror/lang-javascript";
import { StreamLanguage } from "@codemirror/language";
import type { Extension } from "@codemirror/state";

import type { AdminExerciseLanguage } from "../../types/adminExerciseTypes";

/** JavaScript and TypeScript ship with the editor, so they are ready at once. */
export const bundledLanguage = (
  language: AdminExerciseLanguage,
): Extension | null => {
  if (language === "JAVASCRIPT") return javascript();
  if (language === "TYPESCRIPT") return javascript({ typescript: true });
  return null;
};

// Every other language is its own chunk, fetched only when it is picked.
// SQL has none: no SQL package is installed, so its editor stays plain text.
const LOADERS: Partial<
  Record<AdminExerciseLanguage, () => Promise<Extension>>
> = {
  PYTHON: () => import("@codemirror/lang-python").then((m) => m.python()),
  JAVA: () => import("@codemirror/lang-java").then((m) => m.java()),
  C: () => import("@codemirror/lang-cpp").then((m) => m.cpp()),
  CPP: () => import("@codemirror/lang-cpp").then((m) => m.cpp()),
  RUST: () => import("@codemirror/lang-rust").then((m) => m.rust()),
  PHP: () => import("@codemirror/lang-php").then((m) => m.php()),
  GO: () => import("@codemirror/lang-go").then((m) => m.go()),
  // No package of its own: the C-like legacy mode covers C#.
  CSHARP: () =>
    import("@codemirror/legacy-modes/mode/clike").then((m) =>
      StreamLanguage.define(m.csharp),
    ),
};

/**
 * Highlighting for a language that is not bundled. Resolves to `null` when
 * there is none or the chunk fails to load: the editor then stays plain text.
 */
export const loadLanguage = async (
  language: AdminExerciseLanguage,
): Promise<Extension | null> => {
  const load = LOADERS[language];
  if (!load) return null;
  try {
    return await load();
  } catch {
    return null;
  }
};
