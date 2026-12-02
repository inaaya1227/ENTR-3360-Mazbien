import AppShell from "@/components/AppShell";
import FollowupForm from "@/components/FollowupForm";

export default function FollowupPage() {
  return (
    <AppShell
      eyebrow="Workflow 02"
      title="A few more questions about your team (optional)"
      lede="Optional. These questions come from what you already entered. A specific answer can open one more, more specific question."
    >
      <FollowupForm />
    </AppShell>
  );
}
