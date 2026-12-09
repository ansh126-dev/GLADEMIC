import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OFFICIAL_COURSE_CATALOG,
  OFFICIAL_FACULTY_MAP,
} from '../data/initialAcademicData';
import type {
  AssignmentEntity,
  AssignmentItem,
  AssignmentStatus,
  AttendanceEntity,
  FacultyRecord,
  MarkEntity,
  SubjectComputedView,
  SubjectEntity,
  SubjectItem,
  SubjectType,
} from '../types/academic';
import { db, handleFirestoreError, OperationType } from './firebase';

function sanitizeIdPart(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 60);
}

export function buildSubjectDocumentId(ownerUid: string, codeSlug: string): string {
  return `${sanitizeIdPart(ownerUid)}_${sanitizeIdPart(codeSlug)}`.slice(0, 128);
}

function normalizeSubjectDoc(id: string, raw: Record<string, unknown>): SubjectEntity {
  const courseCode = typeof raw.course_code === 'string' ? raw.course_code : '';
  const catalogMatch = OFFICIAL_COURSE_CATALOG.find(
    (c) => c.courseCode === courseCode || c.name === raw.name
  );
  const subjectType: SubjectType =
    raw.subject_type === 'Practical' || raw.subject_type === 'Theory'
      ? raw.subject_type
      : catalogMatch?.subjectType || 'Theory';

  return {
    id,
    owner_id: typeof raw.owner_id === 'string' ? raw.owner_id : '',
    assigned_mentor_id:
      typeof raw.assigned_mentor_id === 'string' ? raw.assigned_mentor_id : '',
    course_code: courseCode || catalogMatch?.courseCode || 'COURSE',
    name: typeof raw.name === 'string' ? raw.name : catalogMatch?.name || 'Subject',
    subject_type: subjectType,
    target_attendance:
      typeof raw.target_attendance === 'number' ? raw.target_attendance : 75,
    faculty_id:
      typeof raw.faculty_id === 'string' && raw.faculty_id
        ? raw.faculty_id
        : catalogMatch?.facultyId || 'fac_unassigned',
    faculty_name:
      typeof raw.faculty_name === 'string' && raw.faculty_name
        ? raw.faculty_name
        : catalogMatch?.facultyName || 'Course Faculty',
    faculty_profile_photo:
      typeof raw.faculty_profile_photo === 'string' ? raw.faculty_profile_photo : '',
    quiz_status: typeof raw.quiz_status === 'string' ? raw.quiz_status : '',
  };
}

function normalizeAttendanceDoc(id: string, raw: Record<string, unknown>): AttendanceEntity {
  return {
    id,
    subject_id: typeof raw.subject_id === 'string' ? raw.subject_id : '',
    owner_id: typeof raw.owner_id === 'string' ? raw.owner_id : '',
    assigned_mentor_id:
      typeof raw.assigned_mentor_id === 'string' ? raw.assigned_mentor_id : '',
    date: typeof raw.date === 'string' ? raw.date : '',
    present: Boolean(raw.present),
    note: typeof raw.note === 'string' ? raw.note : '',
  };
}

function normalizeMarkDoc(id: string, raw: Record<string, unknown>): MarkEntity {
  const maximum = typeof raw.maximum === 'number' && raw.maximum > 0 ? raw.maximum : 100;
  const score =
    typeof raw.score === 'number' ? Math.max(0, Math.min(maximum, raw.score)) : 0;
  return {
    id,
    subject_id: typeof raw.subject_id === 'string' ? raw.subject_id : '',
    owner_id: typeof raw.owner_id === 'string' ? raw.owner_id : '',
    assigned_mentor_id:
      typeof raw.assigned_mentor_id === 'string' ? raw.assigned_mentor_id : '',
    title: typeof raw.title === 'string' && raw.title ? raw.title : 'Assessment',
    score,
    maximum,
    recorded_at: typeof raw.recorded_at === 'string' ? raw.recorded_at : '',
  };
}

function normalizeAssignmentDoc(id: string, raw: Record<string, unknown>): AssignmentEntity {
  return {
    id,
    subject_id: typeof raw.subject_id === 'string' ? raw.subject_id : '',
    owner_id: typeof raw.owner_id === 'string' ? raw.owner_id : '',
    assigned_mentor_id:
      typeof raw.assigned_mentor_id === 'string' ? raw.assigned_mentor_id : '',
    title: typeof raw.title === 'string' ? raw.title : 'Coursework Task',
    due_at: typeof raw.due_at === 'string' ? raw.due_at : '',
    completed: Boolean(raw.completed),
    kind: raw.kind === 'quiz' ? 'quiz' : 'assignment',
  };
}

export async function fetchFacultyDirectory(): Promise<Record<string, FacultyRecord>> {
  const merged: Record<string, FacultyRecord> = { ...OFFICIAL_FACULTY_MAP };
  try {
    const q = query(
      collection(db, 'faculty'),
      where('isPublicCourseCatalog', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      merged[d.id] = {
        id: d.id,
        name: typeof data.name === 'string' ? data.name : merged[d.id]?.name || 'Faculty',
        designation:
          typeof data.designation === 'string'
            ? data.designation
            : merged[d.id]?.designation || 'Course Faculty',
        department:
          typeof data.department === 'string'
            ? data.department
            : merged[d.id]?.department || 'GLA University',
        photoUrl:
          typeof data.photoUrl === 'string'
            ? data.photoUrl
            : merged[d.id]?.photoUrl || '',
      };
    }
  } catch {
    // Fall back to official faculty directory definitions when catalog collection is empty or restricted
  }
  return merged;
}

/**
 * Ensures the student has the 8 official enrolled subjects in /subjects using deterministic
 * document IDs so duplicates can never be created. Does NOT invent attendance, marks, or assignments.
 */
export async function ensureStudentSubjectsEnrolled(
  studentUid: string,
  assignedMentorId: string,
  defaultTargetAttendance = 75
): Promise<SubjectEntity[]> {
  let existingDocs: SubjectEntity[] = [];
  try {
    const q = query(
      collection(db, 'subjects'),
      where('owner_id', '==', studentUid),
      limit(20)
    );
    const snap = await getDocs(q);
    existingDocs = snap.docs.map((d) =>
      normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'subjects');
  }

  const existingByCode = new Map(existingDocs.map((s) => [s.course_code, s]));
  const existingById = new Map(existingDocs.map((s) => [s.id, s]));

  const batch = writeBatch(db);
  let hasBatchWrites = false;
  const clampedTarget = Math.max(50, Math.min(95, defaultTargetAttendance));

  for (const course of OFFICIAL_COURSE_CATALOG) {
    const deterministicId = buildSubjectDocumentId(studentUid, course.codeSlug);
    const existing =
      existingByCode.get(course.courseCode) || existingById.get(deterministicId);

    if (!existing) {
      hasBatchWrites = true;
      batch.set(doc(db, 'subjects', deterministicId), {
        id: deterministicId,
        owner_id: studentUid,
        assigned_mentor_id: assignedMentorId || '',
        course_code: course.courseCode,
        name: course.name,
        subject_type: course.subjectType,
        target_attendance: clampedTarget,
        faculty_id: course.facultyId,
        faculty_name: course.facultyName,
        faculty_profile_photo: '',
        quiz_status: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (
      assignedMentorId &&
      existing.assigned_mentor_id !== assignedMentorId
    ) {
      hasBatchWrites = true;
      batch.update(doc(db, 'subjects', existing.id), {
        assigned_mentor_id: assignedMentorId,
        updatedAt: serverTimestamp(),
      });
    }
  }

  if (hasBatchWrites) {
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'subjects');
    }
    try {
      const q = query(
        collection(db, 'subjects'),
        where('owner_id', '==', studentUid),
        limit(20)
      );
      const snap = await getDocs(q);
      existingDocs = snap.docs.map((d) =>
        normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>)
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'subjects');
    }
  }

  // Sort deterministically in official curriculum order
  const orderMap = new Map(
    OFFICIAL_COURSE_CATALOG.map((c, idx) => [c.courseCode, idx])
  );
  return [...existingDocs].sort(
    (a, b) =>
      (orderMap.get(a.course_code) ?? 99) - (orderMap.get(b.course_code) ?? 99)
  );
}

export async function fetchAcademicRecordsForStudent(ownerUid: string): Promise<{
  subjects: SubjectEntity[];
  attendance: AttendanceEntity[];
  marks: MarkEntity[];
  assignments: AssignmentEntity[];
  facultyMap: Record<string, FacultyRecord>;
}> {
  const [facultyMap, subSnap, attSnap, markSnap, asgSnap] = await Promise.all([
    fetchFacultyDirectory(),
    getDocs(
      query(collection(db, 'subjects'), where('owner_id', '==', ownerUid), limit(25))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'subjects')),
    getDocs(
      query(collection(db, 'attendance'), where('owner_id', '==', ownerUid), limit(500))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'attendance')),
    getDocs(
      query(collection(db, 'marks'), where('owner_id', '==', ownerUid), limit(250))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'marks')),
    getDocs(
      query(collection(db, 'assignments'), where('owner_id', '==', ownerUid), limit(250))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'assignments')),
  ]);

  const orderMap = new Map(
    OFFICIAL_COURSE_CATALOG.map((c, idx) => [c.courseCode, idx])
  );

  const subjects = subSnap.docs
    .map((d) => normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>))
    .sort(
      (a, b) =>
        (orderMap.get(a.course_code) ?? 99) - (orderMap.get(b.course_code) ?? 99)
    );

  const attendance = attSnap.docs
    .map((d) => normalizeAttendanceDoc(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => b.date.localeCompare(a.date));

  const marks = markSnap.docs.map((d) =>
    normalizeMarkDoc(d.id, d.data() as Record<string, unknown>)
  );

  const assignments = asgSnap.docs.map((d) =>
    normalizeAssignmentDoc(d.id, d.data() as Record<string, unknown>)
  );

  return { subjects, attendance, marks, assignments, facultyMap };
}

export async function fetchAcademicRecordsForMentor(mentorUid: string): Promise<{
  subjects: SubjectEntity[];
  attendance: AttendanceEntity[];
  marks: MarkEntity[];
  assignments: AssignmentEntity[];
  facultyMap: Record<string, FacultyRecord>;
}> {
  const [facultyMap, subSnap, attSnap, markSnap, asgSnap] = await Promise.all([
    fetchFacultyDirectory(),
    getDocs(
      query(
        collection(db, 'subjects'),
        where('assigned_mentor_id', '==', mentorUid),
        limit(400)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'subjects')),
    getDocs(
      query(
        collection(db, 'attendance'),
        where('assigned_mentor_id', '==', mentorUid),
        limit(1000)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'attendance')),
    getDocs(
      query(
        collection(db, 'marks'),
        where('assigned_mentor_id', '==', mentorUid),
        limit(500)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'marks')),
    getDocs(
      query(
        collection(db, 'assignments'),
        where('assigned_mentor_id', '==', mentorUid),
        limit(500)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'assignments')),
  ]);

  const orderMap = new Map(
    OFFICIAL_COURSE_CATALOG.map((c, idx) => [c.courseCode, idx])
  );

  const subjects = subSnap.docs
    .map((d) => normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>))
    .sort(
      (a, b) =>
        (orderMap.get(a.course_code) ?? 99) - (orderMap.get(b.course_code) ?? 99)
    );

  const attendance = attSnap.docs
    .map((d) => normalizeAttendanceDoc(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => b.date.localeCompare(a.date));

  const marks = markSnap.docs.map((d) =>
    normalizeMarkDoc(d.id, d.data() as Record<string, unknown>)
  );

  const assignments = asgSnap.docs.map((d) =>
    normalizeAssignmentDoc(d.id, d.data() as Record<string, unknown>)
  );

  return { subjects, attendance, marks, assignments, facultyMap };
}

export async function fetchSingleSubjectDetails(
  subjectId: string,
  viewerRole: 'student' | 'mentor',
  viewerUid: string
): Promise<{
  subject: SubjectEntity | null;
  faculty: FacultyRecord | null;
  attendance: AttendanceEntity[];
  marks: MarkEntity[];
  assignments: AssignmentEntity[];
}> {
  const subjectPath = `subjects/${subjectId}`;
  let subjectSnap;
  try {
    subjectSnap = await getDoc(doc(db, 'subjects', subjectId));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, subjectPath);
  }

  if (!subjectSnap.exists()) {
    return {
      subject: null,
      faculty: null,
      attendance: [],
      marks: [],
      assignments: [],
    };
  }

  const subject = normalizeSubjectDoc(
    subjectSnap.id,
    subjectSnap.data() as Record<string, unknown>
  );
  const facultyMap = await fetchFacultyDirectory();
  const faculty = facultyMap[subject.faculty_id] || {
    id: subject.faculty_id,
    name: subject.faculty_name,
    designation:
      subject.subject_type === 'Practical' ? 'Lab & Course Faculty' : 'Course Faculty',
    department: 'GLA University',
    photoUrl: subject.faculty_profile_photo || '',
  };

  const scopeField = viewerRole === 'mentor' ? 'assigned_mentor_id' : 'owner_id';
  const scopeValue = viewerRole === 'mentor' ? viewerUid : subject.owner_id;

  const [attSnap, markSnap, asgSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, 'attendance'),
        where(scopeField, '==', scopeValue),
        limit(500)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'attendance')),
    getDocs(
      query(collection(db, 'marks'), where(scopeField, '==', scopeValue), limit(250))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'marks')),
    getDocs(
      query(
        collection(db, 'assignments'),
        where(scopeField, '==', scopeValue),
        limit(250)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'assignments')),
  ]);

  const attendance = attSnap.docs
    .map((d) => normalizeAttendanceDoc(d.id, d.data() as Record<string, unknown>))
    .filter((r) => r.subject_id === subjectId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const marks = markSnap.docs
    .map((d) => normalizeMarkDoc(d.id, d.data() as Record<string, unknown>))
    .filter((r) => r.subject_id === subjectId);

  const assignments = asgSnap.docs
    .map((d) => normalizeAssignmentDoc(d.id, d.data() as Record<string, unknown>))
    .filter((r) => r.subject_id === subjectId);

  return { subject, faculty, attendance, marks, assignments };
}

export function resolveFacultyForSubject(
  subject: SubjectEntity,
  facultyMap: Record<string, FacultyRecord>
): FacultyRecord {
  const fromCatalog = facultyMap[subject.faculty_id];
  if (fromCatalog) {
    return {
      ...fromCatalog,
      photoUrl: subject.faculty_profile_photo || fromCatalog.photoUrl || '',
    };
  }
  return {
    id: subject.faculty_id,
    name: subject.faculty_name,
    designation:
      subject.subject_type === 'Practical' ? 'Lab & Course Faculty' : 'Course Faculty',
    department: 'GLA University',
    photoUrl: subject.faculty_profile_photo || '',
  };
}

export function computeSubjectViews(
  subjects: SubjectEntity[],
  attendance: AttendanceEntity[],
  marks: MarkEntity[],
  assignments: AssignmentEntity[],
  facultyMap: Record<string, FacultyRecord>
): SubjectComputedView[] {
  return subjects.map((subject) => {
    const faculty = resolveFacultyForSubject(subject, facultyMap);
    const attendanceRecords = attendance.filter((a) => a.subject_id === subject.id);
    const presentCount = attendanceRecords.filter((a) => a.present).length;
    const totalAttendance = attendanceRecords.length;
    const attendancePercentage =
      totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : null;
    const targetMet =
      attendancePercentage !== null
        ? attendancePercentage >= subject.target_attendance
        : null;

    const marksRecords = marks.filter((m) => m.subject_id === subject.id);
    const totalObtainedMarks = marksRecords.reduce((sum, m) => sum + m.score, 0);
    const totalMaximumMarks = marksRecords.reduce((sum, m) => sum + m.maximum, 0);
    const marksPercentage =
      marksRecords.length > 0 && totalMaximumMarks > 0
        ? Math.round((totalObtainedMarks / totalMaximumMarks) * 100)
        : null;

    const assignmentRecords = assignments.filter((a) => a.subject_id === subject.id);
    const pendingAssignments = assignmentRecords.filter(
      (a) => !a.completed && a.kind !== 'quiz'
    );
    const completedAssignments = assignmentRecords.filter((a) => a.completed);
    const pendingQuizzes = assignmentRecords.filter(
      (a) => !a.completed && a.kind === 'quiz'
    );

    return {
      subject,
      faculty,
      attendanceRecords,
      presentCount,
      totalAttendance,
      attendancePercentage,
      targetMet,
      marksRecords,
      totalObtainedMarks,
      totalMaximumMarks,
      marksPercentage,
      assignmentRecords,
      pendingAssignments,
      completedAssignments,
      pendingQuizzes,
    };
  });
}

export function isDueDateOverdue(dueAt: string): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueAt.trim())) {
    const today = new Date().toISOString().slice(0, 10);
    return dueAt.trim() < today;
  }
  return false;
}

export function toLegacySubjectItems(views: SubjectComputedView[]): SubjectItem[] {
  return views.map((v) => ({
    id: v.subject.id,
    courseCode: v.subject.course_code,
    subjectType: v.subject.subject_type,
    facultyId: v.faculty.id,
    facultyName: v.faculty.name,
    facultyPhoto: v.faculty.photoUrl,
    targetAttendance: v.subject.target_attendance,
    quizStatus: v.subject.quiz_status,
    name: v.subject.name,
    present: v.presentCount,
    total: v.totalAttendance,
    marks: v.totalObtainedMarks,
    maxMarks: v.totalMaximumMarks,
    note:
      v.totalAttendance > 0
        ? `${v.subject.course_code} · ${v.subject.subject_type} · ${v.faculty.name}`
        : `${v.subject.course_code} · ${v.subject.subject_type} · ${v.faculty.name}`,
  }));
}

export function toLegacyAssignmentItems(
  assignments: AssignmentEntity[],
  subjects: SubjectEntity[]
): AssignmentItem[] {
  const subjectNameById = new Map(subjects.map((s) => [s.id, s.name]));
  return assignments.map((a) => {
    const status: AssignmentStatus = a.completed
      ? 'Completed'
      : isDueDateOverdue(a.due_at)
      ? 'Overdue'
      : 'Pending';
    return {
      id: a.id,
      subjectId: a.subject_id,
      title: a.title,
      subject: subjectNameById.get(a.subject_id) || 'Coursework',
      due: a.due_at,
      completed: a.completed,
      kind: a.kind,
      status,
    };
  });
}

export async function createAttendanceEntry(input: {
  subject: SubjectEntity;
  date: string;
  present: boolean;
  note?: string;
}): Promise<AttendanceEntity> {
  const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const cleanDate = input.date.trim().slice(0, 24) || new Date().toISOString().slice(0, 10);
  const cleanNote = (input.note || '').trim().slice(0, 160);
  const path = `attendance/${id}`;

  try {
    await setDoc(doc(db, 'attendance', id), {
      id,
      subject_id: input.subject.id,
      owner_id: input.subject.owner_id,
      assigned_mentor_id: input.subject.assigned_mentor_id || '',
      date: cleanDate,
      present: input.present,
      note: cleanNote,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    id,
    subject_id: input.subject.id,
    owner_id: input.subject.owner_id,
    assigned_mentor_id: input.subject.assigned_mentor_id || '',
    date: cleanDate,
    present: input.present,
    note: cleanNote,
  };
}

export async function toggleAttendanceEntry(
  record: AttendanceEntity
): Promise<AttendanceEntity> {
  const nextPresent = !record.present;
  const path = `attendance/${record.id}`;
  try {
    await updateDoc(doc(db, 'attendance', record.id), {
      present: nextPresent,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  return { ...record, present: nextPresent };
}

export async function deleteAttendanceEntry(id: string): Promise<void> {
  const path = `attendance/${id}`;
  try {
    await deleteDoc(doc(db, 'attendance', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createMarkEntry(input: {
  subject: SubjectEntity;
  title: string;
  score: number;
  maximum: number;
  recorded_at?: string;
}): Promise<MarkEntity> {
  const id = `mrk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const cleanTitle = input.title.trim().slice(0, 120) || 'Assessment';
  const maximum = Math.max(1, Math.min(1000, Number(input.maximum) || 100));
  const score = Math.max(0, Math.min(maximum, Number(input.score) || 0));
  const recorded_at =
    (input.recorded_at || new Date().toISOString().slice(0, 10)).trim().slice(0, 24);
  const path = `marks/${id}`;

  try {
    await setDoc(doc(db, 'marks', id), {
      id,
      subject_id: input.subject.id,
      owner_id: input.subject.owner_id,
      assigned_mentor_id: input.subject.assigned_mentor_id || '',
      title: cleanTitle,
      score,
      maximum,
      recorded_at,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    id,
    subject_id: input.subject.id,
    owner_id: input.subject.owner_id,
    assigned_mentor_id: input.subject.assigned_mentor_id || '',
    title: cleanTitle,
    score,
    maximum,
    recorded_at,
  };
}

export async function deleteMarkEntry(id: string): Promise<void> {
  const path = `marks/${id}`;
  try {
    await deleteDoc(doc(db, 'marks', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createAssignmentEntry(input: {
  subject: SubjectEntity;
  title: string;
  due_at: string;
  completed?: boolean;
  kind?: 'assignment' | 'quiz';
}): Promise<AssignmentEntity> {
  const id = `asg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const title = input.title.trim().slice(0, 140) || 'Coursework';
  const due_at =
    input.due_at.trim().slice(0, 40) || new Date().toISOString().slice(0, 10);
  const completed = Boolean(input.completed);
  const kind = input.kind === 'quiz' ? 'quiz' : 'assignment';
  const path = `assignments/${id}`;

  try {
    await setDoc(doc(db, 'assignments', id), {
      id,
      subject_id: input.subject.id,
      owner_id: input.subject.owner_id,
      assigned_mentor_id: input.subject.assigned_mentor_id || '',
      title,
      due_at,
      completed,
      kind,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    id,
    subject_id: input.subject.id,
    owner_id: input.subject.owner_id,
    assigned_mentor_id: input.subject.assigned_mentor_id || '',
    title,
    due_at,
    completed,
    kind,
  };
}

export async function toggleAssignmentEntry(
  record: AssignmentEntity
): Promise<AssignmentEntity> {
  const nextCompleted = !record.completed;
  const path = `assignments/${record.id}`;
  try {
    await updateDoc(doc(db, 'assignments', record.id), {
      completed: nextCompleted,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  return { ...record, completed: nextCompleted };
}

export async function deleteAssignmentEntry(id: string): Promise<void> {
  const path = `assignments/${id}`;
  try {
    await deleteDoc(doc(db, 'assignments', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateSubjectSettings(
  subjectId: string,
  patch: { target_attendance?: number; quiz_status?: string }
): Promise<void> {
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.target_attendance === 'number') {
    cleanPatch.target_attendance = Math.max(50, Math.min(95, patch.target_attendance));
  }
  if (typeof patch.quiz_status === 'string') {
    cleanPatch.quiz_status = patch.quiz_status.trim().slice(0, 80);
  }
  const path = `subjects/${subjectId}`;
  try {
    await updateDoc(doc(db, 'subjects', subjectId), cleanPatch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
