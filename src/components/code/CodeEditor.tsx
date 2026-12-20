import { closeBrackets } from "@codemirror/autocomplete";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import {
  bracketMatching,
  indentOnInput,
  syntaxHighlighting,
  defaultHighlightStyle,
} from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { useEffect, useRef } from "react";

import type { AdminExerciseLanguage } from "../../types/adminExerciseTypes";

export interface CodeEditorProps {
  value: string;
  onChange: (code: string) => void;
  /** Only JavaScript and TypeScript are highlighted; the rest is plain text. */
  language: AdminExerciseLanguage;
  readOnly?: boolean;
  /** Accessible name of the editing area. */
  label: string;
}

// Colours come from the design tokens, so light and dark both work.
const theme = EditorView.theme({
  "&": {
    color: "var(--ink)",
    backgroundColor: "var(--surface)",
    fontSize: "0.875rem",
  },
  "&.cm-focused": { outline: "2px solid var(--border-strong)" },
  ".cm-content": { caretColor: "var(--ink)", padding: "0.5rem 0" },
  ".cm-cursor": { borderLeftColor: "var(--ink)" },
  ".cm-gutters": {
    backgroundColor: "var(--surface-alt)",
    color: "var(--ink-subtle)",
    border: "none",
  },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "transparent" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
    backgroundColor: "color-mix(in oklab, var(--ink) 18%, transparent)",
  },
  ".cm-scroller": { fontFamily: "var(--font-mono, ui-monospace, monospace)" },
});

/** Controlled CodeMirror 6 editor. Load it through `LazyCodeEditor`. */
const CodeEditor = ({
  value,
  onChange,
  language,
  readOnly = false,
  label,
}: CodeEditorProps) => {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const latestOnChange = useRef(onChange);
  useEffect(() => {
    latestOnChange.current = onChange;
  });

  // The editor is rebuilt only when its fixed settings change; the text is
  // synced separately below so typing never recreates it.
  useEffect(() => {
    if (!host.current) return;
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: view.current?.state.doc.toString() ?? "",
        extensions: [
          lineNumbers(),
          history(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
          ...(language === "JAVASCRIPT" || language === "TYPESCRIPT"
            ? [javascript({ typescript: language === "TYPESCRIPT" })]
            : []),
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          EditorState.readOnly.of(readOnly),
          EditorView.contentAttributes.of({ "aria-label": label }),
          theme,
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              latestOnChange.current(update.state.doc.toString());
            }
          }),
        ],
      }),
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, [language, readOnly, label]);

  // Text changed from outside (reset, restore from history, first load).
  useEffect(() => {
    const editor = view.current;
    if (!editor || editor.state.doc.toString() === value) return;
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: value },
    });
  }, [value, language, readOnly, label]);

  return <div ref={host} className="pr-editor" />;
};

export default CodeEditor;
