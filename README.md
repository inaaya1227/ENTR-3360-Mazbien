# ENTR-3360-Mazbien
# Mazbien: AI Training Needs Assessment

Mazbien helps organizations understand their AI training needs. A client describes their organization, departments and roles, and the app produces a draft recommendation (tier, price range, role-by-role training pathways). The client sends it for review. A Mazbien consultant approves it or asks for changes, and once it is approved the client can book training sessions on a shared calendar and pay a test-mode deposit.

- **Live app:** https://entr-3360-mazbien.vercel.app/
- **Context:** built for ENTR 3360 (Bissett School of Business, MRU) for Mazbien IntelliHub Inc. It is a class project running as a demo, not a production service.
- **All data in the app is synthetic.** No real people, companies or payments are involved.

## Tech stack

- Next.js 16 (App Router, JavaScript) deployed on Vercel
- Supabase: Postgres database, Auth (email and password, Google, GitHub) and Row Level Security
- Stripe (test mode) for the deposit
- OpenRouter for the AI-drafted recommendation summary
- Google Calendar API (service account, one shared demo calendar) for booking sessions
- Resend for the booking confirmation email

## Roles

There are two kinds of account, stored in the `profiles` table (`client` or `consultant`).

- **Client:** the default for every new sign-up. A client creates assessments and sends them for review. Once an assessment is approved, the client can book training sessions and pay the deposit. A client only sees their own records.
- **Consultant:** a Mazbien reviewer. A consultant sees the review queue of assessments that were sent for review, opens one, and either approves it or requests changes with a note. Consultants cannot be created through the app. An administrator promotes an account in SQL (see Database setup).

The rules are enforced in the database, not only in the screens: a trigger stops a client from setting an assessment to `approved` or `changes_requested`, and the `review_assessment()` function only works for consultants. The `consultant_id` column on `assessments` stores the owner's user ID (a leftover name from an earlier version).

## Run it locally

Prerequisites: Node.js 22 (the version this project was built with) and a Supabase project.

```
git clone https://github.com/inaaya1227/ENTR-3360-Mazbien.git
cd ENTR-3360-Mazbien/mazbien-nextjs
npm install
cp .env.example .env.local      # on Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. Run all `npm` commands from the `mazbien-nextjs` folder, not the repository root. Fill in `.env.local` first (see the next section). Restart `npm run dev` after any change to `.env.local`.

## Environment variables

Set these in `.env.local` for local work and in Vercel (Settings, Environment Variables, for Production and Preview) for the deployed app. Redeploy after changing them. Never commit real values; `.env.local` is ignored by Git.

| Name | Purpose | Exposed to the browser? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes, by design |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public (anon) key. Safe only because Row Level Security is on | Yes, by design |
| `STRIPE_SECRET_KEY` | Stripe secret key, test mode (`sk_test_...`) | No, server only |
| `OPENROUTER_API_KEY` | OpenRouter key for the AI summary. Set a credit limit on the key | No, server only |
| `OPENROUTER_MODEL` | Model name used for the summary | No |
| `OPENROUTER_SITE_URL` | Site URL sent to OpenRouter | No |
| `GOOGLE_SERVICE_ACCOUNT_JSON_B64` | Google service account key file, base64-encoded on one line | No, server only |
| `GOOGLE_CALENDAR_ID` | ID of the shared calendar the service account can edit | No, server only |
| `RESEND_API_KEY` | Resend key for the booking confirmation email | No, server only |
| `RESEND_FROM_EMAIL` | Sender address, for example the Resend test sender | No |

## Database setup

1. Create a Supabase project.
2. In the SQL Editor, run `mazbien-nextjs/supabase/schema.sql` **first**. It creates `assessments`, `roles` and `followup_answers`, turns on Row Level Security and creates their policies. Every other file depends on `assessments`.
3. Then run these four files, in any order (none depends on another):
   - `schema_addons.sql`: creates `addons` and `assessment_addons`, loads the six catalog add-ons and creates their policies
   - `schema_payments.sql`: creates `payments` and its select, insert and update policies
   - `schema_sessions.sql`: creates `scheduled_sessions` and its select, insert and delete policies (there is no update policy)
   - `schema_ai_summary.sql`: adds the `ai_summary`, `ai_summary_status`, `ai_summary_model` and `ai_summary_updated_at` columns to `assessments`
   - `schema_roles.sql`: creates `profiles` (client or consultant), the review columns and statuses on `assessments`, consultant read policies, the trigger that stops clients approving their own assessments, and `review_assessment()`. `schema_roles_rollback.sql` undoes it and is not part of normal setup
4. Check that Row Level Security is on for every table. Every row should say `true`:
   ```
   select tablename, rowsecurity from pg_tables where schemaname = 'public';
   ```
5. Create a user first: sign up in the app, or add one under Authentication, Users, and copy that user's ID. Open `seed.sql` and set the consultant ID at the top of the file to that ID, otherwise the seed fails. Then run `seed.sql` **last**. It needs `schema.sql` and `schema_addons.sql` to have run. It inserts fictional assessments, roles, follow-up answers and add-on selections. It does not create payments, scheduled sessions or AI summaries, since those are created by using the app. To create a consultant, add a user under Authentication, Users (tick Auto Confirm User), then run `update public.profiles set role = 'consultant' where id = (select id from auth.users where email = 'consultant@example.com');`. **[CONFIRM how to wipe and reload: delete the seeded rows or truncate the tables, then run `seed.sql` again.]**
6. In Authentication, URL Configuration, set the Site URL to your deployed address and add redirect URLs for both the deployed address and `http://localhost:3000/**`.
7. Enable the Email, Google and GitHub providers. For Google and GitHub, set the OAuth callback to your Supabase project's `/auth/v1/callback` address.

## External services

- **Stripe:** use a test-mode secret key. Test card: `4242 4242 4242 4242`, any future expiry and any CVC.
- **OpenRouter:** create a key and set a credit limit on it before using the feature.
- **Google Calendar:** create a service account, enable the Google Calendar API, create a calendar, share it with the service account's email with "Make changes to events", and put the calendar ID and the base64 key in the variables above.
- **Resend:** create a key. Without a verified domain, Resend only delivers to the email on your Resend account.

## Deploy

1. Push the repository to GitHub and import it in Vercel.
2. Set **Root Directory** to `mazbien-nextjs`.
3. Add the environment variables above for Production and Preview, then redeploy.
4. Merging into `main` deploys to production. Other branches get preview deployments.

## Tests and checks

```
cd mazbien-nextjs
npm run build
npm test        # runs the unit tests with node --test
```

## Code map

```
mazbien-nextjs/
  app/                     Pages and API routes (Next.js App Router)
    page.js                Landing page with sign-in
    intake/ followup/ dashboard/ history/        Main workflow screens (clients)
    review/                Review queue and review detail (consultants)
    login/ signup/ forgot-password/ reset-password/   Account screens
    payments/success, payments/cancel            Stripe return pages
    api/                   Server routes (see table below)
  components/              AppShell, AuthScreen, IntakeForm, FollowupForm,
                           DashboardClient, HistoryTable, ScheduleSessions,
                           ReadinessRadar, DepositSuccess, HelpWidget,
                           ReviewQueue, ReviewDetail
  lib/                     Business logic and helpers: scoring, pathways, addons,
                           readiness, followups, aiSummary, openrouter,
                           googleCalendar, scheduleRules, deposit, bookingEmail,
                           assessments, approvalGate, reviewDecision,
                           consultantSession, useProfileRole, supabase clients
  supabase/                SQL schema files and seed.sql
```

## API routes

Every route checks the signed-in Supabase session. All thirteen return 401 when called without one (tested against the live site). The three review routes also reject signed-in users whose profile is not `consultant` (403).

| Route | Method | What it does |
|---|---|---|
| `/api/assessments` | GET | Lists the signed-in user's assessments |
| `/api/assessments/[id]/export` | GET | Downloads one assessment as JSON |
| `/api/calendar/availability` | POST | Reads busy blocks from the shared calendar |
| `/api/calendar/sessions` | POST | Validates and creates training sessions |
| `/api/calendar/sessions/[id]` | DELETE | Cancels a booked session |
| `/api/email/booking` | POST | Emails a booking confirmation to the signed-in user |
| `/api/payments/checkout` | POST | Creates a Stripe test-mode Checkout session |
| `/api/payments/confirm` | POST | Confirms the payment with Stripe and records it |
| `/api/summary` | POST | Drafts the AI recommendation summary, with code checks |
| `/api/proposal` | POST | Drafts proposal text |
| `/api/review` | GET | Consultants only: lists assessments waiting for review |
| `/api/review/[id]` | GET | Consultants only: returns one assessment for review |
| `/api/review/[id]` | POST | Consultants only: approves or requests changes, through `review_assessment()` |

## Business rules enforced in code

- Tier, score and price always come from the rule engine, never from the AI. Summaries that name a different tier, an invented role or an unknown price are rejected, and the app falls back to a plain template.
- Sessions must be on weekdays, 9:00 to 17:00 America/Edmonton, 30 to 180 minutes, in the future, and must not overlap busy times.
- The booking email is sent only to the signed-in user's own address, only for an assessment they own, and is rate limited.
- Booking sessions, the deposit and the booking email only work once a consultant has approved the assessment.
- Only a consultant can approve an assessment or request changes. This is enforced by a database trigger and by `review_assessment()`.

## Known issues

- Booking confirmation and password reset emails only reach project-owner or team addresses, because there is no verified sending domain.
- The booking email rate limit is kept in memory per server instance, so it is not strict on Vercel.
- If the calendar is misconfigured, the Google call can take about a minute to fail.
- All bookings go onto one shared demo calendar.
- Payment is confirmed when the user returns to the success page. There is no Stripe webhook.
- The AI summary uses a free model and sometimes falls back to the template summary.
- Departments are stored as plain text, with no departments table.
- Consultant accounts are created by an administrator in SQL. There is no consultant sign-up screen.
- Policy names such as `consultants_select_own_assessments` mean "the owner", not the consultant role. They were left unchanged to avoid risky renames.
- The database does not stop a client with direct database access from editing other columns of an approved assessment.
- If Resend refuses an email, the server log can contain the recipient's email address.

## Next steps

- Verify a domain and use custom SMTP for reliable email.
- Add a Stripe webhook for payment confirmation.
- Add a departments table.
- Let each consultant connect their own calendar.
- Add a timeout that covers every step of the calendar call.

## Privacy

See the privacy page in the app (`/privacy`). The AI summary receives the company name, industry, size, departments with AI experience levels, roles (name, department, priority), tier, score, price text and add-on names. The training-plan proposal also receives pain points, desired outcomes and follow-up answers. Neither receives email addresses, user IDs, tools or consultant notes. Calendar events contain only the company and module names.
