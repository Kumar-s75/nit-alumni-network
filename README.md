# NIT Alumni Network

Next.js App Router • TypeScript • Better Auth • PostgreSQL • Node 24

Visitors see one sourced public record and one resource for each of 31 campuses. Sources range from alumni awards and talks to institutional reports and medal lists. The public collection is curated manually and includes historical institutions. A citation is evidence of the specific public mention only. It does not establish a verified account, availability or endorsement. Some resources require a separate login. Check source links and correct disputed entries in modules/directory/public.ts. Approved students and graduates search across 31 campus options. Graduates control listing and referral availability. Requests have a private inbox and outbox, with acceptance, decline and withdrawal. Acceptance records an introduction decision only. No employer submission or email is sent.

## Jobs and internships

Open /jobs after campus approval. Listed alumni can publish roles and internships with an employer URL, a description and an inclusive deadline from today through day 180 in India time. Use My posts to close a role. Close an expired listing before posting the same URL again.

Filter by title, employer, city, role type or working arrangement. The seven-day filter includes today and orders by nearest deadline. Apply opens the external website. Mark as applied privately records your progress. It never submits an application. Saved and applied views retain closed listings while the poster remains eligible and visible.

Members can ask available alumni for a referral directly from a posting. The existing daily limit and pending-pair rule apply. Requests shows new incoming requests, decisions and withdrawals on refresh. Mark as read changes only your own view. The unread count covers the latest 100 visible requests. No email or push notification is sent.

## Google authentication

Create a Web application OAuth client in [Google Cloud](https://console.cloud.google.com/auth/clients). Follow the [Better Auth Google setup](https://www.better-auth.com/docs/authentication/google). Register the complete callback for each environment. For this project the local callback is `http://127.0.0.1:4181/api/auth/callback/google`. In production append `/api/auth/callback/google` to the canonical HTTPS origin.

Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and BETTER_AUTH_URL in the server environment or ignored .env.local. Restart after changes. For Docker, also pass both Google variables to the web container. A partial configuration leaves email sign-in available. The verification suite uses a test client to inspect the outgoing redirect. A live callback requires a real client and an authorized Google account. Existing accounts are not automatically merged by email. Google identity does not approve campus membership.

## Authorized campus roster imports

Only use records explicitly authorized for profile suggestions. Never feed public citations or scraped directories into the importer. Store authorized inputs outside the checkout. Supply a JSON array of up to 5,000 records through stdin. For example,

```json
[{"email":"graduate@example.org","name":"Demo Graduate","campus":"Rourkela","branch":"Engineering","graduation":2020,"consent":true,"consentRef":"pilot-consent-001"}]
```

Use an exact campus label and a reference to documented consent. The operator must independently verify consent. Run `npm run roster -- check < /path/to/authorized.json` first and use `apply` in place of `check` to store drafts. To remove an individual draft, pipe its email address on stdin to `npm run roster -- withdraw`. No invitation is sent.

Drafts store a keyed email digest, academic details and a consent reference. Verified mailbox owners without a profile can see their own draft for 90 days. They decide whether to submit it and opt into listing. Campus review remains required. Withdrawal deletes the draft only. Operators should purge expired rows and handle any existing published profile separately. Rotating BETTER_AUTH_SECRET requires rebuilding active draft lookups from authorized records.

## Local setup

1. Install Node 24 and PostgreSQL. Create an empty database with `createdb nit_alumni_dev`. Use a dedicated development database.
2. Run `npm ci`. Copy `.env.example` to `.env.local`. Replace the connection string and generate a fresh secret using `openssl rand -hex 32`. Keep local files private.
3. Run `npm run migrate`, then `npm run dev -- --hostname 127.0.0.1`. Open http://127.0.0.1:4181 using the exact configured origin. For limited file watchers use `WATCHPACK_POLLING=1500 npm run dev -- --hostname 127.0.0.1`.
4. Alternatively run `npm run build` then `HOSTNAME=127.0.0.1 PORT=4181 node --env-file=.env.local .next/standalone/server.js`. Run only one server on this port.

With the development schema migrated, run `npm run verify` for unit tests, type checking, the production build and a temporary server on an automatically allocated loopback port that runs the integration suite. This exercises approval, revocation, saved profiles, search, referral permissions, limits, blocking, opportunity visibility, private tracking and unread updates. It uses the local database specified in .env.local.

Run `npm test` and `npm run typecheck`. With the local server running, `npm run smoke` creates two disposable accounts, checks both sides of the referral flow and cleans them up. Run on a fresh development database with fewer than 24 listed members.

## Pilot review

Sign up and save a profile. It stays pending until a trusted operator confirms identity, control of the claimed email and affiliation independently through a campus contact. Email signup alone does not verify ownership. Never approve a record based solely on the submitted name or domain.

From a trusted environment connected to the correct database, run:

```sh
npm run review -- approve member@example.org "Rourkela" alumni
npm run review -- revoke member@example.org "Rourkela" alumni
```

Use student or alumni and the exact campus label. Refresh after a review. Changes to name, campus or membership reset approval. Listing is optional. Never upload scraped contact records. Profiles from the browser-only prototype are not imported.

## Reviewer dashboard

An operator must first approve a reviewer and independently confirm their account ID. Run `npm run reviewer -- grant ACCOUNT_ID` with the production database configured. Use `remove` to revoke the role. No reviewer is provisioned automatically. This role covers all campuses and can see applicant emails, so reserve it for trusted network staff. The Review link opens /review. Staff cannot approve their own profile. The dashboard lists the most recent 20 decisions. A revoked user returns to the unapproved queue.

## Container deployment

Use a managed PostgreSQL database in the application region. Configure DATABASE_URL with provider-required TLS, BETTER_AUTH_URL as the canonical HTTPS origin and BETTER_AUTH_SECRET as one stable secret across replicas. Inject at runtime from the hosting secret store. Do not copy local settings into the image.

```sh
docker build --target dependencies -t nit-release .
docker build -t nit-web .
# Run once per release with the three environment variables exported
docker run --rm -e DATABASE_URL -e BETTER_AUTH_URL -e BETTER_AUTH_SECRET nit-release npm run migrate
docker run --rm -p 3000:3000 -e DATABASE_URL -e BETTER_AUTH_URL -e BETTER_AUTH_SECRET nit-web
```

Run the web image on a Node container service. Set the service port to 3000 or provide PORT. Keep HTTPS termination at the host. Use GET / for liveness and GET /api/ready for database readiness. The web tier uses shared sessions and database rate limits. Budget four database connections per process plus release jobs. Use a managed pooler as replicas grow. Review generated auth changes and back up the database before releases. Add new numbered SQL files in db/migrations. The runner takes a transaction lock and records checksums in network_versions. Editing an applied file stops migration.

## Before public launch

Add mailbox verification and password recovery, abuse reporting, explicit account deletion and a retention policy. The inbox currently shows the latest 100 requests. Search returns 24 results per page. Monitor query latency and add PostgreSQL trigram indexing when needed. Keep the pilot private while these controls are incomplete.
