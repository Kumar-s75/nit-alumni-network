# NIT Alumni Network

## Run the local preview

Use Node 24. Run `npm run dev` and open http://127.0.0.1:4173. Run `npm test` for the domain and catalogue tests. The UI uses six fictional examples and one browser-local profile. The campus API serves official resource links. No personal data is imported. The database and hosted stack below describe the next implementation phase.

## Product plan

A student searching for a design role at a company should be able to find a willing graduate from any NIT, read their professional profile and make one specific request. The graduate can decline privately or accept an introduction. Acceptance does not guarantee an employer referral.

Start with an invitation-only pilot across two campuses, with cross-campus search enabled. Support every NIT in the data model from day one. Before onboarding, populate institutes from the Ministry of Education directory, record its source and review date, and add aliases for common names and former names. Keep campuses in rows so adding one requires no deployment. No real alumni or campus records are included.

## Recommended architecture

Use a modular monolith. One TypeScript web app, one relational database and one deployment keep verification, visibility and request decisions consistent. For ChatGPT Sites use its Vinext App Router starter, hosted sign-in and Cloudflare D1 with Drizzle. Use SQLite for local tests. Confirm that the intended students can access the hosting audience before choosing it for launch. If independent university sign-in is required, keep the domain modules and replace the identity adapter.

| Directory | Responsibility |
| --- | --- |
| app/ | Pages and HTTP handlers. Resolve the current user, validate input and call a use case. See the route map. |
| modules/verification/ | Affiliation checks, review queue and revocation. One member may have several campuses. |
| modules/profiles/ | Profile ownership, social URL validation and listing consent. |
| modules/directory/ | Member-visible projections, search filters and pagination. |
| modules/referrals/ | Request creation, decisions and inbox queries. |
| modules/moderation/ (planned) | Blocks, reports, suspension and reviewer audit records. |
| components/ (planned) | Shared controls, accessible dialogs and profile cards. |
| server/ (planned) | Identity mapping, database adapter, rate limits and logging. |
| db/migrations/ | Ordered SQL changes. Use the supplied baseline as the schema specification when generating the first Drizzle migration. Apply only one copy. |
| tests/ | Domain and database tests. Add browser tests alongside these once routes exist. |

Keep route handlers thin. A module owns writes to its tables and exposes operations to other modules. Keep private member identifiers, reviewer notes and evidence out of browser responses. Use a separate public profile identifier before exposing routes. Avoid separate services, a search cluster and chat infrastructure until usage justifies them.

## Build order and release checks

1. **Identity and verification.** Map the signed-in subject to a member. Collect campus, student or graduate status, branch and graduation year. Confirm campus email ownership where available. Offer alumni association review for graduates without mailbox access. Record reviewer, outcome and date, restrict reviewer permissions by campus and remove temporary proof after review. Test that a pending account cannot access profiles by direct URL.
2. **Profiles and discovery.** Make listing and referral availability separate opt-ins. Let owners preview, edit, hide and delete profiles. Show self-submitted LinkedIn and GitHub links only to verified members. Add company, role, campus, branch, year and availability filters, with shareable query parameters and a clear reset. Test multiple affiliations, empty results, unlisting, revocation and blocks in both directions. Apply the same policy to search and detail pages.
3. **Referral workflow.** Require an HTTPS job posting and a short note describing fit. Show a preview before submission. Recheck verified sender, listed verified graduate, availability, blocks and request limits in the write transaction. Start with three requests per sender per day and one pending request per pair. Use an atomic conditional update for decisions. Show incoming and outgoing requests with status. After acceptance, let members continue via a chosen social link. Avoid storing résumés in the pilot.
4. **Trust and pilot.** Add reporting, blocking, reviewer audit logs, account deletion, retention policy and a support contact. Blocked pairs lose contact access immediately. Test with separate student, graduate and reviewer accounts on mobile and desktop. Test backup restoration and concurrent submissions. Recruit consenting alumni before opening student invitations. Never invent profiles to fill empty searches.
5. **Expansion.** Monitor searches with no results by campus and company, median response time, acceptance rate among decided requests, and reports per 100 requests. Recruit in gaps before inviting more students. Expand to all campuses once reviewers and support are in place. Add optional notifications and saved searches based on pilot feedback.

## Decisions before launch

- Who can verify former students and handle disputes at each campus?
- Should professionals outside the NIT community ever be allowed to browse? The proposed default restricts discovery to verified NIT members.
- Will the network only introduce people, or also track completed referrals? The proposed pilot stops at introduction.

## Starter status

Run `npm test` from this folder with Node 24. No installation or external database is required. The starter includes a SQLite schema, two read queries, social link validation, a request decision policy and four tests. It has no authentication integration, production migration runner or deployed API. The tests use synthetic data in memory. Treat the release checks above as remaining work.
