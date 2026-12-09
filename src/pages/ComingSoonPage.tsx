import { useId } from "react";
import type { ReactNode } from "react";

import EmptyState from "../components/EmptyState";
import type { IconName } from "../components/Icon";
import PageHead from "../components/PageHead";
import { usePageTitle } from "../hooks/usePageTitle";
import { cx } from "../shared/cx";

interface ComingSoonPageProps {
  eyebrow: string;
  title: string;
  icon: IconName;
  /** What this screen will show once its backend API exists. */
  text: string;
  wide?: boolean;
  /** Headline of the empty card; defaults to the generic "being built" one. */
  emptyTitle?: string;
  /** Static, clearly labelled sample of what the screen will look like. */
  preview?: ReactNode;
  /** Something the user can already do meanwhile, e.g. a button. */
  actions?: ReactNode;
}

/**
 * Placeholder for screens of the design whose backend API is not built yet
 * (roadmap, progress, assessment result, admin). Keeps the navigation real.
 */
const ComingSoonPage = ({
  eyebrow,
  title,
  icon,
  text,
  wide = false,
  emptyTitle = "Màn hình đang được xây dựng",
  preview,
  actions,
}: ComingSoonPageProps) => {
  usePageTitle(title);
  const previewBadgeId = useId();
  return (
    <div className={cx("page", wide && "page-wide")}>
      <PageHead eyebrow={eyebrow} title={title} />
      {preview ? (
        <section className="pv-frame" aria-labelledby={previewBadgeId}>
          <span id={previewBadgeId} className="chip pv-badge">
            Bản xem trước
          </span>
          <p className="small muted">
            Dữ liệu mẫu để bạn hình dung màn hình này, chưa phải của bạn.
          </p>
          <div className="pv-body">{preview}</div>
        </section>
      ) : null}
      <EmptyState
        icon={icon}
        title={emptyTitle}
        text={text}
        preview={!preview}
        actions={actions}
      />
    </div>
  );
};

export default ComingSoonPage;
