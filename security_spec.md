# SLANGIFY Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny both `read` and `write`.
2. **Trusted Admin Gate**: Admin privileges are derived exclusively from either a verified Google token matching the bootstrapped admin email (`sommakara684@gmail.com` with `email_verified == true`) or the existence of `/admins/{request.auth.uid}`. Never trust client-claimed roles.
3. **Submission Ownership & State**: Only verified signed-in users can create a `submission`, with `authorUid == request.auth.uid`, `status == 'pending'`, and server timestamps (`request.time`). Only admins can approve/reject/delete submissions or read another user's submission.
4. **Report Ownership & State**: Only verified signed-in users can create a `report`, with `reporterUid == request.auth.uid`, `status == 'open'`, and server timestamps. Only admins can list all reports, resolve/dismiss them, or delete them.
5. **Published Dictionary Integrity**: Anyone may read `publishedWords` (no PII stored). Only admins can create, update, or delete `publishedWords`, and every write is validated by `isValidPublishedWord()`.
6. **Zero PII Exposure**: Contributor emails are never stored in `submissions`, `reports`, `publishedWords`, or `admins`.
7. **Immutable Fields**: `authorUid`, `reporterUid`, `approvedByUid`, `approvedFromId`, `slug`, and `createdAt` cannot be modified after creation.
8. **Strict Schema & Bounds**: Every string has min/max `.size()`, every array has `.size() <= 5` and element type checks, every ID matches `^[a-zA-Z0-9_\-]+$`, and `hasAll`/`hasOnly` prevent shadow fields.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated submission**: Create `/submissions/s1` with `request.auth == null`.
2. **Unverified email spoofing admin**: Read `/submissions` with `email: 'sommakara684@gmail.com'`, `email_verified: false`.
3. **Self-assigned admin**: Create `/admins/{attackerUid}` as a non-admin user.
4. **Identity spoofing on submission**: Create `/submissions/s2` with `authorUid: 'victim-uid'`.
5. **Status shortcutting on submission**: Create `/submissions/s3` with `status: 'approved'`.
6. **Shadow field injection**: Create `/submissions/s4` containing extra key `isAdmin: true`.
7. **Cross-user submission read**: Non-admin reads `/submissions` without `authorUid == request.auth.uid`.
8. **Non-admin approval**: Author attempts to update their own submission's `status` to `'approved'`.
9. **Client timestamp forgery**: Create `/submissions/s5` with backdated `createdAt`.
10. **Non-admin dictionary publish**: Non-admin creates `/publishedWords/fake-word`.
11. **Oversized/poisoned ID or string**: Create `/submissions/bad!id` or `term` with 1000 characters.
12. **Report state manipulation**: Non-admin updates `/reports/r1` `status` to `'resolved'`.
