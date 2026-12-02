import AppShell from "@/components/AppShell";
import HistoryTable from "@/components/HistoryTable";

export default function HistoryPage() {
  return (
    <AppShell
      eyebrow="Reference library"
      title="Assessments on your account"
      lede="These are assessments you sent for review. Edit loads one back so you can update it. Sending it again updates the same assessment."
    >
      <HistoryTable />
    </AppShell>
  );
}
