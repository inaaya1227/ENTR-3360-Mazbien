# Mazbien

Tell us about your organization. You get a draft recommendation and a training delivery plan. Follow-up questions are optional. After you send it for review, your Mazbien consultant checks it, and you can pay a deposit to book training (test mode).

Send For Review saves the assessment. It does not bill you or email anyone. Package tiers are Bronze, Silver, and Gold from your training need score. Premium is never assigned automatically.

## Getting Started

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in, then use Your organization → optional follow-up → Your recommendation → Assessments on your account.

## Notes

- Stored AI experience values stay `None` / `Some` / `Advanced`. The screens and model facts use **Low**, **Medium**, and **High**.
- Deposits run through Stripe Checkout in test mode. You pay on Stripe’s page. Nothing is charged in test mode.
- Scoring, routes, and database columns are unchanged from the assessment schema in `supabase/`.
