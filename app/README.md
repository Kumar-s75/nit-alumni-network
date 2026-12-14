# Planned App Router routes

| Page | Access | Purpose |
| --- | --- | --- |
| / | Everyone with site access | Explain the network and start sign-in. No directory data. |
| /join | Signed-in | Submit an affiliation and see review status. |
| /directory | Verified members | Filter alumni across campuses. |
| /alumni/[slug] | Verified, unblocked members | View an opted-in profile and open the request form. |
| /me | Owner | Manage profile, visibility, external links and availability. |
| /requests | Verified participants | Switch between incoming and sent requests. |
| /review | Authorized reviewers | Review campus evidence and reports within assigned scope. |

Use server-rendered reads and server actions or route handlers for mutations. Never trust a member ID supplied as the acting user. Return only the fields needed by the view.

| Mutation | Contract |
| --- | --- |
| POST /api/affiliations | Accept campus, kind, branch and year. Always start pending. |
| PATCH /api/me | Allow only editable profile fields. Never accept verification state. |
| POST /api/requests | Accept recipient slug, job URL and note. Return 409 on a pending duplicate and 429 on rate limit. |
| PATCH /api/requests/[id] | Accept a decision. Check participant, current state and block status in the write. |
| POST /api/blocks | Block a target, hide both profiles from each other and close pending requests between them. |
| POST /api/reports | Record a reason and target privately for review. |
| PATCH /api/review/[id] | Require reviewer scope, persist the decision and append an audit record. |

Use private, uncached responses for personal data. Test attempts to read other members’ inboxes and edit other profiles before pilot launch.
