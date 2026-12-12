import type { ReactNode } from "react";

import { cx } from "../../shared/cx";
import Mascot from "../Mascot";

/** The bear (decorative) beside a short speech bubble. */
export function CompanionNote({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("jr-companion", className)}>
      <Mascot className="jr-mascot" />
      <div className="jr-bubble">{children}</div>
    </div>
  );
}
