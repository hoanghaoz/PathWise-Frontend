import Markdown from "react-markdown";

import type { ExerciseDetail } from "../../types/practiceTypes";

/** The exercise text (Markdown, no raw HTML) and its example tests. */
const ExerciseStatement = ({ exercise }: { exercise: ExerciseDetail }) => {
  const hidden = exercise.totalCases - exercise.visibleCases.length;
  return (
    <div className="pr-statement">
      {/* react-markdown never renders raw HTML unless a plugin allows it. */}
      <Markdown>{exercise.statement}</Markdown>

      {exercise.visibleCases.length > 0 && (
        <section aria-label="Test mẫu">
          <h3 className="pr-subhead">Test mẫu</h3>
          <ul className="list-reset pr-cases">
            {exercise.visibleCases.map((testCase) => (
              <li key={testCase.position} className="pr-case">
                <p className="pr-case-title">Test #{testCase.position}</p>
                <p className="pr-label">Đầu vào</p>
                <pre className="pr-code">{testCase.input}</pre>
                <p className="pr-label">Kết quả mong đợi</p>
                <pre className="pr-code">{testCase.expectedOutput}</pre>
              </li>
            ))}
          </ul>
        </section>
      )}
      {hidden > 0 && (
        <p className="pr-note">
          Còn {hidden} test ẩn, bạn chỉ thấy kết quả đạt hoặc chưa đạt.
        </p>
      )}
    </div>
  );
};

export default ExerciseStatement;
