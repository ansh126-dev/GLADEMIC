import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { OFFICIAL_COURSE_CATALOG, OFFICIAL_FACULTY_MAP } from '../data/initialAcademicData';
import {
  buildSubjectDocumentId,
  computeSubjectViews,
  correctAttendanceEntry,
  createAssignmentEntry,
  createMarkEntry,
  deleteAssignmentEntry,
  deleteMarkEntry,
  normalizeAttendanceDoc,
  submitClassAttendanceBatch,
  toLegacyAssignmentItems,
  toLegacySubjectItems,
  toggleAssignmentEntry,
  updateSubjectSettings,
  type SubmitAttendanceBatchResult,
} from '../lib/academicRepository';
import {
  buildDefaultSubjects,
  fetchAuthenticatedUserProfile,
  persistMentorDocPatch,
  persistStudentDocPatch,
  registerMentorAccount,
  registerStudentAccount,
  signInWithRole,
  signOutAccount,
  type MentorRegistrationInput,
  type StudentRegistrationInput,
} from '../lib/authService';
import {
  auth,
  db,
  FIREBASE_CONSTRAINTS,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  AssignmentEntity,
  AttendanceEntity,
  AttendanceStatus,
  ChatMessage,
  FacultyRecord,
  MarkEntity,
  MentorProfile,
  NotificationItem,
  ScreenRoute,
  StudentRecord,
  StudySessionState,
  SubjectComputedView,
  SubjectEntity,
  UserRole,
} from '../types/academic';

export interface StudentEditableProfile {
  avatarUrl?: string;
  contactNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
}

export interface MentorEditableProfile {
  avatarUrl?: string;
  contactNumber?: string;
  department?: string;
  officeRoom?: string;
  officeHours?: string;
  specialization?: string;
  qualifications?: string;
  experience?: string;
}

const THEME_STORAGE_KEY = 'glademic_theme';

function getInitialDarkMode(): boolean {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === 'dark') return true;
    if (savedTheme === 'light') return false;
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
  } catch {
    // Ignore storage/matchMedia errors
  }
  return false;
}

const VALID_ROUTES: ScreenRoute[] = [
  'landing',
  'welcome',
  'student-login',
  'mentor-login',
  'overview',
  'subjects',
  'subject-detail',
  'attendance',
  'assignments',
  'progress',
  'assistant',
  'student-profile',
  'mentor-profile',
  'settings',
];

const PUBLIC_ROUTES: ScreenRoute[] = [
  'landing',
  'welcome',
  'student-login',
  'mentor-login',
];

function extractRouteFromUrl(): ScreenRoute | null {
  try {
    const hash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
    const path = window.location.pathname.replace(/^\/+/, '').trim().toLowerCase();
    const candidate = hash || path;
    if (!candidate) return null;
    if (VALID_ROUTES.includes(candidate as ScreenRoute)) {
      return candidate as ScreenRoute;
    }
  } catch {
    // Ignore URL parsing errors
  }
  return null;
}

function getInitialRoute(): ScreenRoute {
  const fromUrl = extractRouteFromUrl();
  if (fromUrl && PUBLIC_ROUTES.includes(fromUrl)) {
    return fromUrl;
  }
  return 'landing';
}

interface GlademicContextValue {
  authReady: boolean;
  profileLoading: boolean;
  firebaseUser: User | null;
  role: UserRole | null;
  route: ScreenRoute;
  setRoute: (route: ScreenRoute) => void;
  loginWithCredentials: (
    expectedRole: UserRole,
    identifier: string,
    password: string,
    rememberMe: boolean
  ) => Promise<void>;
  registerStudent: (
    input: StudentRegistrationInput,
    rememberMe: boolean
  ) => Promise<void>;
  registerMentor: (
    input: MentorRegistrationInput,
    rememberMe: boolean
  ) => Promise<void>;
  logout: () => Promise<void>;
  students: StudentRecord[];
  activeStudent: StudentRecord | null;
  mentorProfile: MentorProfile | null;
  updateStudentProfile: (updates: StudentEditableProfile) => Promise<void>;
  updateMentorProfile: (updates: MentorEditableProfile) => Promise<void>;
  setActiveStudentId: (id: string) => void;
  attendanceTarget: number;
  setAttendanceTarget: (target: number) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  // Normalized Academic Collections & Computed Subject Views
  subjectEntities: SubjectEntity[];
  attendanceEntities: AttendanceEntity[];
  markEntities: MarkEntity[];
  assignmentEntities: AssignmentEntity[];
  facultyDirectory: Record<string, FacultyRecord>;
  activeSubjectViews: SubjectComputedView[];
  selectedSubjectId: string;
  openSubjectDetails: (subjectId: string) => void;
  // Teacher-Controlled Attendance Mutations (Mentor Role Only)
  submitMentorAttendanceBatch: (input: {
    courseCode: string;
    date: string;
    session: string;
    defaultNote?: string;
    entries: Array<{ studentId: string; status: AttendanceStatus; note?: string }>;
  }) => Promise<SubmitAttendanceBatchResult>;
  correctMentorAttendanceRecord: (input: {
    record: AttendanceEntity;
    nextStatus: AttendanceStatus;
    reason: string;
    note?: string;
  }) => Promise<AttendanceEntity>;
  // Granular Academic CRUD Mutations (Marks / Assignments / Subject Target)
  addMarkRecord: (
    subjectId: string,
    input: { title: string; score: number; maximum: number; recorded_at?: string }
  ) => Promise<void>;
  removeMarkRecord: (id: string) => Promise<void>;
  updateSubjectTarget: (
    subjectId: string,
    targetAttendance: number,
    quizStatus?: string
  ) => Promise<void>;
  adjustMarks: (subjectId: string, delta: number) => Promise<void>;
  addAssignment: (
    title: string,
    subjectOrId: string,
    due: string,
    kind?: 'assignment' | 'quiz'
  ) => Promise<void>;
  toggleAssignmentStatus: (assignmentId: string) => Promise<void>;
  deleteAssignment: (assignmentId: string) => Promise<void>;
  // Study Session & Priorities
  studySession: StudySessionState;
  openStudySession: (subjectName?: string, minutes?: number) => void;
  closeStudySession: () => void;
  toggleStudySessionRunning: () => void;
  resetStudySession: () => void;
  setStudyDuration: (minutes: number) => void;
  setStudySubject: (subjectName: string) => void;
  logStudyMinutes: (minutes: number) => void;
  inProgressPriorities: Record<string, boolean>;
  togglePriorityInProgress: (priorityKey: string) => void;
  chatMessages: ChatMessage[];
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  resetAcademicData: () => Promise<void>;
}

const GlademicContext = createContext<GlademicContextValue | null>(null);

export function GlademicProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [route, setRouteState] = useState<ScreenRoute>(() => getInitialRoute());

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [activeStudentId, setActiveStudentId] = useState<string>('');
  const [mentorProfile, setMentorProfile] = useState<MentorProfile | null>(null);

  const [subjectEntities, setSubjectEntities] = useState<SubjectEntity[]>([]);
  const [attendanceEntities, setAttendanceEntities] = useState<AttendanceEntity[]>([]);
  const [markEntities, setMarkEntities] = useState<MarkEntity[]>([]);
  const [assignmentEntities, setAssignmentEntities] = useState<AssignmentEntity[]>([]);
  const [facultyDirectory, setFacultyDirectory] = useState<Record<string, FacultyRecord>>(
    () => ({ ...OFFICIAL_FACULTY_MAP })
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');

  const [attendanceTarget, setAttendanceTargetState] = useState<number>(75);
  const [darkMode, setDarkMode] = useState<boolean>(() => getInitialDarkMode());
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [inProgressPriorities, setInProgressPriorities] = useState<Record<string, boolean>>({});

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'assistant',
      label: 'GLADEMIC Study Assistant',
      text: 'Ask me about your attendance progress, internal marks, or upcoming coursework deadlines across your 8 official GLA University subjects.',
    },
  ]);

  const [studySession, setStudySession] = useState<StudySessionState>({
    isOpen: false,
    subjectName: 'Digital Electronics and Embedded Systems',
    durationMinutes: 45,
    secondsRemaining: 45 * 60,
    isRunning: false,
  });

  // Prevents onAuthStateChanged from reading Firestore mid-signup before setDoc completes
  const authOperationInFlightRef = useRef(false);

  const buildNotificationsFromStudent = useCallback(
    (stu: StudentRecord | null, target: number): NotificationItem[] => {
      if (!stu) return [];
      const items: NotificationItem[] = [];
      const lowSubs = stu.subjects.filter(
        (s) => s.total > 0 && Math.round((s.present / s.total) * 100) < (s.targetAttendance ?? target)
      );
      if (lowSubs.length > 0) {
        const sub = lowSubs[0];
        const pct = Math.round((sub.present / sub.total) * 100);
        const effTarget = sub.targetAttendance ?? target;
        items.push({
          id: `att-${sub.id}`,
          title: `Attendance below ${effTarget}% target`,
          detail: `${sub.name} is at ${pct}% (${sub.present}/${sub.total}).`,
          time: 'Live',
          type: 'error',
          read: false,
        });
      }
      const overdue = stu.assignments.find((a) => a.status === 'Overdue');
      if (overdue) {
        items.push({
          id: `asg-${overdue.id}`,
          title: 'Overdue assignment reminder',
          detail: `${overdue.title} (${overdue.subject}) was due ${overdue.due}.`,
          time: 'Live',
          type: 'warning',
          read: false,
        });
      }
      return items;
    },
    []
  );

  const syncUserProfileState = useCallback(
    async (user: User, preferredRoute?: ScreenRoute) => {
      setProfileLoading(true);
      try {
        const loaded = await fetchAuthenticatedUserProfile(user);
        if (!loaded.role) {
          setRole(null);
          setStudents([]);
          setActiveStudentId('');
          setMentorProfile(null);
          setSubjectEntities([]);
          setAttendanceEntities([]);
          setMarkEntities([]);
          setAssignmentEntities([]);
          setSelectedSubjectId('');
          setNotifications([]);
          return;
        }

        setSubjectEntities(loaded.subjects);
        setAttendanceEntities(loaded.attendance);
        setMarkEntities(loaded.marks);
        setAssignmentEntities(loaded.assignments);
        setFacultyDirectory(
          Object.keys(loaded.facultyMap).length > 0
            ? loaded.facultyMap
            : { ...OFFICIAL_FACULTY_MAP }
        );

        if (loaded.role === 'student' && loaded.student) {
          setRole('student');
          setStudents([loaded.student]);
          setActiveStudentId(loaded.student.id);
          setMentorProfile(null);
          const target = loaded.student.attendanceTarget ?? 75;
          setAttendanceTargetState(target);
          setNotifications(buildNotificationsFromStudent(loaded.student, target));
          setStudySession((prev) => ({
            ...prev,
            subjectName: loaded.student!.subjects[0]?.name || prev.subjectName,
          }));
        } else if (loaded.role === 'mentor' && loaded.mentor) {
          setRole('mentor');
          setMentorProfile(loaded.mentor);
          setStudents(loaded.assignedStudents);
          setActiveStudentId(loaded.assignedStudents[0]?.id || '');
          setAttendanceTargetState(75);
          setNotifications(buildNotificationsFromStudent(loaded.assignedStudents[0] || null, 75));
        }

        const firstSubjectId = loaded.subjects[0]?.id || '';
        setSelectedSubjectId((prev) =>
          prev && loaded.subjects.some((s) => s.id === prev) ? prev : firstSubjectId
        );

        setRouteState((prevRoute) => {
          if (preferredRoute) return preferredRoute;
          const urlRoute = extractRouteFromUrl();
          if (urlRoute && !PUBLIC_ROUTES.includes(urlRoute)) {
            if (loaded.role === 'student' && urlRoute === 'mentor-profile') {
              return 'student-profile';
            }
            if (loaded.role === 'mentor' && urlRoute === 'student-profile') {
              return 'mentor-profile';
            }
            if (urlRoute === 'subject-detail' && loaded.subjects.length === 0) {
              return 'subjects';
            }
            return urlRoute;
          }
          if (PUBLIC_ROUTES.includes(prevRoute)) {
            return 'overview';
          }
          return prevRoute;
        });
      } finally {
        setProfileLoading(false);
      }
    },
    [buildNotificationsFromStudent]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setRole(null);
        setStudents([]);
        setActiveStudentId('');
        setMentorProfile(null);
        setSubjectEntities([]);
        setAttendanceEntities([]);
        setMarkEntities([]);
        setAssignmentEntities([]);
        setSelectedSubjectId('');
        setNotifications([]);
        setRouteState((prev) => (PUBLIC_ROUTES.includes(prev) ? prev : 'landing'));
        setAuthReady(true);
        return;
      }

      if (!authOperationInFlightRef.current) {
        try {
          await syncUserProfileState(user);
        } catch (err) {
          console.error('Failed to load authenticated profile:', err);
        }
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [syncUserProfileState]);

  // Real-time Firestore listener so student attendance dashboards & mentor logs stay auto-updated
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !role) return;

    const scopeField = role === 'mentor' ? 'assigned_mentor_id' : 'owner_id';
    const q = query(
      collection(db, 'attendance'),
      where(scopeField, '==', firebaseUser.uid),
      limit(role === 'mentor' ? 1000 : 500)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const nextAttendance = snapshot.docs
          .map((d) => normalizeAttendanceDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => {
            const dateCmp = b.date.localeCompare(a.date);
            return dateCmp !== 0 ? dateCmp : b.markedAtIso.localeCompare(a.markedAtIso);
          });
        setAttendanceEntities(nextAttendance);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'attendance');
      }
    );

    return () => unsubscribe();
  }, [authReady, firebaseUser?.uid, role]);

  // Keep student summary arrays synchronized reactively whenever normalized collections change
  useEffect(() => {
    if (!role || subjectEntities.length === 0) return;
    setStudents((prev) => {
      if (prev.length === 0) return prev;
      let anyUpdated = false;
      const next = prev.map((stu) => {
        const stuSubs = subjectEntities.filter((s) => s.owner_id === stu.id);
        if (stuSubs.length === 0) return stu;
        const stuAtt = attendanceEntities.filter((a) => a.owner_id === stu.id);
        const stuMrk = markEntities.filter((m) => m.owner_id === stu.id);
        const stuAsg = assignmentEntities.filter((a) => a.owner_id === stu.id);
        const views = computeSubjectViews(
          stuSubs,
          stuAtt,
          stuMrk,
          stuAsg,
          facultyDirectory
        );
        anyUpdated = true;
        return {
          ...stu,
          subjects: toLegacySubjectItems(views),
          assignments: toLegacyAssignmentItems(stuAsg, stuSubs),
        };
      });
      return anyUpdated ? next : prev;
    });
  }, [
    role,
    subjectEntities,
    attendanceEntities,
    markEntities,
    assignmentEntities,
    facultyDirectory,
  ]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    if (!studySession.isRunning) return;
    const timer = window.setInterval(() => {
      setStudySession((prev) => {
        if (!prev.isRunning) return prev;
        if (prev.secondsRemaining <= 1) {
          return { ...prev, secondsRemaining: 0, isRunning: false };
        }
        return { ...prev, secondsRemaining: prev.secondsRemaining - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [studySession.isRunning]);

  useEffect(() => {
    try {
      const targetHash = `#/${route}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
    } catch {
      // Ignore history errors
    }
  }, [route]);

  useEffect(() => {
    const handleHashOrPop = () => {
      const next = extractRouteFromUrl();
      if (!next) return;
      if (!role) {
        if (PUBLIC_ROUTES.includes(next)) {
          setRouteState(next);
        } else {
          setRouteState('landing');
        }
        return;
      }
      setRouteState(next);
    };
    window.addEventListener('hashchange', handleHashOrPop);
    window.addEventListener('popstate', handleHashOrPop);
    return () => {
      window.removeEventListener('hashchange', handleHashOrPop);
      window.removeEventListener('popstate', handleHashOrPop);
    };
  }, [role]);

  const activeStudent = useMemo<StudentRecord | null>(() => {
    if (students.length === 0) return null;
    return students.find((s) => s.id === activeStudentId) || students[0];
  }, [students, activeStudentId]);

  useEffect(() => {
    if (!role) {
      setNotifications([]);
      return;
    }
    const target = activeStudent?.attendanceTarget ?? attendanceTarget;
    setNotifications(buildNotificationsFromStudent(activeStudent, target));
  }, [role, activeStudent, attendanceTarget, buildNotificationsFromStudent]);

  // Dynamically derive the 8 SubjectComputedView cards for the active student (or mentor curriculum view when 0 assigned students)
  const activeSubjectViews = useMemo<SubjectComputedView[]>(() => {
    if (activeStudent) {
      const stuSubjects = subjectEntities.filter((s) => s.owner_id === activeStudent.id);
      if (stuSubjects.length > 0) {
        const stuAttendance = attendanceEntities.filter((a) => a.owner_id === activeStudent.id);
        const stuMarks = markEntities.filter((m) => m.owner_id === activeStudent.id);
        const stuAssignments = assignmentEntities.filter((a) => a.owner_id === activeStudent.id);
        return computeSubjectViews(
          stuSubjects,
          stuAttendance,
          stuMarks,
          stuAssignments,
          facultyDirectory
        );
      }
      const fallbackSubjects: SubjectEntity[] = activeStudent.subjects.map((sub, idx) => {
        const cat = OFFICIAL_COURSE_CATALOG[idx];
        return {
          id: sub.id,
          owner_id: activeStudent.id,
          assigned_mentor_id: activeStudent.assignedMentorId || '',
          course_code: sub.courseCode || cat?.courseCode || 'COURSE',
          name: sub.name,
          subject_type: sub.subjectType || cat?.subjectType || 'Theory',
          target_attendance: sub.targetAttendance ?? activeStudent.attendanceTarget ?? 75,
          faculty_id: sub.facultyId || cat?.facultyId || 'fac_unassigned',
          faculty_name: sub.facultyName || cat?.facultyName || 'Course Faculty',
          faculty_profile_photo: sub.facultyPhoto || '',
          quiz_status: sub.quizStatus || '',
        };
      });
      return computeSubjectViews(fallbackSubjects, [], [], [], facultyDirectory);
    }

    if (role === 'mentor') {
      const catalogEntities: SubjectEntity[] = OFFICIAL_COURSE_CATALOG.map((c) => ({
        id: buildSubjectDocumentId('catalog', c.codeSlug),
        owner_id: '',
        assigned_mentor_id: mentorProfile?.id || '',
        course_code: c.courseCode,
        name: c.name,
        subject_type: c.subjectType,
        target_attendance: 75,
        faculty_id: c.facultyId,
        faculty_name: c.facultyName,
        faculty_profile_photo: '',
        quiz_status: '',
      }));
      return computeSubjectViews(catalogEntities, [], [], [], facultyDirectory);
    }

    return [];
  }, [
    activeStudent,
    role,
    mentorProfile?.id,
    subjectEntities,
    attendanceEntities,
    markEntities,
    assignmentEntities,
    facultyDirectory,
  ]);

  const syncLegacyStudentFromCollections = useCallback(
    (
      studentId: string,
      nextSubjects: SubjectEntity[],
      nextAttendance: AttendanceEntity[],
      nextMarks: MarkEntity[],
      nextAssignments: AssignmentEntity[]
    ) => {
      const stuSubs = nextSubjects.filter((s) => s.owner_id === studentId);
      const stuAtt = nextAttendance.filter((a) => a.owner_id === studentId);
      const stuMrk = nextMarks.filter((m) => m.owner_id === studentId);
      const stuAsg = nextAssignments.filter((a) => a.owner_id === studentId);
      const views = computeSubjectViews(
        stuSubs,
        stuAtt,
        stuMrk,
        stuAsg,
        facultyDirectory
      );
      const legacySubs = toLegacySubjectItems(views);
      const legacyAsg = toLegacyAssignmentItems(stuAsg, stuSubs);

      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== studentId) return s;
          return {
            ...s,
            subjects: legacySubs.length > 0 ? legacySubs : s.subjects,
            assignments: legacyAsg,
          };
        })
      );
    },
    [facultyDirectory]
  );

  const setRoute = (nextRoute: ScreenRoute) => {
    setRouteState(nextRoute);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openSubjectDetails = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setRoute('subject-detail');
  };

  const loginWithCredentials = async (
    expectedRole: UserRole,
    identifier: string,
    password: string,
    rememberMe: boolean
  ) => {
    authOperationInFlightRef.current = true;
    try {
      const user = await signInWithRole(expectedRole, identifier, password, rememberMe);
      setFirebaseUser(user);
      await syncUserProfileState(user, 'overview');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } finally {
      authOperationInFlightRef.current = false;
    }
  };

  const registerStudent = async (
    input: StudentRegistrationInput,
    rememberMe: boolean
  ) => {
    authOperationInFlightRef.current = true;
    try {
      const user = await registerStudentAccount(input, rememberMe);
      setFirebaseUser(user);
      await syncUserProfileState(user, 'overview');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } finally {
      authOperationInFlightRef.current = false;
    }
  };

  const registerMentor = async (
    input: MentorRegistrationInput,
    rememberMe: boolean
  ) => {
    authOperationInFlightRef.current = true;
    try {
      const user = await registerMentorAccount(input, rememberMe);
      setFirebaseUser(user);
      await syncUserProfileState(user, 'overview');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } finally {
      authOperationInFlightRef.current = false;
    }
  };

  const logout = async () => {
    setGlobalSearch('');
    await signOutAccount();
    setRole(null);
    setStudents([]);
    setActiveStudentId('');
    setMentorProfile(null);
    setSubjectEntities([]);
    setAttendanceEntities([]);
    setMarkEntities([]);
    setAssignmentEntities([]);
    setSelectedSubjectId('');
    setNotifications([]);
    setRouteState('landing');
  };

  const updateStudentProfile = async (updates: StudentEditableProfile) => {
    if (role !== 'student' || !activeStudent) return;
    const sanitized: Record<string, string> = {};
    if (updates.avatarUrl !== undefined) {
      sanitized.avatarUrl = updates.avatarUrl.slice(0, FIREBASE_CONSTRAINTS.avatarMaxLength);
    }
    if (updates.contactNumber !== undefined) {
      sanitized.contactNumber = updates.contactNumber.trim().slice(0, FIREBASE_CONSTRAINTS.contactMax);
    }
    if (updates.dateOfBirth !== undefined) {
      sanitized.dateOfBirth = updates.dateOfBirth.trim().slice(0, FIREBASE_CONSTRAINTS.dobMax);
    }
    if (updates.gender !== undefined) {
      sanitized.gender = updates.gender.trim().slice(0, FIREBASE_CONSTRAINTS.genderMax);
    }
    if (updates.address !== undefined) {
      sanitized.address = updates.address.trim().slice(0, FIREBASE_CONSTRAINTS.addressMax);
    }

    await persistStudentDocPatch(activeStudent.id, sanitized);
    setStudents((prev) =>
      prev.map((s) => (s.id === activeStudent.id ? { ...s, ...sanitized } : s))
    );
  };

  const updateMentorProfile = async (updates: MentorEditableProfile) => {
    if (role !== 'mentor' || !mentorProfile) return;
    const sanitized: Record<string, string> = {};
    if (updates.avatarUrl !== undefined) {
      sanitized.avatarUrl = updates.avatarUrl.slice(0, FIREBASE_CONSTRAINTS.avatarMaxLength);
    }
    if (updates.contactNumber !== undefined) {
      sanitized.contactNumber = updates.contactNumber.trim().slice(0, FIREBASE_CONSTRAINTS.contactMax);
    }
    if (updates.department !== undefined) {
      sanitized.department = updates.department.trim().slice(0, FIREBASE_CONSTRAINTS.departmentMax);
    }
    if (updates.officeRoom !== undefined) {
      sanitized.officeRoom = updates.officeRoom.trim().slice(0, FIREBASE_CONSTRAINTS.officeRoomMax);
    }
    if (updates.officeHours !== undefined) {
      sanitized.officeHours = updates.officeHours.trim().slice(0, FIREBASE_CONSTRAINTS.officeHoursMax);
    }
    if (updates.specialization !== undefined) {
      sanitized.specialization = updates.specialization
        .trim()
        .slice(0, FIREBASE_CONSTRAINTS.specializationMax);
    }
    if (updates.qualifications !== undefined) {
      sanitized.qualifications = updates.qualifications
        .trim()
        .slice(0, FIREBASE_CONSTRAINTS.qualificationsMax);
    }
    if (updates.experience !== undefined) {
      sanitized.experience = updates.experience.trim().slice(0, FIREBASE_CONSTRAINTS.experienceMax);
    }

    await persistMentorDocPatch(mentorProfile.id, sanitized);
    setMentorProfile((prev) => (prev ? { ...prev, ...sanitized } : prev));
  };

  const setAttendanceTarget = (target: number) => {
    const clamped = Math.max(50, Math.min(95, target));
    setAttendanceTargetState(clamped);
    if (role === 'student' && activeStudent) {
      void persistStudentDocPatch(activeStudent.id, { attendanceTarget: clamped }).catch((err) =>
        console.error('Failed to persist attendanceTarget:', err)
      );
      const stuSubs = subjectEntities.filter((s) => s.owner_id === activeStudent.id);
      void Promise.all(
        stuSubs.map((s) =>
          updateSubjectSettings(s.id, { target_attendance: clamped }).catch(() => {})
        )
      );
      setSubjectEntities((prev) =>
        prev.map((s) =>
          s.owner_id === activeStudent.id ? { ...s, target_attendance: clamped } : s
        )
      );
      setStudents((prev) =>
        prev.map((s) =>
          s.id === activeStudent.id ? { ...s, attendanceTarget: clamped } : s
        )
      );
    }
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const findSubjectEntity = useCallback(
    (subjectIdOrName: string): SubjectEntity | undefined => {
      const stuId = activeStudent?.id;
      const scoped = stuId
        ? subjectEntities.filter((s) => s.owner_id === stuId)
        : subjectEntities;
      return (
        scoped.find((s) => s.id === subjectIdOrName) ||
        scoped.find((s) => s.name === subjectIdOrName) ||
        scoped.find((s) => s.course_code === subjectIdOrName)
      );
    },
    [activeStudent?.id, subjectEntities]
  );

  // Teacher-Controlled Batch Attendance Submission (Mentor Role Strictly Required)
  const submitMentorAttendanceBatch = async (input: {
    courseCode: string;
    date: string;
    session: string;
    defaultNote?: string;
    entries: Array<{ studentId: string; status: AttendanceStatus; note?: string }>;
  }): Promise<SubmitAttendanceBatchResult> => {
    if (role !== 'mentor' || !mentorProfile || !firebaseUser?.uid) {
      throw new Error('Only authorized faculty mentors can record class attendance.');
    }

    const batchEntries = input.entries
      .map((entry) => {
        const subject = subjectEntities.find(
          (s) => s.owner_id === entry.studentId && s.course_code === input.courseCode
        );
        if (!subject) return null;
        return {
          studentId: entry.studentId,
          subject,
          status: entry.status,
          note: entry.note,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (batchEntries.length === 0) {
      throw new Error(
        'No enrolled subject records found for the selected students. Please ensure students have linked your Mentor UID.'
      );
    }

    const result = await submitClassAttendanceBatch({
      mentorUid: firebaseUser.uid,
      mentorName: mentorProfile.name,
      date: input.date,
      session: input.session,
      defaultNote: input.defaultNote,
      entries: batchEntries,
    });

    if (result.createdRecords.length > 0) {
      setAttendanceEntities((prev) => {
        const merged = [...result.createdRecords, ...prev];
        return merged.sort((a, b) => {
          const dateCmp = b.date.localeCompare(a.date);
          return dateCmp !== 0 ? dateCmp : b.markedAtIso.localeCompare(a.markedAtIso);
        });
      });
    }

    return result;
  };

  // Authorized Mentor Attendance Correction with Audit History
  const correctMentorAttendanceRecord = async (input: {
    record: AttendanceEntity;
    nextStatus: AttendanceStatus;
    reason: string;
    note?: string;
  }): Promise<AttendanceEntity> => {
    if (role !== 'mentor' || !mentorProfile || !firebaseUser?.uid) {
      throw new Error('Only authorized faculty mentors can modify submitted attendance records.');
    }

    const updated = await correctAttendanceEntry({
      record: input.record,
      nextStatus: input.nextStatus,
      mentorUid: firebaseUser.uid,
      mentorName: mentorProfile.name,
      reason: input.reason,
      note: input.note,
    });

    setAttendanceEntities((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );

    return updated;
  };

  const addMarkRecord = async (
    subjectId: string,
    input: { title: string; score: number; maximum: number; recorded_at?: string }
  ) => {
    const subject = findSubjectEntity(subjectId);
    if (!subject || !subject.owner_id) return;
    const created = await createMarkEntry({
      subject,
      title: input.title,
      score: input.score,
      maximum: input.maximum,
      recorded_at: input.recorded_at,
    });
    const nextMarks = [created, ...markEntities];
    setMarkEntities(nextMarks);
    syncLegacyStudentFromCollections(
      subject.owner_id,
      subjectEntities,
      attendanceEntities,
      nextMarks,
      assignmentEntities
    );
  };

  const removeMarkRecord = async (id: string) => {
    const target = markEntities.find((m) => m.id === id);
    await deleteMarkEntry(id);
    const nextMarks = markEntities.filter((m) => m.id !== id);
    setMarkEntities(nextMarks);
    if (target) {
      syncLegacyStudentFromCollections(
        target.owner_id,
        subjectEntities,
        attendanceEntities,
        nextMarks,
        assignmentEntities
      );
    }
  };

  const updateSubjectTarget = async (
    subjectId: string,
    targetAttendance: number,
    quizStatus?: string
  ) => {
    const subject = findSubjectEntity(subjectId);
    if (!subject || !subject.owner_id) return;
    const clamped = Math.max(50, Math.min(95, targetAttendance));
    await updateSubjectSettings(subject.id, {
      target_attendance: clamped,
      quiz_status: quizStatus,
    });
    const nextSubjects = subjectEntities.map((s) =>
      s.id === subject.id
        ? {
            ...s,
            target_attendance: clamped,
            quiz_status: quizStatus !== undefined ? quizStatus : s.quiz_status,
          }
        : s
    );
    setSubjectEntities(nextSubjects);
    syncLegacyStudentFromCollections(
      subject.owner_id,
      nextSubjects,
      attendanceEntities,
      markEntities,
      assignmentEntities
    );
  };

  const adjustMarks = async (subjectId: string, delta: number) => {
    const subject = findSubjectEntity(subjectId);
    if (!subject || !subject.owner_id) return;
    const existing = markEntities.filter((m) => m.subject_id === subject.id);
    const defaultMax = subject.subject_type === 'Practical' ? 50 : 100;
    const currentTotal = existing.reduce((s, m) => s + m.score, 0);
    const nextScore = Math.max(0, Math.min(defaultMax, currentTotal + delta));
    if (existing.length === 0) {
      await addMarkRecord(subject.id, {
        title: 'Internal Assessment',
        score: Math.max(0, delta),
        maximum: defaultMax,
      });
    } else {
      await addMarkRecord(subject.id, {
        title: `Assessment Adjustment (${delta >= 0 ? `+${delta}` : delta})`,
        score: Math.max(0, Math.min(defaultMax, nextScore - currentTotal)),
        maximum: defaultMax,
      });
    }
  };

  const addAssignment = async (
    title: string,
    subjectOrId: string,
    due: string,
    kind: 'assignment' | 'quiz' = 'assignment'
  ) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const subject = findSubjectEntity(subjectOrId);
    if (!subject || !subject.owner_id) return;

    const created = await createAssignmentEntry({
      subject,
      title: trimmed,
      due_at: due.trim() || new Date().toISOString().slice(0, 10),
      completed: false,
      kind,
    });
    const nextAssignments = [created, ...assignmentEntities];
    setAssignmentEntities(nextAssignments);
    syncLegacyStudentFromCollections(
      subject.owner_id,
      subjectEntities,
      attendanceEntities,
      markEntities,
      nextAssignments
    );
  };

  const toggleAssignmentStatus = async (assignmentId: string) => {
    const record = assignmentEntities.find((a) => a.id === assignmentId);
    if (!record) return;
    const updated = await toggleAssignmentEntry(record);
    const nextAssignments = assignmentEntities.map((a) =>
      a.id === updated.id ? updated : a
    );
    setAssignmentEntities(nextAssignments);
    syncLegacyStudentFromCollections(
      record.owner_id,
      subjectEntities,
      attendanceEntities,
      markEntities,
      nextAssignments
    );
  };

  const deleteAssignment = async (assignmentId: string) => {
    const target = assignmentEntities.find((a) => a.id === assignmentId);
    await deleteAssignmentEntry(assignmentId);
    const nextAssignments = assignmentEntities.filter((a) => a.id !== assignmentId);
    setAssignmentEntities(nextAssignments);
    if (target) {
      syncLegacyStudentFromCollections(
        target.owner_id,
        subjectEntities,
        attendanceEntities,
        markEntities,
        nextAssignments
      );
    }
  };

  const openStudySession = (subjectName?: string, minutes = 45) => {
    const defaultSubject =
      subjectName ||
      activeStudent?.subjects[0]?.name ||
      'Digital Electronics and Embedded Systems';
    setStudySession({
      isOpen: true,
      subjectName: defaultSubject,
      durationMinutes: minutes,
      secondsRemaining: minutes * 60,
      isRunning: true,
    });
  };

  const closeStudySession = () => {
    setStudySession((prev) => ({ ...prev, isOpen: false, isRunning: false }));
  };

  const toggleStudySessionRunning = () => {
    setStudySession((prev) => ({ ...prev, isRunning: !prev.isRunning }));
  };

  const resetStudySession = () => {
    setStudySession((prev) => ({
      ...prev,
      isRunning: false,
      secondsRemaining: prev.durationMinutes * 60,
    }));
  };

  const setStudyDuration = (minutes: number) => {
    setStudySession((prev) => ({
      ...prev,
      durationMinutes: minutes,
      secondsRemaining: minutes * 60,
      isRunning: false,
    }));
  };

  const setStudySubject = (subjectName: string) => {
    setStudySession((prev) => ({ ...prev, subjectName }));
  };

  const logStudyMinutes = (minutes: number) => {
    const hrsToAdd = Number((minutes / 60).toFixed(1));
    if (hrsToAdd <= 0 || role !== 'student' || !activeStudent) return;
    const nextHours = [...activeStudent.weeklyHours];
    nextHours[nextHours.length - 1] = Number(
      (nextHours[nextHours.length - 1] + hrsToAdd).toFixed(1)
    );
    setStudents((prev) =>
      prev.map((s) =>
        s.id === activeStudent.id ? { ...s, weeklyHours: nextHours } : s
      )
    );
    void persistStudentDocPatch(activeStudent.id, { weeklyHours: nextHours }).catch((err) =>
      console.error('Failed to sync weeklyHours to Firestore:', err)
    );
  };

  const togglePriorityInProgress = (priorityKey: string) => {
    setInProgressPriorities((prev) => ({
      ...prev,
      [priorityKey]: !prev[priorityKey],
    }));
  };

  const resetAcademicData = async () => {
    if (role !== 'student' || !activeStudent) return;
    const stuId = activeStudent.id;
    const stuAtt = attendanceEntities.filter((a) => a.owner_id === stuId);
    const stuMrk = markEntities.filter((m) => m.owner_id === stuId);
    const stuAsg = assignmentEntities.filter((a) => a.owner_id === stuId);
    const stuSubs = subjectEntities.filter((s) => s.owner_id === stuId);

    // Teacher-controlled attendance is intentionally NEVER deleted by student reset
    await Promise.all([
      ...stuMrk.map((m) => deleteMarkEntry(m.id)),
      ...stuAsg.map((a) => deleteAssignmentEntry(a.id)),
      ...stuSubs.map((s) =>
        updateSubjectSettings(s.id, { target_attendance: 75, quiz_status: '' })
      ),
    ]);

    const viewsAfterReset = computeSubjectViews(
      stuSubs.map((s) => ({ ...s, target_attendance: 75, quiz_status: '' })),
      stuAtt,
      [],
      [],
      facultyDirectory
    );
    const freshSubjects =
      viewsAfterReset.length > 0 ? toLegacySubjectItems(viewsAfterReset) : buildDefaultSubjects();
    const freshHours = [0, 0, 0, 0, 0, 0, 0];
    await persistStudentDocPatch(stuId, {
      subjects: freshSubjects,
      assignments: [],
      weeklyHours: freshHours,
      attendanceTarget: 75,
    });

    const nextSubs = subjectEntities.map((s) =>
      s.owner_id === stuId
        ? { ...s, target_attendance: 75, quiz_status: '' }
        : s
    );
    setSubjectEntities(nextSubs);
    setMarkEntities((prev) => prev.filter((m) => m.owner_id !== stuId));
    setAssignmentEntities((prev) => prev.filter((a) => a.owner_id !== stuId));
    setAttendanceTargetState(75);
    syncLegacyStudentFromCollections(stuId, nextSubs, stuAtt, [], []);
    setStudents((prev) =>
      prev.map((s) =>
        s.id === stuId
          ? {
              ...s,
              weeklyHours: freshHours,
              attendanceTarget: 75,
            }
          : s
      )
    );
  };

  return (
    <GlademicContext.Provider
      value={{
        authReady,
        profileLoading,
        firebaseUser,
        role,
        route,
        setRoute,
        loginWithCredentials,
        registerStudent,
        registerMentor,
        logout,
        students,
        activeStudent,
        mentorProfile,
        updateStudentProfile,
        updateMentorProfile,
        setActiveStudentId,
        attendanceTarget,
        setAttendanceTarget,
        darkMode,
        setDarkMode,
        globalSearch,
        setGlobalSearch,
        notifications,
        markAllNotificationsRead,
        subjectEntities,
        attendanceEntities,
        markEntities,
        assignmentEntities,
        facultyDirectory,
        activeSubjectViews,
        selectedSubjectId,
        openSubjectDetails,
        submitMentorAttendanceBatch,
        correctMentorAttendanceRecord,
        addMarkRecord,
        removeMarkRecord,
        updateSubjectTarget,
        adjustMarks,
        addAssignment,
        toggleAssignmentStatus,
        deleteAssignment,
        studySession,
        openStudySession,
        closeStudySession,
        toggleStudySessionRunning,
        resetStudySession,
        setStudyDuration,
        setStudySubject,
        logStudyMinutes,
        inProgressPriorities,
        togglePriorityInProgress,
        chatMessages,
        setChatMessages,
        resetAcademicData,
      }}
    >
      {children}
    </GlademicContext.Provider>
  );
}

export function useGlademic() {
  const ctx = useContext(GlademicContext);
  if (!ctx) throw new Error('useGlademic must be used inside GlademicProvider');
  return ctx;
}
