import { useState } from "react";

import SkillPicker from "../../components/admin/SkillPicker";
import type { SkillSelection } from "../../components/admin/SkillPicker";
import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import PageHead from "../../components/PageHead";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { adminExerciseService } from "../../services/adminExerciseService";
import { toAdminMessage } from "../../shared/adminErrors";
import { cx } from "../../shared/cx";
import { handleApiError } from "../../shared/handleApiError";
import type {
  AdminExercise,
  ExportScope,
} from "../../types/adminExerciseTypes";
import { LANGUAGE_LABELS } from "../../types/adminExerciseTypes";
import type { AdminSkill } from "../../types/catalogTypes";
import { difficultyLabel } from "../practice/practiceFormat";
import DryRunModal from "./DryRunModal";
import ExerciseFormModal from "./ExerciseFormModal";
import ImportExercisesModal from "./ImportExercisesModal";

type Dialog =
  | { kind: "form"; exercisePublicId?: string }
  | { kind: "dryRun"; exercise: AdminExercise }
  | { kind: "delete"; exercise: AdminExercise }
  | { kind: "import" };

/** Saves `data` as a JSON file through a temporary link. */
const downloadJson = (fileName: string, data: unknown) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

/** Admin exercises of one skill: list, create, edit, publish, dry run, export, import. */
const AdminExercisesPage = () => {
  usePageTitle("Bài tập");
  const { showToast } = useToast();

  const [selection, setSelection] = useState<SkillSelection>({
    directionId: "",
    skillId: "",
  });
  const [skill, setSkill] = useState<AdminSkill | undefined>();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [exporting, setExporting] = useState(false);
  // Bumped after every write so the list reloads.
  const [version, setVersion] = useState(0);

  const exercises = useLoad(
    selection.skillId ? `exercises|${selection.skillId}|${version}` : null,
    () => adminExerciseService.list(selection.skillId),
    toAdminMessage,
  );
  const loading = exercises.status === "loading";
  const reload = () => setVersion((v) => v + 1);

  const onSaved = (message: string) => {
    setDialog(null);
    showToast(message);
    reload();
  };

  const togglePublish = async (exercise: AdminExercise) => {
    setBusyId(exercise.publicId);
    try {
      await adminExerciseService.update(exercise.publicId, {
        isPublished: !exercise.isPublished,
      });
      showToast(
        exercise.isPublished ? "Đã bỏ publish bài tập." : "Đã publish bài tập.",
      );
    } catch (e) {
      showToast(toAdminMessage(handleApiError(e)), "warn");
    } finally {
      setBusyId("");
      reload();
    }
  };

  const confirmDelete = async (exercise: AdminExercise) => {
    setDeleting(true);
    try {
      await adminExerciseService.remove(exercise.publicId);
      showToast("Đã xóa bài tập.");
    } catch (e) {
      showToast(toAdminMessage(handleApiError(e)), "warn");
    } finally {
      setDeleting(false);
      setDialog(null);
      reload();
    }
  };

  const exportJson = async (scope: ExportScope, fileName: string) => {
    setExporting(true);
    try {
      const seeds = await adminExerciseService.exportSeeds(scope);
      if (seeds.length === 0) {
        showToast("Không có bài tập nào để xuất.", "warn");
        return;
      }
      downloadJson(fileName, seeds);
      showToast(`Đã xuất ${seeds.length} bài tập.`);
    } catch (e) {
      showToast(toAdminMessage(handleApiError(e)), "warn");
    } finally {
      setExporting(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="page page-wide">
      <PageHead
        eyebrow="Quản trị"
        title="Bài tập"
        lead="Bài tập gắn với kỹ năng. Bài nháp chỉ admin thấy."
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDialog({ kind: "import" })}
            >
              Nhập JSON
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setDialog({ kind: "form" })}
              disabled={!selection.skillId}
              title={selection.skillId ? undefined : "Hãy chọn kỹ năng trước."}
            >
              Thêm bài tập
            </button>
          </>
        }
      />

      <SkillPicker
        value={selection}
        onChange={setSelection}
        onSkill={setSkill}
      />

      <div className="od-cluster">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!selection.skillId || exporting}
          onClick={() =>
            void exportJson(
              { skillPublicId: selection.skillId },
              `exercises-${skill?.slug ?? "skill"}-${today}.json`,
            )
          }
        >
          Xuất JSON (kỹ năng)
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!selection.directionId || exporting}
          onClick={() =>
            void exportJson(
              { directionPublicId: selection.directionId },
              `exercises-direction-${today}.json`,
            )
          }
        >
          Xuất JSON (cả hướng học)
        </button>
      </div>

      {exercises.error && (
        <div className="alert alert-danger" role="alert">
          <Icon name="alert" />
          <div className="alert-body">
            <div>{exercises.error}</div>
            <button
              type="button"
              className="link-btn"
              onClick={exercises.retry}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      {!selection.skillId ? (
        <EmptyState
          icon="list"
          title="Chọn một kỹ năng"
          text="Chọn hướng học rồi kỹ năng để xem và quản lý bài tập của kỹ năng đó."
        />
      ) : loading && !exercises.data ? (
        <p className="od-row muted" role="status">
          <span className="spinner" aria-hidden="true" />
          Đang tải bài tập…
        </p>
      ) : exercises.data && exercises.data.length === 0 ? (
        <EmptyState
          icon="play"
          title="Kỹ năng này chưa có bài tập"
          text="Bấm “Thêm bài tập” hoặc nhập từ tệp JSON."
        />
      ) : (
        exercises.data && (
          <div className="table-wrap" aria-busy={loading}>
            <table className="table">
              <caption className="sr-only">Danh sách bài tập</caption>
              <thead>
                <tr>
                  <th scope="col">Bài tập</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Độ khó</th>
                  <th scope="col">Ngôn ngữ</th>
                  <th scope="col">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {exercises.data.map((item) => (
                  <tr key={item.publicId}>
                    <td className="cell-title">
                      <strong>{item.title}</strong>
                      <br />
                      <span className="mono tiny">{item.slug}</span>
                    </td>
                    <td>
                      <span
                        className={cx(
                          "chip",
                          item.isPublished ? "chip-mastered" : "chip-outline",
                        )}
                      >
                        {item.isPublished ? "Đã publish" : "Nháp"}
                      </span>
                    </td>
                    <td>{difficultyLabel(item.difficulty)}</td>
                    <td>{LANGUAGE_LABELS[item.language]}</td>
                    <td>
                      <div className="od-cluster">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setDialog({
                              kind: "form",
                              exercisePublicId: item.publicId,
                            })
                          }
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => void togglePublish(item)}
                          disabled={busyId === item.publicId}
                        >
                          {item.isPublished ? "Bỏ publish" : "Publish"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setDialog({ kind: "dryRun", exercise: item })
                          }
                        >
                          <Icon name="play" className="icon-sm" />
                          Chạy thử
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setDialog({ kind: "delete", exercise: item })
                          }
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {dialog?.kind === "form" && (
        <ExerciseFormModal
          skillPublicId={selection.skillId}
          exercisePublicId={dialog.exercisePublicId}
          onClose={() => setDialog(null)}
          onSaved={onSaved}
        />
      )}
      {dialog?.kind === "dryRun" && (
        <DryRunModal
          exercise={dialog.exercise}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "import" && (
        <ImportExercisesModal
          onClose={() => setDialog(null)}
          onImported={onSaved}
        />
      )}
      {dialog?.kind === "delete" && (
        <Modal
          alert
          title="Xóa bài tập này?"
          onClose={() => setDialog(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDialog(null)}
                disabled={deleting}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-danger-solid"
                onClick={() => void confirmDelete(dialog.exercise)}
                disabled={deleting}
              >
                {deleting ? "Đang xóa…" : "Xóa bài tập"}
              </button>
            </>
          }
        >
          <p>
            <strong>{dialog.exercise.title}</strong> sẽ bị xóa cùng các test
            case. Bài đã có bài nộp sẽ không xóa được; khi đó hãy bỏ publish để
            ẩn nó.
          </p>
        </Modal>
      )}
    </div>
  );
};

export default AdminExercisesPage;
