import Link from "next/link";
import AppShell from "@/components/AppShell";
import ui from "@/components/ui.module.css";

export default function PaymentCancelPage() {
  return (
    <AppShell
      eyebrow="Payments"
      title="Deposit not paid yet"
      lede="You left Stripe Checkout without paying. Nothing was charged."
    >
      <div className={ui.card}>
        <div className={ui.body}>
          <p>
            You can pay your deposit from your recommendation when you are ready. Nothing is charged in test mode.
          </p>
        </div>
        <div className={ui.footer}>
          <Link href="/dashboard" className={ui.btnSecondary}>
            Back to dashboard
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
