import type { ReactNode } from "react";
import ModelErrorBoundary from "@/components/kit/ModelErrorBoundary";
import { reportRenderStatus } from "@/components/kit/renderStatus";

export default function SectionBoundary({ children }: { children: ReactNode }) {
  return (
    <ModelErrorBoundary fallback={null} onError={(e) => reportRenderStatus({ ok: false, reason: "section_error", error: String(e) })}>
      {children}
    </ModelErrorBoundary>
  );
}
