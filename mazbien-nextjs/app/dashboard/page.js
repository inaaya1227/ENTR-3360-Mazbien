import AppShell from "@/components/AppShell";
import DashboardClient from "@/components/DashboardClient";

export default function DashboardPage() {
  return (
    <AppShell
      eyebrow="Workflow 03"
      title="Your recommendation"
      lede="This is your draft recommendation. Send it for review and your Mazbien consultant will check it before it is final."
    >
      <DashboardClient />
    </AppShell>
  );
}
