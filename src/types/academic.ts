export type UserRole = 'student' | 'mentor';

export type ScreenRoute =
  | 'landing'
  | 'welcome'
  | 'student-login'
  | 'mentor-login'
  | 'overview'
  | 'subjects'
  | 'subject-detail'
  | 'assignments'
  | 'progress'
  | 'assistant'
  | 'student-profile'
  | 'mentor-profile'
  | 'settings';

export type SubjectType = 'Theory' | 'Practical';

export interface FacultyRecord {
  id: string;
  name: string;
  designation: string;
  department: string;
  photoUrl: string;
}

export interface SubjectEntity {
  id: string;
  owner_id: string;
  assigned_mentor_id: string;
  course_code: string;
  name: string;
  subject_type: SubjectType;
  target_attendance: number;
  faculty_id: string;
  faculty_name: string;
  faculty_profile_photo: string;
  quiz_status: string;
}

export interface AttendanceEntity {
  id: string;
  subject_id: string;
  owner_id: string;
  assigned_mentor_id: string;
  date: string;
  present: boolean;
  note: string;
}

export interface MarkEntity {
  id: string;
  subject_id: string;
  owner_id: string;
  assigned_mentor_id: string;
  title: string;
  score: number;
  maximum: number;
  recorded_at: string;
}

export interface AssignmentEntity {
  id: string;
  subject_id: string;
  owner_id: string;
  assigned_mentor_id: string;
  title: string;
  due_at: string;
  completed: boolean;
  kind: 'assignment' | 'quiz';
}

export interface SubjectComputedView {
  subject: SubjectEntity;
  faculty: FacultyRecord;
  attendanceRecords: AttendanceEntity[];
  presentCount: number;
  totalAttendance: number;
  attendancePercentage: number | null;
  targetMet: boolean | null;
  marksRecords: MarkEntity[];
  totalObtainedMarks: number;
  totalMaximumMarks: number;
  marksPercentage: number | null;
  assignmentRecords: AssignmentEntity[];
  pendingAssignments: AssignmentEntity[];
  completedAssignments: AssignmentEntity[];
  pendingQuizzes: AssignmentEntity[];
}

export interface SubjectItem {
  id: string;
  courseCode?: string;
  subjectType?: SubjectType;
  facultyId?: string;
  facultyName?: string;
  facultyPhoto?: string;
  targetAttendance?: number;
  quizStatus?: string;
  name: string;
  present: number;
  total: number;
  marks: number;
  maxMarks: number;
  note: string;
}

export type AssignmentStatus = 'Pending' | 'Overdue' | 'Completed';

export interface AssignmentItem {
  id: string;
  subjectId?: string;
  title: string;
  subject: string;
  due: string;
  completed?: boolean;
  kind?: 'assignment' | 'quiz';
  status: AssignmentStatus;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  label: string;
  text: string;
  isError?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  type: 'warning' | 'error' | 'info';
  read: boolean;
}

export interface StudentRecord {
  id: string;
  uid?: string;
  name: string;
  rollNo: string;
  email: string;
  program: string;
  avatarUrl: string;
  contactNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  branch?: string;
  section?: string;
  year?: string;
  semester?: string;
  batch?: string;
  mentorName?: string;
  assignedMentorId?: string;
  attendanceTarget?: number;
  subjects: SubjectItem[];
  assignments: AssignmentItem[];
  weeklyHours: number[];
}

export interface MentorProfile {
  id: string;
  uid?: string;
  name: string;
  facultyId: string;
  email: string;
  designation: string;
  avatarUrl: string;
  contactNumber: string;
  department: string;
  officeRoom: string;
  officeHours: string;
  specialization: string;
  qualifications: string;
  experience: string;
  session: string;
  assignedSection: string;
  studentBatch: string;
}

export interface StudySessionState {
  isOpen: boolean;
  subjectName: string;
  durationMinutes: number;
  secondsRemaining: number;
  isRunning: boolean;
}
