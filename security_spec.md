# Security Specification: Digi-MBS User Database

## Collections & Ownership Model
Master source of truth: `/users/{userId}` where `userId == request.auth.uid`.
Every child subcollection (`/appState`, `/solverHistory`, `/customProblems`) enforces:
1. **Owner check**: `request.auth != null && request.auth.uid == userId`
2. **Master Gate**: Parent `/users/{userId}` document must exist and have `uid == request.auth.uid` on single-document writes (`create`, `update`) and `get`.
3. **Query Enforcer**: On `allow list` for `/solverHistory` and `/customProblems`, the rule verifies `isOwner(userId) && resource.data.uid == request.auth.uid`.
4. **Email/Password signup note**: Users who create a fresh account with Full Name / E-Mail / Create Password start using the app immediately before clicking a verification link, so private owner-only docs allow authenticated owners without gating on `email_verified`. Cross-user access is strictly impossible because every path and `uid` field must match `request.auth.uid`.

## Data Invariants
1. `/users/{userId}`: Exact keys `['uid', 'name', 'email', 'authProvider', 'createdAt', 'updatedAt']`; PII is strictly owner-only; `list` denied; `email` matches `request.auth.token.email` (case-insensitive); only `['name', 'updatedAt']` mutable.
2. `/users/{userId}/appState/{stateId}`: Only `stateId == 'workspace'` allowed; exact keys allowlist; `completedProblemIds` max 500 strings; `boardProblems` max 30 maps; `activeProblemIndex` and `visibleStepCount` ints 0–200; `createdAt` immutable and `== request.time` on create; `updatedAt == request.time` on create/update.
3. `/users/{userId}/solverHistory/{entryId}`: Exact keys allowlist; `entryId` matches doc ID and `^[a-zA-Z0-9_\-]+$`; `label` 1–200 chars; `savedAt` 1–40 chars; `problems` max 30 maps; `list` enforces `resource.data.uid == request.auth.uid`.
4. `/users/{userId}/customProblems/{problemId}`: Exact keys allowlist; `problemId` matches doc ID; `topicId` 1–80 chars; `difficulty` in `['Foundation', 'Intermediate', 'Challenge']`; `prompt` 1–1000 chars; `acceptedAnswers` max 20 strings; `hint` 0–500 chars; `solution` is a map; `list` enforces `resource.data.uid == request.auth.uid`.

## Dirty Dozen Adversarial Payloads (all must be PERMISSION_DENIED)
1. **Unauthenticated read/write**: `auth = null` accessing `/users/alice/appState/workspace`.
2. **Cross-user read**: `auth.uid = 'bob'` reading `/users/alice/solverHistory/h1`.
3. **Cross-user list without filter**: `auth.uid = 'bob'` listing `/users/alice/customProblems`.
4. **Profile collection scrape**: any user attempting `list` on `/users`.
5. **Identity spoofing**: `auth.uid = 'bob'` creating `/users/alice/appState/workspace` with `uid: 'alice'`.
6. **Email spoofing**: creating `/users/alice` with `email` different from `request.auth.token.email`.
7. **Shadow field on create**: adding `isAdmin: true` or `role: 'admin'` to any document.
8. **Shadow field on update**: updating workspace state with extra field `tier: 'pro'`.
9. **Array flooding**: writing `completedProblemIds` with 501 items or `boardProblems` with 31 items.
10. **Value poisoning on update**: setting `theme: 'neon'` or `activeProblemIndex: -5` or `fontSize: 99`.
11. **Immutable field tampering**: modifying `createdAt`, `uid`, `entryId`, or `problemId` after create.
12. **Client-forged timestamp**: passing a hardcoded date instead of `serverTimestamp()` (`request.time`).
