# Security Specification: RoktoBondhu Platform

## 1. Data Invariants
- **Public vs Private PII Separation**: `/users/{userId}` stores only public donor discovery metadata (name, blood group, district, upazila, availability, donation count, badge). Personal PII (`phone`, `email`, `address`, `gender`, `age`) is isolated in `/users/{userId}/private/info` readable only by `isOwner(userId)` or `isAdmin()`.
- **Identity Integrity**: Every created document (`users`, `blood_requests`, `comments`, `stories`, `hospitals`, `messages`, `reports`) enforces that the author/owner UID equals `request.auth.uid`.
- **Conversation Participant Invariant**: Only authenticated users whose UID is in `participantIds` (size 2, distinct IDs) can read, list, or message in `/conversations/{conversationId}`.
- **Message Immutability**: Messages cannot be edited after creation; only the recipient may mark `status` (`delivered`, `read`) and `readAt`.
- **Verified Admin Access**: Admin privilege requires `request.auth.token.email_verified == true` for the configured admin email or presence in `/admins/{uid}`.
- **Donation Application Privacy & State Integrity**: `/donation_applications/{applicationId}` requires `donorUserId == request.auth.uid` on create, requires health & voluntary consent flags to be true, isolates read/list to the donor (`donorUserId`), target request owner (`targetRequestOwnerId`), or `isAdmin()`, and locks terminal states (`completed`/`cancelled`) for non-admins.

## 2. Threat Coverage
1. Identity spoofing across donors, blood requests, stories, hospitals, comments, reports, donation applications, and chat messages is blocked by `request.auth.uid` checks.
2. Ghost field injection is blocked by strict `hasAll` and `hasOnly` schema validators (`isValidUserProfile`, `isValidPrivateInfo`, `isValidBloodRequest`, `isValidDonationApplication`, `isValidStory`, `isValidHospital`, `isValidConversation`, `isValidMessage`, `isValidReport`).
3. Private PII (`phone`, `email`, `address`, `contactPhone` in donation applications) cannot be listed or read by unrelated third-party users.
4. Blanket reads on private conversations, donation applications, and reports are denied.
5. Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) rejects unknown paths.
