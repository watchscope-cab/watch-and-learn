# Security Specification: Digi-MBS User Database

## Collections & Ownership Model
Master source of truth: `/users/{userId}` where `userId == request.auth.uid`.
App Owner / Admin: verified email matching `uae00751@gmail.com` (`request.auth.token.email_verified == true`).

Every child subcollection (`/appState`, `/solverHistory`, `/customProblems`, `/books`, `/books/{bookId}/exercises`) enforces:
1. **Read access**:
   - Regular users can ONLY read (`get` / `list`) their own documents (`isOwner(userId)`).
   - App Owner (`isAdmin()`) has read-only access to inspect all users' profiles and saved data via the owner-only `USERs` button.
   - Regular users are strictly denied from listing `/users` or reading any other user's documents.
2. **Write access**:
   - Strictly owner-only (`isOwner(userId)`). Nobody can write into another user's documents or create database records for someone else.
3. **Master Gate**: Parent `/users/{userId}` document must exist and have `uid == request.auth.uid` on child writes (`create`, `update`). For `/exercises`, parent `/books/{bookId}` must also exist and belong to `request.auth.uid`.
4. **Query Enforcer**:
   - `/users` `allow list`: `isSignedIn() && isAdmin()` (verified owner email only).
   - `/users/{userId}/solverHistory`, `/customProblems`, `/books`, and `/books/{bookId}/exercises` `allow list`: `isSignedIn() && ((isOwner(userId) && resource.data.uid == request.auth.uid) || isAdmin())`.

## Data Invariants
1. `/users/{userId}`: Exact keys allowlist; PII is strictly owner or verified admin only; only `['name', 'updatedAt']` mutable.
2. `/users/{userId}/appState/{stateId}`: Only `stateId == 'workspace'`; exact keys allowlist including `selectedClass` (int 0–12) and `activeTab` allowing `'book'`; `completedProblemIds` max 500 strings; `boardProblems` max 30 maps.
3. `/users/{userId}/solverHistory/{entryId}`: Exact keys allowlist; `label` 1–200 chars; `problems` max 30 maps.
4. `/users/{userId}/customProblems/{problemId}`: Exact keys allowlist; `difficulty` in `['Foundation', 'Intermediate', 'Challenge']`; `acceptedAnswers` max 20 strings.
5. `/users/{userId}/books/{bookId}`: Exact keys allowlist; `classLevel` int 1–12; `pageCount` int 0–2000; `chapters` max 60 strings; `totalExercises`/`totalExamples`/`totalQuestions` ints 0–5000.
6. `/users/{userId}/books/{bookId}/exercises/{exerciseId}`: Exact keys allowlist; parent book exists & owned by caller; `order` int 0–500; `relatedExamples` max 20 maps; `questions` max 100 maps; `pageNumber` int 0–2000.

## Dirty Dozen Adversarial Payloads (all must be PERMISSION_DENIED)
1. **Unauthenticated read/write**: `auth = null` accessing `/users/alice/books/b1`.
2. **Cross-user read**: `auth.uid = 'bob'` reading `/users/alice/books/b1/exercises/ex1`.
3. **Cross-user list without filter**: `auth.uid = 'bob'` listing `/users/alice/books`.
4. **Non-admin profile collection scrape**: `bob@example.com` attempting `list` on `/users`.
5. **Unverified admin email spoof**: `uae00751@gmail.com` with `email_verified = false` listing `/users`.
6. **Orphan exercise write**: writing `/users/alice/books/missing/exercises/ex1` without existing parent book.
7. **Invalid class level**: writing `selectedClass: 15` or `classLevel: 0` on a book.
8. **Shadow field on create**: adding `isAdmin: true` to a book or exercise document.
9. **Shadow field on update**: updating workspace state with extra field `tier: 'pro'`.
10. **Array flooding**: writing `relatedExamples` with 21 items or `questions` with 101 items or `chapters` with 61 items.
11. **Immutable field tampering**: modifying `bookId`, `exerciseId`, `uid`, or `createdAt` after create.
12. **Admin cross-user write**: verified admin attempting to overwrite `/users/alice/books/b1`.
