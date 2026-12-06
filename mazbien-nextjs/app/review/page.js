import AppShell from "@/components/AppShell";
import ReviewQueue from "@/components/ReviewQueue";

export default function ReviewPage() {
  return (
    <AppShell eyebrow="Review" title="Review queue" lede="Assessments waiting for your review.">
      <ReviewQueue />
    </AppShell>
  );
}
