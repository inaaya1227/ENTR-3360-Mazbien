import { Suspense } from "react";
import AppShell from "@/components/AppShell";
import IntakeForm from "@/components/IntakeForm";

export default function IntakePage() {
  return (
    <AppShell
      eyebrow="Workflow 01"
      title="Tell us about your organization"
      lede="Tell us about your organization. Follow-up questions are optional after this."
    >
      <Suspense fallback={<p>Loading intake…</p>}>
        <IntakeForm />
      </Suspense>
    </AppShell>
  );
}
