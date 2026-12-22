import { saveSettings } from "@/app/actions";
import { ActionForm } from "./ActionForm";

/** The settings a page needs, folded away on that page, so there is no trip to Settings. */
export function SettingsPanel({ title, plain, children }: { title: string; /** No card around it. */ plain?: boolean; children: React.ReactNode }) {
  return (
    <details className={`no-print ${plain ? "mt-3" : "card mt-6"}`}>
      <summary className="text-sm font-medium text-leaf-700">{title}</summary>
      <ActionForm action={saveSettings} submit="Save" className="mt-4 space-y-4">
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
      </ActionForm>
    </details>
  );
}
