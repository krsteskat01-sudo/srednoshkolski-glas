/**
 * FIRESTORE DATA MODEL — Средношколски Глас
 *
 * This file is documentation only — it is not executed.
 * It describes every collection, document shape, field requirements,
 * indexes, privacy, and inter-collection relationships.
 *
 * Collections:
 *  1. profiles          — one doc per registered user (linked to Firebase Auth UID)
 *  2. schools           — list of schools users can belong to
 *  3. forums            — top-level categories (e.g. "Математика", "Спорт")
 *  4. posts             — threads created inside a forum
 *  5. comments          — replies to a post (flat list, supports one level of nesting via parentId)
 *  6. upvotes           — one doc per (user + target) pair; prevents duplicate voting
 *  7. reports           — content reports submitted by users
 *  8. actionLog         — every admin/moderator action (audit trail)
 *  9. attachments       — metadata for uploaded files linked to posts or comments
 * 10. follows           — placeholder: which threads a user follows (MVP stub)
 */

// ---------------------------------------------------------------------------
// 1. PROFILES
// ---------------------------------------------------------------------------
// Collection: "profiles"
// Document ID: Firebase Auth UID  (e.g. "abc123xyz")
//
// What comes from Firebase Auth (read-only, never store duplicates):
//   - uid          → used as the document ID
//   - email        → stored here for admin lookup only (PRIVATE)
//   - photoURL     → used as default avatar suggestion during signup
//
// Privacy:
//   PUBLIC  — pseudonym, schoolId, schoolName, year, avatarUrl, createdAt, postCount, commentCount
//   PRIVATE — email, sanctions, role (role is also verified via custom claims server-side)
//
// Relationships:
//   - schoolId → schools/{schoolId}
//   - posts authored: query posts where authorId == uid
//   - comments authored: query comments where authorId == uid

const profileDocExample = {
  // --- identity (public) ---
  pseudonym:    "SilverFox42",          // unique, chosen at signup, shown everywhere
  schoolId:     "school_001",           // ref to schools collection
  schoolName:   "СУGS Браќа Миладиновци", // denormalized for fast display (no extra read)
  year:         3,                      // optional: grade year 1–4, null if not set
  avatarUrl:    "https://...",          // optional custom avatar URL
  createdAt:    "Timestamp",            // when the account was created
  postCount:    12,                     // incremented on post create/delete (for profile display)
  commentCount: 47,

  // --- private / admin-only fields ---
  email:        "user@example.com",     // PRIVATE — only admins should read this
  role:         "user",                 // "user" | "moderator" | "admin"
                                        // WARNING: this field alone is NOT sufficient for
                                        // security — Firebase Custom Claims are the ground truth.
                                        // This field is only for UI display purposes.
                                        // Security rules use request.auth.token.role (custom claim).

  sanctions: [
    // Each element is an embedded sanction object.
    // Stored as an array on the profile so admins can see full history.
    {
      type:      "warning",             // "warning" | "temp_ban" | "ban"
      reason:    "Несоодветен јазик",
      issuedBy:  "adminUID_here",       // UID of the admin who issued the sanction
      issuedAt:  "Timestamp",
      expiresAt: null,                  // null = permanent ban / no expiry; Timestamp for temp bans
    }
  ],
}

// Required fields at document creation:
//   pseudonym, schoolId, schoolName, createdAt, role = "user"
//   sanctions = []  (empty array)
//   postCount = 0, commentCount = 0

// Indexes needed:
//   - pseudonym ASC  (for uniqueness check during signup)
//   - schoolId ASC   (for listing all users of a school — admin feature)


// ---------------------------------------------------------------------------
// 2. SCHOOLS
// ---------------------------------------------------------------------------
// Collection: "schools"
// Document ID: auto-generated or slug (e.g. "sugs-braka-miladinovci")
//
// Privacy: fully PUBLIC (anyone can read the school list)
// Written by: admins only (pre-populated list, not user-created)

const schoolDocExample = {
  name:     "СУGS Браќа Миладиновци",  // full official name
  city:     "Скопје",
  region:   "Вардарски",
  type:     "општинско",               // "општинско" | "државно" | "приватно"
  memberCount: 134,                    // denormalized count of registered users from this school
}

// Required fields: name, city
// Indexes: city ASC, name ASC  (for dropdown search during signup)


// ---------------------------------------------------------------------------
// 3. FORUMS
// ---------------------------------------------------------------------------
// Collection: "forums"
// Document ID: slug (e.g. "matematika", "sport", "slobodno-vreme")
//
// Privacy: fully PUBLIC
// Written by: admins only

const forumDocExample = {
  name:        "Математика",
  slug:        "matematika",           // used in URL: /f/matematika
  description: "Задачи, испити, совети за математика",
  iconEmoji:   "📐",                   // optional decorative icon
  order:       1,                      // display order in sidebar
  postCount:   88,                     // denormalized — updated on post create/delete
  createdAt:   "Timestamp",
}

// Required fields: name, slug, order
// Indexes: order ASC  (for sidebar list)


// ---------------------------------------------------------------------------
// 4. POSTS  (a.k.a. Threads)
// ---------------------------------------------------------------------------
// Collection: "posts"
// Document ID: auto-generated
//
// Privacy:
//   PUBLIC  — all fields except removed/removedBy/removalReason when content is visible
//   If removed == true → body should be replaced with placeholder text in UI,
//                         but the doc still exists for admin audit purposes.
//
// Relationships:
//   - forumId   → forums/{forumId}
//   - authorId  → profiles/{authorId}   (denormalize pseudonym + schoolName for display)

const postDocExample = {
  // --- content ---
  title:       "Кои се најдобрите ресурси за подготовка за матура?",
  body:        "Барам PDF-ови или видеа...",  // markdown or plain text
  forumId:     "matematika",
  forumName:   "Математика",                  // denormalized to avoid extra read on feed

  // --- author (denormalized for display — do NOT store email here) ---
  authorId:    "abc123xyz",                   // Firebase Auth UID
  authorPseudonym: "SilverFox42",             // copied from profile at post creation
  authorSchool:    "СУGS Браќа Миладиновци",  // copied from profile at post creation

  // --- metadata ---
  createdAt:   "Timestamp",
  updatedAt:   "Timestamp",                   // set when user edits their post
  commentCount: 5,                            // denormalized
  upvoteCount:  23,                           // denormalized

  // --- moderation ---
  removed:        false,                      // true = soft-deleted by admin
  removedBy:      null,                       // UID of admin who removed it
  removedAt:      null,
  removalReason:  null,
  pinned:         false,                      // admins can pin a post to top of forum
  locked:         false,                      // admins can lock — no new comments allowed
}

// Required fields at creation:
//   title, body, forumId, forumName, authorId, authorPseudonym, authorSchool, createdAt
//   commentCount = 0, upvoteCount = 0, removed = false, pinned = false, locked = false

// Indexes needed (composite):
//   - forumId ASC + createdAt DESC        (feed: newest in forum)
//   - forumId ASC + upvoteCount DESC      (feed: top posts in forum)
//   - authorId ASC + createdAt DESC       (user profile: their posts)
//   - removed ASC + createdAt DESC        (admin: all non-removed posts)


// ---------------------------------------------------------------------------
// 5. COMMENTS
// ---------------------------------------------------------------------------
// Collection: "comments"
// Document ID: auto-generated
//
// Privacy: PUBLIC (same soft-delete rule as posts)
// Note: MVP supports flat comments with optional one level of replies via parentId.

const commentDocExample = {
  postId:    "post_abc",              // which post this comment belongs to
  parentId:  null,                    // null = top-level comment; set to another comment's ID for reply

  // --- author (denormalized) ---
  authorId:       "abc123xyz",
  authorPseudonym: "SilverFox42",
  authorSchool:    "СУGS Браќа Миладиновци",

  // --- content ---
  body:      "Пробај ја страницата math.mk...",
  createdAt: "Timestamp",
  updatedAt: "Timestamp",
  upvoteCount: 4,

  // --- moderation ---
  removed:       false,
  removedBy:     null,
  removedAt:     null,
  removalReason: null,
}

// Required fields at creation:
//   postId, authorId, authorPseudonym, authorSchool, body, createdAt
//   parentId = null, upvoteCount = 0, removed = false

// Indexes needed (composite):
//   - postId ASC + createdAt ASC          (load all comments for a post, oldest first)
//   - postId ASC + parentId ASC + createdAt ASC  (load replies for a comment)
//   - authorId ASC + createdAt DESC       (user profile: their comments)


// ---------------------------------------------------------------------------
// 6. UPVOTES
// ---------------------------------------------------------------------------
// Collection: "upvotes"
// Document ID: "{userId}_{targetType}_{targetId}"
//              e.g. "abc123xyz_post_xyz789"
//              Using a deterministic ID prevents duplicates (setDoc with merge: false).
//
// Privacy: PRIVATE — users should not see who upvoted what
// Note: to check if a user already upvoted: getDoc("upvotes/{uid}_{type}_{targetId}")
//       To toggle: if doc exists → delete it (remove upvote); if not → create it (add upvote)

const upvoteDocExample = {
  userId:     "abc123xyz",
  targetType: "post",        // "post" | "comment"
  targetId:   "post_xyz789",
  createdAt:  "Timestamp",
}

// Required fields: userId, targetType, targetId, createdAt
// No extra indexes needed — document ID is the lookup key.


// ---------------------------------------------------------------------------
// 7. REPORTS
// ---------------------------------------------------------------------------
// Collection: "reports"
// Document ID: auto-generated
//
// Privacy: PRIVATE — only admins/moderators can read
// Relationships:
//   - reportedBy → profiles/{uid}
//   - targetId   → posts/{id} or comments/{id} depending on targetType

const reportDocExample = {
  targetType:  "post",               // "post" | "comment"
  targetId:    "post_xyz789",        // ID of the reported content
  reason:      "hate_speech",        // "spam" | "hate_speech" | "misinformation" | "inappropriate" | "other"
  description: "Корисникот пишува навредливи зборови...",  // optional extra context from reporter
  reportedBy:  "abc123xyz",          // UID of the user who reported
  status:      "pending",            // "pending" | "resolved" | "dismissed"

  // filled in when resolved:
  resolvedAt:  null,
  resolvedBy:  null,                 // UID of admin/moderator who handled it
  action:      null,                 // "dismiss" | "remove_content" | "warn_user" | "ban_user"
  note:        null,                 // optional admin note about the decision

  createdAt:   "Timestamp",
}

// Required fields at creation:
//   targetType, targetId, reason, reportedBy, status = "pending", createdAt

// Indexes needed (composite):
//   - status ASC + createdAt DESC   (admin panel: pending reports queue)
//   - targetId ASC                  (check if content already has open reports)
//   - reportedBy ASC + createdAt DESC  (prevent spam reporting — rate limit check)


// ---------------------------------------------------------------------------
// 8. ACTION LOG  (Moderation Audit Trail)
// ---------------------------------------------------------------------------
// Collection: "actionLog"
// Document ID: auto-generated
//
// Privacy: PRIVATE — only admins/moderators can read
// Purpose: every moderation decision is logged here. Never delete entries.

const actionLogDocExample = {
  action:      "remove_post",        // "remove_post" | "remove_comment" | "warn" |
                                     // "temp_ban" | "ban" | "dismiss_report" | "pin_post" | "lock_post"
  targetType:  "post",               // "post" | "comment" | "user"
  targetId:    "post_xyz789",        // ID of the affected content (if applicable)
  targetUser:  "userId_of_author",   // UID of the user whose content/account was affected
  performedBy: "adminUID_here",      // UID of the admin/moderator who took the action
  reason:      "Нарушување на правилата",
  note:        "Корисникот беше предупреден претходно.",  // optional
  reportId:    "report_abc",         // optional: which report triggered this action
  createdAt:   "Timestamp",
}

// Required fields: action, performedBy, createdAt
// Indexes needed:
//   - targetUser ASC + createdAt DESC  (admin: view history for a specific user)
//   - performedBy ASC + createdAt DESC (admin: view actions taken by a moderator)
//   - createdAt DESC                   (admin: full chronological log)


// ---------------------------------------------------------------------------
// 9. ATTACHMENTS
// ---------------------------------------------------------------------------
// Collection: "attachments"
// Document ID: auto-generated
//
// Privacy: PUBLIC (file URL is public if accessible via Firebase Storage)
// Purpose: stores metadata about uploaded files. Actual files live in Firebase Storage.
// Relationships: linkedTo references a post or comment document.

const attachmentDocExample = {
  linkedType: "post",              // "post" | "comment"
  linkedId:   "post_xyz789",       // ID of the post or comment this file belongs to
  uploadedBy: "abc123xyz",         // UID of uploader
  fileName:   "zadaca-2024.pdf",   // original file name
  fileType:   "application/pdf",   // MIME type
  fileSize:   204800,              // bytes
  storageUrl: "https://firebasestorage.googleapis.com/...",  // download URL
  storagePath: "attachments/abc123xyz/1234567890_zadaca.pdf", // path in Storage bucket
  createdAt:  "Timestamp",
}

// Required fields: linkedType, linkedId, uploadedBy, fileName, storageUrl, storagePath, createdAt
// Indexes:
//   - linkedId ASC  (fetch all attachments for a post/comment)
//   - uploadedBy ASC  (admin: see all uploads by a user)


// ---------------------------------------------------------------------------
// 10. FOLLOWS  (MVP Placeholder)
// ---------------------------------------------------------------------------
// Collection: "follows"
// Document ID: "{userId}_{postId}"  (deterministic — prevents duplicate follows)
//
// Privacy: PRIVATE (only the user themselves needs to see their follows)
// Note: This is a placeholder for MVP. Notification logic is NOT implemented yet.
//       For now it just stores which threads a user has bookmarked/followed.

const followDocExample = {
  userId:    "abc123xyz",
  postId:    "post_xyz789",
  createdAt: "Timestamp",
}

// Required fields: userId, postId, createdAt
// Indexes:
//   - userId ASC + createdAt DESC  (show a user their followed threads)


// ---------------------------------------------------------------------------
// SUMMARY TABLE
// ---------------------------------------------------------------------------
//
// Collection     | Doc ID               | Public Read | Created By         | Notes
// ---------------|----------------------|-------------|--------------------|-----------------------
// profiles       | Auth UID             | Partial     | Auth trigger       | email/sanctions private
// schools        | slug                 | Yes         | Admin only         | pre-populated
// forums         | slug                 | Yes         | Admin only         | pre-populated
// posts          | auto                 | Yes         | Logged-in users    | soft-delete
// comments       | auto                 | Yes         | Logged-in users    | soft-delete
// upvotes        | uid_type_targetId    | No          | Logged-in users    | toggle by delete/create
// reports        | auto                 | No          | Logged-in users    | admin-read only
// actionLog      | auto                 | No          | Admin/Mod only     | immutable audit trail
// attachments    | auto                 | Yes         | Logged-in users    | metadata only
// follows        | uid_postId           | No          | Logged-in users    | MVP placeholder
//
