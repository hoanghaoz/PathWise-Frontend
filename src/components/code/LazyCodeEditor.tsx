import { lazy, Suspense } from "react";

import { SkeletonRows } from "../Skeleton";
import type { CodeEditorProps } from "./CodeEditor";

const CodeEditor = lazy(() => import("./CodeEditor"));

/** The code editor, fetched only when a screen actually shows it. */
const LazyCodeEditor = (props: CodeEditorProps) => (
  <Suspense
    fallback={<SkeletonRows rows={4} label="Đang tải trình soạn code" />}
  >
    <CodeEditor {...props} />
  </Suspense>
);

export default LazyCodeEditor;
