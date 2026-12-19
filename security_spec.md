# Security Specification: Kindred Mood Companion

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the authenticated, email-verified owner where `request.auth.uid == userId`.
2. A `MoodEntry` at `/users/{userId}/moodEntries/{entryId}` cannot exist without an existing parent `/users/{userId}` document belonging to `request.auth.uid` (Master Gate).
3. `userId` and `createdAt` on both entities are immutable after creation and validated against `request.auth.uid` and `request.time`.
4. All string fields enforce explicit `.size()` caps synced verbatim with `firebase-blueprint.json` (`displayName` <= 80, `note` <= 500, `boosterUsed` <= 60).
5. `mood` is strictly constrained to `['calm', 'okay', 'energized', 'tired', 'stressed']` and `energy` is strictly an integer in `1..5`.
6. No blanket reads or client-delegated `list` rules exist: `list` on `/users/{userId}/moodEntries` enforces `userId == request.auth.uid` on the bound path wildcard AND `resource.data.userId == request.auth.uid`.
7. Default-deny catch-all closes all unlisted paths (including `/test/connection`).

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read/write**: Reading `/users/alice/moodEntries` with `auth == null`.
2. **Cross-user read**: Authenticated user `bob` reading `/users/alice/moodEntries/e1`.
3. **Cross-user list**: Authenticated user `bob` listing `/users/alice/moodEntries`.
4. **Identity spoofing**: User `alice` creating `/users/alice/moodEntries/e1` with `{ userId: "bob", ... }`.
5. **Shadow / ghost field on create**: User `alice` creating a mood entry with extra key `{ isAdmin: true }`.
6. **Shadow / ghost field on update**: User `alice` updating `note` while injecting `{ verified: true }`.
7. **Unverified email write**: Creating a mood entry with `auth.token.email_verified == false`.
8. **Invalid mood enum**: Creating `{ mood: "diagnosed_depressed", ... }` outside the 5 allowed values.
9. **Energy out of bounds**: Creating `{ energy: 99 }` or `{ energy: "high" }`.
10. **Oversized note (DoW)**: Creating a mood entry with a 600-character `note` (> 500 cap).
11. **ID poisoning**: Creating `/users/alice/moodEntries/` with a 200-char or symbol-heavy ID (`bad$id`).
12. **Timestamp spoofing / immutability breach**: Creating with client-supplied past `createdAt`, or updating `createdAt`/`userId`.

## 3. Verification Matrix
- `DRAFT_firestore.rules` is linted with `@firebase/eslint-plugin-security-rules`.
- Once zero lint errors and all Dirty Dozen vectors are blocked by explicit boolean gates, rules are promoted verbatim to `firestore.rules` and deployed via `DeployRules`.
