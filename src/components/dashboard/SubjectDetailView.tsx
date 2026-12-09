import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import { fetchSingleSubjectDetails } from '../../lib/academicRepository';
import type {
  AssignmentEntity,
  AttendanceEntity,
  FacultyRecord,
  MarkEntity,
  SubjectEntity,
} from '../../types/academic';
import { UserAvatar } from '../common/UserAvatar';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function SubjectDetailView() {
  const {
    role,
    firebaseUser,
    activeStudent,
    activeSubjectViews,
    selectedSubjectId,
    setRoute,
    addAttendanceRecord,
    toggleAttendanceRecord,
    removeAttendanceRecord,
    addMarkRecord,
    removeMarkRecord,
    addAssignment,
    toggleAssignmentStatus,
    deleteAssignment,
    updateSubjectTarget,
  } = useGlademic();

  const contextView = useMemo(
    () =>
      activeSubjectViews.find((v) => v.subject.id === selectedSubjectId) ||
      activeSubjectViews[0] ||
      null,
    [activeSubjectViews, selectedSubjectId]
  );

  const isMentorCatalogPreview =
    role === 'mentor' && !activeStudent && Boolean(contextView);

  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState('');
  const [actionFeedback, setActionFeedback] = useState('');
  const [actionError, setActionError] = useState('');
  const [remoteSnapshot, setRemoteSnapshot] = useState<{
    subject: SubjectEntity;
    faculty: FacultyRecord;
    attendance: AttendanceEntity[];
    marks: MarkEntity[];
    assignments: AssignmentEntity[];
  } | null>(null);

  // Forms state
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attPresent, setAttPresent] = useState(true);
  const [attNote, setAttNote] = useState('');
  const [savingAtt, setSavingAtt] = useState(false);

  const [markTitle, setMarkTitle] = useState('');
  const [markScore, setMarkScore] = useState('');
  const [markMax, setMarkMax] = useState('100');
  const [markDate, setMarkDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingMark, setSavingMark] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskKind, setTaskKind] = useState<'assignment' | 'quiz'>('assignment');
  const [taskDue, setTaskDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingTask, setSavingTask] = useState(false);

  const [targetInput, setTargetInput] = useState<number>(
    contextView?.subject.target_attendance ?? 75
  );
  const [quizStatusInput, setQuizStatusInput] = useState<string>(
    contextView?.subject.quiz_status ?? ''
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');

  useEffect(() => {
    if (contextView) {
      setTargetInput(contextView.subject.target_attendance);
      setQuizStatusInput(contextView.subject.quiz_status);
      setMarkMax(contextView.subject.subject_type === 'Practical' ? '50' : '100');
    }
  }, [contextView?.subject.id]);

  // Fetch authoritative single-subject details by subject.id from Firestore
  useEffect(() => {
    let cancelled = false;
    const targetId = selectedSubjectId || contextView?.subject.id;
    if (!targetId || !firebaseUser?.uid || !role || isMentorCatalogPreview) {
      setRemoteSnapshot(null);
      return;
    }

    setRemoteLoading(true);
    setRemoteError('');

    fetchSingleSubjectDetails(targetId, role, firebaseUser.uid)
      .then((res) => {
        if (cancelled) return;
        if (res.subject && res.faculty) {
          setRemoteSnapshot({
            subject: res.subject,
            faculty: res.faculty,
            attendance: res.attendance,
            marks: res.marks,
            assignments: res.assignments,
          });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setRemoteError(
          err instanceof Error ? err.message : 'Unable to refresh subject details from Firestore.'
        );
      })
      .finally(() => {
        if (!cancelled) setRemoteLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSubjectId, firebaseUser?.uid, role, isMentorCatalogPreview]);

  // Prefer live context view once loaded (it stays instantly synchronized after edits) and merge remoteSnapshot when contextView is unavailable
  const activeData = useMemo(() => {
    if (contextView) {
      return {
        subject: contextView.subject,
        faculty: contextView.faculty,
        attendanceRecords: contextView.attendanceRecords,
        marksRecords: contextView.marksRecords,
        assignmentRecords: contextView.assignmentRecords,
      };
    }
    if (remoteSnapshot) {
      return {
        subject: remoteSnapshot.subject,
        faculty: remoteSnapshot.faculty,
        attendanceRecords: remoteSnapshot.attendance,
        marksRecords: remoteSnapshot.marks,
        assignmentRecords: remoteSnapshot.assignments,
      };
    }
    return null;
  }, [contextView, remoteSnapshot]);

  const metrics = useMemo(() => {
    if (!activeData) return null;
    const presentCount = activeData.attendanceRecords.filter((a) => a.present).length;
    const totalAttendance = activeData.attendanceRecords.length;
    const attendancePercentage =
      totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : null;
    const targetMet =
      attendancePercentage !== null
        ? attendancePercentage >= activeData.subject.target_attendance
        : null;

    const totalObtained = activeData.marksRecords.reduce((s, m) => s + m.score, 0);
    const totalMaximum = activeData.marksRecords.reduce((s, m) => s + m.maximum, 0);
    const marksPercentage =
      activeData.marksRecords.length > 0 && totalMaximum > 0
        ? Math.round((totalObtained / totalMaximum) * 100)
        : null;

    const pendingTasks = activeData.assignmentRecords.filter((a) => !a.completed);
    const completedTasks = activeData.assignmentRecords.filter((a) => a.completed);

    return {
      presentCount,
      totalAttendance,
      attendancePercentage,
      targetMet,
      totalObtained,
      totalMaximum,
      marksPercentage,
      pendingTasks,
      completedTasks,
    };
  }, [activeData]);

  const visibleTasks = useMemo(() => {
    if (!activeData) return [];
    return activeData.assignmentRecords.filter((task) => {
      if (taskFilter === 'pending') return !task.completed;
      if (taskFilter === 'completed') return task.completed;
      return true;
    });
  }, [activeData, taskFilter]);

  if (!activeData || !metrics) {
    return (
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        {remoteLoading ? (
          <>
            <Loader2 className="w-7 h-7 animate-spin text-[#247A64] dark:text-[#55B89A]" aria-hidden="true" />
            <p className="font-body text-body-md text-on-surface-variant">
              Loading subject academic details...
            </p>
          </>
        ) : (
          <>
            <p className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
              Subject record unavailable
            </p>
            <button
              type="button"
              onClick={() => setRoute('subjects')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#153B35] hover:bg-[#247A64] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-md transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Academic Details</span>
            </button>
          </>
        )}
      </section>
    );
  }

  const { subject, faculty, attendanceRecords, marksRecords } = activeData;
  const canEditRecords = !isMentorCatalogPreview && Boolean(subject.owner_id);

  const handleAddAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditRecords) return;
    setActionError('');
    setActionFeedback('');
    setSavingAtt(true);
    try {
      await addAttendanceRecord(subject.id, {
        date: attDate,
        present: attPresent,
        note: attNote,
      });
      setAttNote('');
      setActionFeedback('Attendance record saved to Cloud Firestore.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to log attendance.');
    } finally {
      setSavingAtt(false);
    }
  };

  const handleAddMark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditRecords) return;
    const scoreNum = Number(markScore);
    const maxNum = Number(markMax);
    if (!markTitle.trim() || Number.isNaN(scoreNum) || Number.isNaN(maxNum) || maxNum <= 0) {
      setActionError('Enter an assessment title, valid score, and positive maximum marks.');
      return;
    }
    if (scoreNum < 0 || scoreNum > maxNum) {
      setActionError(`Obtained score must be between 0 and ${maxNum}.`);
      return;
    }

    setActionError('');
    setActionFeedback('');
    setSavingMark(true);
    try {
      await addMarkRecord(subject.id, {
        title: markTitle,
        score: scoreNum,
        maximum: maxNum,
        recorded_at: markDate,
      });
      setMarkTitle('');
      setMarkScore('');
      setActionFeedback('Assessment mark saved to Cloud Firestore.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save assessment mark.');
    } finally {
      setSavingMark(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditRecords || !taskTitle.trim()) return;
    setActionError('');
    setActionFeedback('');
    setSavingTask(true);
    try {
      await addAssignment(taskTitle, subject.id, taskDue, taskKind);
      setTaskTitle('');
      setActionFeedback(
        `${taskKind === 'quiz' ? 'Quiz' : 'Assignment'} added to Cloud Firestore.`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to create task.');
    } finally {
      setSavingTask(false);
    }
  };

  const handleSaveSubjectSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditRecords) return;
    setActionError('');
    setActionFeedback('');
    setSavingSettings(true);
    try {
      await updateSubjectTarget(subject.id, targetInput, quizStatusInput);
      setActionFeedback('Subject target attendance & quiz status updated.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update subject settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Top Breadcrumb + Subject Identity Header */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setRoute('subjects')}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-[#247A64] dark:text-[#55B89A] hover:underline self-start"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Academic Details</span>
          </button>

          {remoteLoading && (
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Syncing live Firestore record...</span>
            </span>
          )}
        </div>

        <div className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
          <CardAmbientBackdrop variant={4} />
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-semibold tracking-wider text-[#247A64] dark:text-[#55B89A]">
                {subject.course_code}
              </span>
              <span
                className={`inline-flex items-center gap-1 font-label text-label-sm font-medium ${
                  subject.subject_type === 'Practical'
                    ? 'text-[#247A64] dark:text-[#55B89A]'
                    : 'text-[#153B35] dark:text-[#86CDB2]'
                }`}
              >
                {subject.subject_type === 'Practical' ? (
                  <FlaskConical className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{subject.subject_type} Course</span>
              </span>
              {subject.quiz_status && (
                <span className="font-label text-label-sm text-[#D69A38] dark:text-[#F2C97D]">
                  · Quiz Status: {subject.quiz_status}
                </span>
              )}
            </div>

            <h1 className="font-headline text-headline-lg text-[#153B35] dark:text-[#F1F5F2]">
              {subject.name}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant">
              GLA University · {activeStudent ? `${activeStudent.name} (${activeStudent.rollNo})` : 'Curriculum Faculty Record'}
            </p>
          </div>

          {/* Resolved Faculty Card */}
          <div className="flex items-center gap-3.5 p-gutter-md rounded-md bg-surface-container-low border border-outline-variant shrink-0">
            <UserAvatar
              src={faculty.photoUrl}
              name={faculty.name}
              sizeClass="w-14 h-14 text-base"
            />
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">
                Assigned Faculty
              </p>
              <p className="font-title text-title-md text-[#153B35] dark:text-[#F1F5F2]">
                {faculty.name}
              </p>
              <p className="font-body text-xs text-on-surface-variant">
                {faculty.designation} · {faculty.department}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feedback & Errors */}
      {(remoteError || actionError) && (
        <div
          role="alert"
          className="p-gutter-sm rounded-md bg-error-container text-on-error-container border border-error/40 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <p className="font-body text-body-sm">{actionError || remoteError}</p>
        </div>
      )}

      {actionFeedback && (
        <div
          role="status"
          className="p-gutter-sm rounded-md bg-success-container text-on-success-container border border-accent/40 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <p className="font-body text-body-sm">{actionFeedback}</p>
          </div>
          <button
            type="button"
            onClick={() => setActionFeedback('')}
            className="font-label text-label-sm hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {isMentorCatalogPreview && (
        <div
          role="status"
          className="p-gutter-sm rounded-md bg-[#E9F1EC]/75 dark:bg-[#14221D] border border-[#247A64]/35 dark:border-[#30443B] font-body text-body-sm text-on-surface"
        >
          Viewing official course &amp; faculty information. Link a student to your Mentor UID to record or inspect student attendance, assessment marks, and assignments.
        </div>
      )}

      {/* Academic Performance Overview KPI Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
        <article className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-3">
          <CardAmbientBackdrop variant={0} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              Attendance Status
            </span>
            <CalendarCheck className="w-4 h-4 text-[#247A64] dark:text-[#55B89A]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-headline-md text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {metrics.attendancePercentage !== null
                ? `${metrics.attendancePercentage}%`
                : 'No attendance data'}
            </p>
            <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden my-2">
              <div
                className={`h-full rounded-full ${
                  metrics.attendancePercentage === null
                    ? 'bg-[#E4E9E5] dark:bg-[#30443B]'
                    : metrics.targetMet
                    ? 'bg-[#247A64] dark:bg-[#55B89A]'
                    : 'bg-[#C65353]'
                }`}
                style={{ width: `${metrics.attendancePercentage ?? 0}%` }}
              />
            </div>
            <p className="font-body text-xs text-on-surface-variant tabular-nums">
              {metrics.attendancePercentage !== null ? (
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    metrics.targetMet
                      ? 'text-[#23865B] dark:text-[#55B89A]'
                      : 'text-[#C65353] dark:text-[#F2A5A5]'
                  }`}
                >
                  {metrics.targetMet ? (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {metrics.targetMet
                      ? `Target achieved (${metrics.presentCount}/${metrics.totalAttendance})`
                      : `Below ${subject.target_attendance}% target (${metrics.presentCount}/${metrics.totalAttendance})`}
                  </span>
                </span>
              ) : (
                `Target threshold: ${subject.target_attendance}%`
              )}
            </p>
          </div>
        </article>

        <article className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-3">
          <CardAmbientBackdrop variant={1} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              Academic Performance (Marks)
            </span>
            <Award className="w-4 h-4 text-[#247A64] dark:text-[#55B89A]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-headline-md text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {metrics.marksPercentage !== null
                ? `${metrics.marksPercentage}%`
                : 'No marks available'}
            </p>
            <p className="font-body text-xs text-on-surface-variant mt-2 tabular-nums">
              {metrics.marksPercentage !== null
                ? `Total Obtained: ${metrics.totalObtained} / ${metrics.totalMaximum} across ${marksRecords.length} assessment(s)`
                : 'Assessments recorded in Firestore will appear here automatically.'}
            </p>
          </div>
        </article>

        <article className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-3">
          <CardAmbientBackdrop variant={2} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              Assignments &amp; Quizzes
            </span>
            <ClipboardList className="w-4 h-4 text-[#247A64] dark:text-[#55B89A]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-headline-md text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {metrics.pendingTasks.length} Pending · {metrics.completedTasks.length} Done
            </p>
            <p className="font-body text-xs text-on-surface-variant mt-2 tabular-nums">
              {activeData.assignmentRecords.length} total coursework item(s) tracked for {subject.course_code}
            </p>
          </div>
        </article>
      </section>

      {/* Main 12-Col Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left 6 Cols: Attendance History & Target Settings */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={3} />
            <header className="flex items-center justify-between gap-2 pb-gutter-sm border-b border-outline-variant">
              <div>
                <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                  Attendance History
                </h2>
                <p className="font-body text-xs text-on-surface-variant">
                  Calculated dynamically from recorded class sessions
                </p>
              </div>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                {attendanceRecords.length} record(s)
              </span>
            </header>

            {canEditRecords && (
              <form
                onSubmit={handleAddAttendance}
                className="p-gutter-sm rounded bg-surface-container-low border border-outline-variant grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-4">
                  <label
                    htmlFor="att-date"
                    className="block font-label text-label-sm text-on-surface-variant mb-1"
                  >
                    Session Date
                  </label>
                  <input
                    id="att-date"
                    type="date"
                    required
                    value={attDate}
                    onChange={(e) => setAttDate(e.target.value)}
                    className="w-full rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-sm text-on-surface focus:border-secondary focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="att-status"
                    className="block font-label text-label-sm text-on-surface-variant mb-1"
                  >
                    Status
                  </label>
                  <select
                    id="att-status"
                    value={attPresent ? 'present' : 'absent'}
                    onChange={(e) => setAttPresent(e.target.value === 'present')}
                    className="w-full rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-sm text-on-surface focus:border-secondary focus:outline-none"
                  >
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                  </select>
                </div>
                <div className="sm:col-span-5 flex items-end gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="att-note"
                      className="block font-label text-label-sm text-on-surface-variant mb-1"
                    >
                      Topic / Note
                    </label>
                    <input
                      id="att-note"
                      type="text"
                      value={attNote}
                      onChange={(e) => setAttNote(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-sm text-on-surface focus:border-secondary focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingAtt}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#153B35] hover:bg-[#247A64] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-sm transition-colors disabled:opacity-60 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingAtt ? 'Saving' : 'Log'}</span>
                  </button>
                </div>
              </form>
            )}

            {attendanceRecords.length === 0 ? (
              <div className="p-gutter-lg rounded bg-surface-container-low/60 border border-dashed border-outline-variant text-center">
                <p className="font-title text-title-md text-on-surface">
                  No attendance data
                </p>
                <p className="font-body text-xs text-on-surface-variant mt-1">
                  Log class attendance sessions above to compute attendance percentage against the {subject.target_attendance}% target.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Note</th>
                      {canEditRecords && <th className="py-2 pl-3 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                    {attendanceRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-surface-container-low/40">
                        <td className="py-2.5 pr-3 font-mono text-xs text-on-surface tabular-nums whitespace-nowrap">
                          {rec.date}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`font-label text-label-sm font-semibold ${
                              rec.present
                                ? 'text-[#23865B] dark:text-[#55B89A]'
                                : 'text-[#C65353] dark:text-[#F2A5A5]'
                            }`}
                          >
                            {rec.present ? 'Present' : 'Absent'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-on-surface-variant truncate max-w-[180px]">
                          {rec.note || '—'}
                        </td>
                        {canEditRecords && (
                          <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void toggleAttendanceRecord(rec)}
                                className="font-label text-label-sm text-[#247A64] dark:text-[#55B89A] hover:underline"
                              >
                                Flip
                              </button>
                              <button
                                type="button"
                                onClick={() => void removeAttendanceRecord(rec.id)}
                                aria-label={`Delete attendance on ${rec.date}`}
                                className="text-on-surface-variant hover:text-error"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Subject Settings (Target Attendance & Quiz Status) */}
          {canEditRecords && (
            <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <CardAmbientBackdrop variant={1} />
              <header className="pb-gutter-sm border-b border-outline-variant">
                <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                  Course Target &amp; Quiz Status
                </h2>
              </header>
              <form
                onSubmit={handleSaveSubjectSettings}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-4">
                  <label
                    htmlFor="sub-target"
                    className="block font-label text-label-sm text-on-surface-variant mb-1"
                  >
                    Target Attendance (%)
                  </label>
                  <input
                    id="sub-target"
                    type="number"
                    min={50}
                    max={95}
                    value={targetInput}
                    onChange={(e) => setTargetInput(Number(e.target.value))}
                    className="w-full rounded border border-outline bg-surface-container-low px-2.5 py-1.5 font-body text-body-sm text-on-surface tabular-nums focus:border-secondary focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label
                    htmlFor="sub-quiz-status"
                    className="block font-label text-label-sm text-on-surface-variant mb-1"
                  >
                    Quiz Status Note
                  </label>
                  <input
                    id="sub-quiz-status"
                    type="text"
                    value={quizStatusInput}
                    onChange={(e) => setQuizStatusInput(e.target.value)}
                    placeholder="e.g. Quiz 2 Upcoming"
                    className="w-full rounded border border-outline bg-surface-container-low px-2.5 py-1.5 font-body text-body-sm text-on-surface focus:border-secondary focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#247A64] hover:bg-[#153B35] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-sm transition-colors disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingSettings ? 'Saving' : 'Update'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>

        {/* Right 6 Cols: Marks & Assignments/Quizzes */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          {/* Marks & Assessment Performance */}
          <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={5} />
            <header className="flex items-center justify-between gap-2 pb-gutter-sm border-b border-outline-variant">
              <div>
                <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                  Assessment Marks
                </h2>
                <p className="font-body text-xs text-on-surface-variant">
                  {metrics.marksPercentage !== null
                    ? `Obtained: ${metrics.totalObtained} / ${metrics.totalMaximum} (${metrics.marksPercentage}%)`
                    : 'No marks available'}
                </p>
              </div>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                {marksRecords.length} entry(s)
              </span>
            </header>

            {canEditRecords && (
              <form
                onSubmit={handleAddMark}
                className="p-gutter-sm rounded bg-surface-container-low border border-outline-variant grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-5">
                  <label
                    htmlFor="mrk-title"
                    className="block font-label text-label-sm text-on-surface-variant mb-1"
                  >
                    Assessment Title
                  </label>
                  <input
                    id="mrk-title"
                    type="text"
                    required
                    value={markTitle}
                    onChange={(e) => setMarkTitle(e.target.value)}
                    placeholder="e.g. Mid-Term Exam"
                    className="w-full rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-sm text-on-surface focus:border-secondary focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="mrk-score"
                    className="block font-label text-label-sm text-on-surface-variant mb-1"
                  >
                    Score
                  </label>
                  <input
                    id="mrk-score"
                    type="number"
                    required
                    min={0}
                    step="0.5"
                    value={markScore}
                    onChange={(e) => setMarkScore(e.target.value)}
                    placeholder="0"
                    className="w-full rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-sm text-on-surface tabular-nums focus:border-secondary focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="mrk-max"
                    className="block font-label text-label-sm text-on-surface-variant mb-1"
                  >
                    Max
                  </label>
                  <input
                    id="mrk-max"
                    type="number"
                    required
                    min={1}
                    max={1000}
                    value={markMax}
                    onChange={(e) => setMarkMax(e.target.value)}
                    className="w-full rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-sm text-on-surface tabular-nums focus:border-secondary focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3 flex items-end gap-2">
                  <div className="flex-1 hidden sm:block">
                    <label
                      htmlFor="mrk-date"
                      className="block font-label text-label-sm text-on-surface-variant mb-1"
                    >
                      Date
                    </label>
                    <input
                      id="mrk-date"
                      type="date"
                      value={markDate}
                      onChange={(e) => setMarkDate(e.target.value)}
                      className="w-full rounded border border-outline bg-surface-container-lowest px-2 py-1.5 font-body text-xs text-on-surface focus:border-secondary focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingMark}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-[#153B35] hover:bg-[#247A64] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-sm transition-colors disabled:opacity-60 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingMark ? 'Saving' : 'Add'}</span>
                  </button>
                </div>
              </form>
            )}

            {marksRecords.length === 0 ? (
              <div className="p-gutter-lg rounded bg-surface-container-low/60 border border-dashed border-outline-variant text-center">
                <p className="font-title text-title-md text-on-surface">
                  No marks available
                </p>
                <p className="font-body text-xs text-on-surface-variant mt-1">
                  Assessment scores for {subject.name} have not been recorded yet.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
                      <th className="py-2 pr-3">Assessment</th>
                      <th className="py-2 px-3 text-right">Score</th>
                      <th className="py-2 px-3 text-right">Percent</th>
                      {canEditRecords && <th className="py-2 pl-3 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                    {marksRecords.map((mrk) => {
                      const pct = Math.round((mrk.score / mrk.maximum) * 100);
                      return (
                        <tr key={mrk.id} className="hover:bg-surface-container-low/40">
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-on-surface">{mrk.title}</p>
                            {mrk.recorded_at && (
                              <p className="font-mono text-xs text-on-surface-variant">
                                {mrk.recorded_at}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right text-on-surface tabular-nums whitespace-nowrap">
                            {mrk.score} / {mrk.maximum}
                          </td>
                          <td className="py-2.5 px-3 text-right font-medium text-[#153B35] dark:text-[#86CDB2] tabular-nums whitespace-nowrap">
                            {pct}%
                          </td>
                          {canEditRecords && (
                            <td className="py-2.5 pl-3 text-right">
                              <button
                                type="button"
                                onClick={() => void removeMarkRecord(mrk.id)}
                                aria-label={`Delete ${mrk.title}`}
                                className="text-on-surface-variant hover:text-error"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Assignments & Quizzes List */}
          <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={2} />
            <header className="flex flex-wrap items-center justify-between gap-2 pb-gutter-sm border-b border-outline-variant">
              <div>
                <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                  Assignments &amp; Quizzes
                </h2>
                <p className="font-body text-xs text-on-surface-variant">
                  {metrics.pendingTasks.length} pending · {metrics.completedTasks.length} completed
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {(['all', 'pending', 'completed'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTaskFilter(key)}
                    className={`px-2.5 py-1 rounded font-label text-label-sm capitalize transition-colors ${
                      taskFilter === key
                        ? 'bg-[#153B35] dark:bg-[#55B89A] text-white dark:text-[#0C1714]'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </header>

            {canEditRecords && (
              <form
                onSubmit={handleAddTask}
                className="p-gutter-sm rounded bg-surface-container-low border border-outline-variant grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-5">
                  <label
                    htmlFor="task-title"
                    className="block font-label text-label-sm text-on-surface-variant mb-1"
                  >
                    Title
                  </label>
                  <input
                    id="task-title"
                    type="text"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="e.g. Lab Sheet 3"
                    className="w-full rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-sm text-on-surface focus:border-secondary focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="task-kind"
                    className="block font-label text-label-sm text-on-surface-variant mb-1"
                  >
                    Type
                  </label>
                  <select
                    id="task-kind"
                    value={taskKind}
                    onChange={(e) =>
                      setTaskKind(e.target.value === 'quiz' ? 'quiz' : 'assignment')
                    }
                    className="w-full rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-sm text-on-surface focus:border-secondary focus:outline-none"
                  >
                    <option value="assignment">Assignment</option>
                    <option value="quiz">Quiz</option>
                  </select>
                </div>
                <div className="sm:col-span-4 flex items-end gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="task-due"
                      className="block font-label text-label-sm text-on-surface-variant mb-1"
                    >
                      Due Date
                    </label>
                    <input
                      id="task-due"
                      type="date"
                      required
                      value={taskDue}
                      onChange={(e) => setTaskDue(e.target.value)}
                      className="w-full rounded border border-outline bg-surface-container-lowest px-2 py-1.5 font-body text-xs text-on-surface focus:border-secondary focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingTask}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#153B35] hover:bg-[#247A64] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-sm transition-colors disabled:opacity-60 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingTask ? 'Saving' : 'Add'}</span>
                  </button>
                </div>
              </form>
            )}

            {visibleTasks.length === 0 ? (
              <div className="p-gutter-lg rounded bg-surface-container-low/60 border border-dashed border-outline-variant text-center">
                <p className="font-title text-title-md text-on-surface">
                  No coursework tasks in this view
                </p>
                <p className="font-body text-xs text-on-surface-variant mt-1">
                  Assignments and quizzes logged for {subject.course_code} will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {visibleTasks.map((task) => (
                  <li
                    key={task.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <label className="flex items-start gap-2.5 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        disabled={!canEditRecords}
                        onChange={() => void toggleAssignmentStatus(task.id)}
                        className="mt-1 rounded border-outline text-secondary focus:ring-secondary shrink-0"
                      />
                      <div className="min-w-0">
                        <p
                          className={`font-title text-title-sm ${
                            task.completed
                              ? 'line-through text-on-surface-variant'
                              : 'text-on-surface'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="font-body text-xs text-on-surface-variant">
                          {task.kind === 'quiz' ? 'Quiz' : 'Assignment'} · Due {task.due_at}
                        </p>
                      </div>
                    </label>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-label text-label-sm font-medium ${
                          task.completed
                            ? 'text-[#23865B] dark:text-[#55B89A]'
                            : 'text-[#D69A38] dark:text-[#F2C97D]'
                        }`}
                      >
                        {task.completed ? 'Completed' : 'Pending'}
                      </span>
                      {canEditRecords && (
                        <button
                          type="button"
                          onClick={() => void deleteAssignment(task.id)}
                          aria-label={`Delete ${task.title}`}
                          className="text-on-surface-variant hover:text-error"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
