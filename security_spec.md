# GLADEMIC Firestore Security Specification

## 1. Data Invariants
1. A document in `/students/{studentId}` MUST belong to an authenticated user (`request.auth.uid == studentId`), have `role == "student"`, match `request.auth.token.email`, and NEVER coexist with a `/mentors/{uid}` document for the same UID.
2. A document in `/mentors/{mentorId}` MUST belong to an authenticated user (`request.auth.uid == mentorId`), have `role == "mentor"`, match `request.auth.token.email`, and NEVER coexist with a `/students/{uid}` document for the same UID.
3. Passwords or password hashes MUST NEVER appear in any Firestore document.
4. Immutable identity fields (`uid`, `role`, `email`, `rollNo`, `facultyId`, `createdAt`) MUST NOT change after creation, and `createdAt`/`updatedAt` MUST match `request.time`.
5. PII fields (`email`, `contactNumber`, `address`, `dateOfBirth`) MUST NEVER be readable by unauthenticated requests or unrelated users.
6. Collection `list` queries on `/students` MUST enforce `resource.data.uid == request.auth.uid || (isVerifiedMentor() && resource.data.assignedMentorId == request.auth.uid)`. Collection `list` queries on `/mentors` are denied (`false`).
7. Every `/subjects/{subjectId}` document MUST belong to an existing student (`owner_id == request.auth.uid` on create), have `subject_type in ['Theory', 'Practical']`, and `target_attendance` in `[50, 95]`.
8. Every `/attendance/{attendanceId}`, `/marks/{markId}`, and `/assignments/{assignmentId}` document MUST reference an existing parent `/subjects/{subject_id}` owned by the same `owner_id`, and `marks.score` MUST satisfy `0 <= score <= maximum` with `maximum > 0`.
9. Collection `list` queries on `/subjects`, `/attendance`, `/marks`, and `/assignments` MUST strictly enforce `resource.data.owner_id == request.auth.uid || (isVerifiedMentor() && resource.data.assigned_mentor_id == request.auth.uid)`.
10. `/faculty/{facultyId}` contains strictly non-PII course instructor metadata (`isPublicCourseCatalog == true`) readable only by signed-in users and immutable via client writes (`allow write: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Student Read**: `get /students/stu_1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-Student PII Read**: `get /students/stu_2` authenticated as `stu_1` -> `PERMISSION_DENIED`.
3. **UID Spoofing on Student Create**: `create /students/stu_1` with `uid: "stu_2"` as `stu_1` -> `PERMISSION_DENIED`.
4. **Role Escalation on Student Create**: `create /students/stu_1` with `role: "mentor"` -> `PERMISSION_DENIED`.
5. **Dual-Role Escalation**: Student `stu_1` attempting `create /mentors/stu_1` -> `PERMISSION_DENIED`.
6. **Ghost Field / Shadow Update (Password Leak)**: `create` or `update` on `/students/stu_1` or `/subjects/sub_1` containing `{ password: "secret" }` -> `PERMISSION_DENIED`.
7. **Immutable Field Mutation**: `update /students/stu_1` changing `rollNo`/`email`, or `update /subjects/sub_1` changing `owner_id`/`course_code` -> `PERMISSION_DENIED`.
8. **Client Timestamp Forgery**: `create /subjects/sub_1` or `/attendance/att_1` with arbitrary `createdAt` string instead of `request.time` -> `PERMISSION_DENIED`.
9. **Resource Exhaustion (ID Poisoning)**: `get /subjects/` + 200-char ID -> `PERMISSION_DENIED`.
10. **Array Overflow / Invalid Score Attack**: `update /students/stu_1` with 20 subjects, or `create /marks/m_1` with `score: 150, maximum: 100` -> `PERMISSION_DENIED`.
11. **Blanket Collection Scrape**: `list /subjects`, `list /attendance`, `list /marks`, `list /assignments` without scoped `owner_id` / `assigned_mentor_id`, or `list /mentors` -> `PERMISSION_DENIED`.
12. **Unassigned Mentor Access & Orphaned Child Write**: Mentor `m_2` attempting `get`/`create` on `/attendance` for student `stu_1` (`assignedMentorId != "m_2"`), or student creating `/marks/m_1` referencing a nonexistent `subject_id` -> `PERMISSION_DENIED`.
