import React, { useMemo } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from '../common/MaterialIcon';
import { NoAssignedStudentState } from '../common/NoAssignedStudentState';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'];

export function OverviewView() {
  const {
    role,
    activeStudent,
    activeSubjectViews,
    attendanceTarget,
    setRoute,
    openSubjectDetails,
    openStudySession,
    toggleAssignmentStatus,
    inProgressPriorities,
    togglePriorityInProgress,
    globalSearch,
  } = useGlademic();

  const metrics = useMemo(() => {
    const subs = activeStudent?.subjects ?? [];
    const assignments = activeStudent?.assignments ?? [];
    const attSubs = subs.filter((s) => s.total > 0);
    const avgAtt =
      attSubs.length > 0
        ? Math.round(
            attSubs.reduce((sum, s) => sum + (s.present / s.total) * 100, 0) /
              attSubs.length
          )
        : null;

    const markViews = activeSubjectViews.filter((v) => v.marksRecords.length > 0);
    const avgMarks =
      markViews.length > 0
        ? Math.round(
            markViews.reduce((sum, v) => sum + (v.marksPercentage ?? 0), 0) /
              markViews.length
          )
        : null;

    const pendingCount = assignments.filter((a) => a.status !== 'Completed').length;
    const completedCount = assignments.filter((a) => a.status === 'Completed').length;
    const overdueCount = assignments.filter((a) => a.status === 'Overdue').length;

    const belowTargetSubjects = subs.filter(
      (s) => s.total > 0 && Math.round((s.present / s.total) * 100) < (s.targetAttendance ?? attendanceTarget)
    );

    return {
      avgAtt,
      avgMarks,
      pendingCount,
      completedCount,
      overdueCount,
      belowTargetSubjects,
    };
  }, [activeStudent, activeSubjectViews, attendanceTarget]);

  const totalWeeklyHrs = useMemo(
    () =>
      (activeStudent?.weeklyHours ?? []).reduce((sum, h) => sum + h, 0).toFixed(1),
    [activeStudent?.weeklyHours]
  );

  const maxWeeklyBar = useMemo(
    () => Math.max(4.4, ...(activeStudent?.weeklyHours ?? [0])),
    [activeStudent?.weeklyHours]
  );

  const filteredSubjects = useMemo(() => {
    const subs = activeStudent?.subjects ?? [];
    const q = globalSearch.trim().toLowerCase();
    if (!q) return subs;
    return subs.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.courseCode || '').toLowerCase().includes(q) ||
        (s.facultyName || '').toLowerCase().includes(q)
    );
  }, [activeStudent?.subjects, globalSearch]);

  const topDeadlines = useMemo(() => {
    const assignments = activeStudent?.assignments ?? [];
    const incomplete = assignments.filter((a) => a.status !== 'Completed');
    const completed = assignments.filter((a) => a.status === 'Completed');
    return [...incomplete, ...completed].slice(0, 3);
  }, [activeStudent?.assignments]);

  const priorities = useMemo(() => {
    const subs = activeStudent?.subjects ?? [];
    const sorted = [...subs].sort((a, b) => {
      const aPct = a.total > 0 ? a.present / a.total : 1;
      const bPct = b.total > 0 ? b.present / b.total : 1;
      return aPct - bPct;
    });
    const durations = [60, 45, 30];
    return sorted.slice(0, 3).map((sub, idx) => {
      const pct = sub.total > 0 ? Math.round((sub.present / sub.total) * 100) : 0;
      const mins = durations[idx] ?? 30;
      return {
        key: `prio-${idx + 1}`,
        subject: sub.name,
        detail:
          sub.total > 0
            ? `Attendance ${pct}% · ${mins} min`
            : `No attendance data · ${mins} min`,
        minutes: mins,
        isAlert: sub.total > 0 && pct < (sub.targetAttendance ?? attendanceTarget),
      };
    });
  }, [activeStudent?.subjects, attendanceTarget]);

  if (!activeStudent) {
    return <NoAssignedStudentState />;
  }

  const attBuffer = metrics.avgAtt !== null ? metrics.avgAtt - attendanceTarget : null;
  const overdueAssignment = activeStudent.assignments.find(
    (a) => a.status === 'Overdue'
  );

  return (
    <>
      {/* Hero Greeting & Primary Action */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-[#153B35] dark:text-[#F1F5F2] text-balance">
            {role === 'mentor'
              ? `Mentor Overview · ${activeStudent.name}`
              : `Welcome, ${activeStudent.name}`}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            Your Academics. Your Growth. Your GLA Journey. · B.Tech Semester I
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => setRoute('progress')}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-container-lowest text-[#153B35] dark:text-[#F1F5F2] border border-outline font-label text-label-lg hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-150 whitespace-nowrap"
          >
            <MaterialIcon name="insights" className="text-title-lg" />
            <span>View Academic Progress</span>
          </button>

          <button
            type="button"
            onClick={() => openStudySession()}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-[#153B35] hover:bg-[#247A64] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-150 whitespace-nowrap"
          >
            <MaterialIcon name="play_arrow" className="text-title-lg" />
            <span>Start Study Session</span>
          </button>
        </div>
      </section>

      {/* 4 Key KPI Summary Cards */}
      <section
        aria-label="Academic summary metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
      >
        {/* KPI 1: Total Subjects */}
        <article className="glademic-card h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md">
          <CardAmbientBackdrop variant={0} />
          <header className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-on-surface-variant">
                Total Subjects
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                B.Tech Sem I
              </p>
            </div>
            <div className="w-9 h-9 rounded bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <MaterialIcon name="library_books" className="text-title-lg" />
            </div>
          </header>
          <div className="flex items-center justify-between gap-gutter-sm">
            <p className="font-headline text-display-lg text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {activeStudent.subjects.length}
            </p>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              Theory &amp; Lab
            </span>
          </div>
        </article>

        {/* KPI 2: Overall Attendance */}
        <article className="glademic-card h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md">
          <CardAmbientBackdrop variant={1} />
          <header className="flex items-start justify-between gap-gutter-xs">
            <div>
              <h2 className="font-label text-label-lg text-on-surface-variant">
                Overall Attendance
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                Target {attendanceTarget}%
              </p>
            </div>
            <span
              role="status"
              className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${
                metrics.avgAtt === null
                  ? 'bg-secondary-container text-on-secondary-container'
                  : metrics.avgAtt >= attendanceTarget
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-error-container text-on-error-container'
              }`}
            >
              {metrics.avgAtt === null
                ? 'No data'
                : metrics.avgAtt >= attendanceTarget
                ? 'On Track'
                : 'Below Target'}
            </span>
          </header>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <p className="font-headline text-display-lg text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
                {metrics.avgAtt !== null ? `${metrics.avgAtt}%` : '—'}
              </p>
              {attBuffer !== null ? (
                <span
                  className={`font-label text-label-sm tabular-nums ${
                    attBuffer >= 0
                      ? 'text-on-success-container'
                      : 'text-on-error-container'
                  }`}
                >
                  {attBuffer >= 0 ? `+${attBuffer}% buffer` : `${attBuffer}% gap`}
                </span>
              ) : (
                <span className="font-label text-label-sm text-on-surface-variant">
                  No attendance data
                </span>
              )}
            </div>
            <div
              className="w-full h-2 rounded-full bg-surface-container overflow-hidden"
              role="progressbar"
              aria-valuenow={metrics.avgAtt ?? 0}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Overall attendance ${metrics.avgAtt ?? 0} percent`}
            >
              <div
                className={`h-full rounded-full ${
                  metrics.avgAtt === null
                    ? 'bg-[#E4E9E5] dark:bg-[#30443B]'
                    : metrics.avgAtt >= attendanceTarget
                    ? 'bg-[#247A64] dark:bg-[#55B89A]'
                    : 'bg-[#C65353]'
                }`}
                style={{ width: `${metrics.avgAtt ?? 0}%` }}
              />
            </div>
          </div>
        </article>

        {/* KPI 3: Average Marks */}
        <article className="glademic-card h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md">
          <CardAmbientBackdrop variant={2} />
          <header className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-on-surface-variant">
                Average Marks
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                8 Subjects Avg
              </p>
            </div>
            <div className="w-9 h-9 rounded bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
              <MaterialIcon name="grade" className="text-title-lg" />
            </div>
          </header>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <p className="font-headline text-display-lg text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
                {metrics.avgMarks !== null ? `${metrics.avgMarks}%` : '—'}
              </p>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                {metrics.avgMarks !== null ? 'B.Tech Sem I' : 'No marks available'}
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-surface-container overflow-hidden"
              role="progressbar"
              aria-valuenow={metrics.avgMarks ?? 0}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Average marks ${metrics.avgMarks ?? 0} percent`}
            >
              <div
                className={`h-full rounded-full ${
                  metrics.avgMarks === null
                    ? 'bg-[#E4E9E5] dark:bg-[#30443B]'
                    : 'bg-[#153B35] dark:bg-[#86CDB2]'
                }`}
                style={{ width: `${metrics.avgMarks ?? 0}%` }}
              />
            </div>
          </div>
        </article>

        {/* KPI 4: Pending Assignments */}
        <article className="glademic-card h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md">
          <CardAmbientBackdrop variant={3} />
          <header className="flex items-start justify-between gap-gutter-xs">
            <div>
              <h2 className="font-label text-label-lg text-on-surface-variant">
                Pending Work
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {metrics.completedCount} Completed
              </p>
            </div>
            <span
              role="status"
              className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${
                metrics.overdueCount > 0
                  ? 'bg-error-container text-on-error-container'
                  : 'bg-success-container text-on-success-container'
              }`}
            >
              {metrics.overdueCount > 0
                ? `${metrics.overdueCount} Overdue`
                : 'On Schedule'}
            </span>
          </header>
          <div className="flex items-center justify-between gap-gutter-sm">
            <p className="font-headline text-display-lg text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {metrics.pendingCount}
            </p>
            <button
              type="button"
              onClick={() => setRoute('assignments')}
              className="font-label text-label-md text-[#247A64] dark:text-[#55B89A] hover:text-[#153B35] dark:hover:text-[#86CDB2] transition-colors duration-150"
            >
              Review queue →
            </button>
          </div>
        </article>
      </section>

      {/* Main 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left 7 Columns */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {/* Weekly Study Activity Card */}
          <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={4} />
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                  Weekly Study Activity
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Focused study hours logged across all 8 subjects
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
                  {totalWeeklyHrs} hrs
                </p>
                <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                  {Number(totalWeeklyHrs) > 0 ? 'Logged this week' : 'Start a study session'}
                </p>
              </div>
            </header>

            <div className="pt-gutter-sm">
              <div className="grid grid-cols-7 gap-gutter-sm items-end h-44 pt-gutter-md border-b border-outline-variant pb-gutter-sm">
                {activeStudent.weeklyHours.map((hrs, idx) => {
                  const pct = Math.min(100, Math.round((hrs / maxWeeklyBar) * 100));
                  const isToday = idx === 6;
                  const isPeak = idx === 3;
                  return (
                    <div
                      key={DAY_LABELS[idx]}
                      className="flex flex-col items-center justify-end h-full gap-gutter-xs"
                    >
                      <span
                        className={`font-label text-label-sm tabular-nums ${
                          isToday ? 'text-[#153B35] dark:text-[#55B89A] font-semibold' : 'text-on-surface-variant'
                        }`}
                      >
                        {hrs}h
                      </span>
                      <div
                        className={`w-full max-w-[36px] rounded-t transition-colors duration-150 ${
                          hrs === 0
                            ? 'bg-[#E4E9E5] dark:bg-[#30443B]/60'
                            : isToday
                            ? 'bg-[#153B35] dark:bg-[#55B89A]'
                            : isPeak
                            ? 'bg-[#247A64] hover:bg-[#153B35] dark:bg-[#86CDB2] dark:hover:bg-[#55B89A]'
                            : 'bg-[#A8CEBC] hover:bg-[#247A64] dark:bg-[#30443B] dark:hover:bg-[#55B89A]'
                        }`}
                        style={{ height: `${Math.max(12, pct)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-7 gap-gutter-sm pt-gutter-xs text-center">
                {DAY_LABELS.map((day, idx) => (
                  <span
                    key={day}
                    className={`font-label text-label-sm ${
                      idx === 6 ? 'text-[#153B35] dark:text-[#55B89A] font-semibold' : 'text-on-surface-variant'
                    }`}
                  >
                    {day}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Subject-Wise Performance Overview */}
          <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={5} />
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                  Subject-wise Performance
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  All 8 official B.Tech subjects · Target attendance {attendanceTarget}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('subjects')}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container-low text-[#153B35] dark:text-[#F1F5F2] border border-outline-variant hover:bg-surface-container font-label text-label-md transition-colors duration-150 whitespace-nowrap"
              >
                <MaterialIcon name="tune" className="text-title-md" />
                <span>Academic Details</span>
              </button>
            </header>

            <div className="divide-y divide-outline-variant">
              {filteredSubjects.map((sub) => {
                const view = activeSubjectViews.find((v) => v.subject.id === sub.id);
                const hasAtt = sub.total > 0;
                const attPct = hasAtt ? Math.round((sub.present / sub.total) * 100) : 0;
                const hasMarks = (view?.marksRecords.length ?? 0) > 0 && sub.maxMarks > 0;
                const marksPct = hasMarks ? Math.round((sub.marks / sub.maxMarks) * 100) : 0;
                const effTarget = sub.targetAttendance ?? attendanceTarget;
                const isBelow = hasAtt && attPct < effTarget;
                const isBorderline = hasAtt && attPct === effTarget;

                return (
                  <div
                    key={sub.id}
                    className={`py-gutter-sm px-gutter-sm -mx-gutter-sm rounded flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md transition-colors duration-150 ${
                      isBelow
                        ? 'bg-error-container/25'
                        : 'hover:bg-surface-container-low/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openSubjectDetails(sub.id)}
                      className="min-w-0 flex-1 text-left group"
                    >
                      <div className="flex items-center gap-gutter-sm flex-wrap">
                        {sub.courseCode && (
                          <span className="font-mono text-xs text-[#247A64] dark:text-[#55B89A]">
                            {sub.courseCode}
                          </span>
                        )}
                        <h3 className="font-title text-title-md text-on-surface group-hover:text-[#247A64] dark:group-hover:text-[#86CDB2]">
                          {sub.name}
                        </h3>
                        {isBelow && (
                          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-error-container text-on-error-container font-label text-label-sm">
                            Below {effTarget}% Target
                          </span>
                        )}
                      </div>
                      <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {hasAtt ? `${sub.present} / ${sub.total} classes attended` : 'No attendance data'} · {sub.facultyName || sub.note}
                      </p>
                    </button>

                    <div className="flex flex-wrap items-center gap-gutter-md shrink-0">
                      <div className="w-28">
                        <div className="flex items-center justify-between mb-gutter-xs">
                          <span className="font-label text-label-sm text-on-surface-variant">
                            Attend.
                          </span>
                          <span
                            className={`font-label text-label-sm tabular-nums ${
                              !hasAtt
                                ? 'text-on-surface-variant'
                                : isBelow
                                ? 'text-on-error-container'
                                : isBorderline
                                ? 'text-on-warning-container'
                                : 'text-on-success-container'
                            }`}
                          >
                            {hasAtt ? `${attPct}% / ${effTarget}%` : 'No data'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              !hasAtt
                                ? 'bg-[#E4E9E5] dark:bg-[#30443B]'
                                : isBelow
                                ? 'bg-[#C65353]'
                                : isBorderline
                                ? 'bg-[#D69A38]'
                                : 'bg-[#247A64] dark:bg-[#55B89A]'
                            }`}
                            style={{ width: `${attPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="w-24">
                        <div className="flex items-center justify-between mb-gutter-xs">
                          <span className="font-label text-label-sm text-on-surface-variant">
                            Marks
                          </span>
                          <span className="font-label text-label-sm text-on-surface tabular-nums">
                            {hasMarks ? `${marksPct}%` : 'No data'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              !hasMarks
                                ? 'bg-[#E4E9E5] dark:bg-[#30443B]'
                                : marksPct >= 88
                                ? 'bg-[#247A64] dark:bg-[#55B89A]'
                                : 'bg-[#153B35] dark:bg-[#86CDB2]'
                            }`}
                            style={{ width: `${marksPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 5 Columns */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Today's Study Priorities */}
          <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={1} />
            <header className="flex items-start justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                  Today&apos;s Study Priorities
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Subjects requiring immediate attention
                </p>
              </div>
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums shrink-0">
                2h 15m plan
              </span>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              {priorities.map((p, idx) => {
                const active = Boolean(inProgressPriorities[p.key]);
                return (
                  <div
                    key={p.key}
                    className="p-gutter-sm rounded bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-xs"
                  >
                    <p className="font-title text-label-lg text-on-surface">
                      {p.subject}
                    </p>
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <p
                        className={`font-body text-body-sm tabular-nums ${
                          p.isAlert
                            ? 'text-on-error-container'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {p.detail}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          togglePriorityInProgress(p.key);
                          if (!active) {
                            openStudySession(p.subject, p.minutes);
                          }
                        }}
                        className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded font-label text-label-sm transition-colors duration-150 shrink-0 whitespace-nowrap ${
                          active
                            ? 'bg-[#23865B] text-white dark:bg-[#55B89A] dark:text-[#0C1714]'
                            : idx === 0
                            ? 'bg-[#247A64] text-white hover:bg-[#153B35] dark:bg-[#55B89A] dark:text-[#0C1714] dark:hover:bg-[#86CDB2]'
                            : 'bg-surface-container-lowest text-[#153B35] dark:text-[#F1F5F2] border border-outline hover:bg-[#247A64] hover:text-white hover:border-[#247A64] dark:hover:bg-[#55B89A] dark:hover:text-[#0C1714] dark:hover:border-[#55B89A]'
                        }`}
                      >
                        <MaterialIcon
                          name={active ? 'timer' : 'play_arrow'}
                          className="text-title-md"
                        />
                        <span>{active ? 'In Progress' : 'Start Studying'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Upcoming Deadlines */}
          <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={3} />
            <header className="flex items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                  Upcoming Deadlines
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {metrics.pendingCount} pending · Check off as you finish
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('assignments')}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container-low text-[#153B35] dark:text-[#F1F5F2] border border-outline-variant hover:bg-surface-container font-label text-label-md transition-colors duration-150 shrink-0 whitespace-nowrap"
              >
                <MaterialIcon name="add" className="text-title-md" />
                <span>Add Assignment</span>
              </button>
            </header>

            <ul className="flex flex-col gap-gutter-sm">
              {topDeadlines.map((item) => {
                const isDone = item.status === 'Completed';
                const badgeCls = isDone
                  ? 'bg-success-container text-on-success-container'
                  : item.status === 'Overdue'
                  ? 'bg-error-container text-on-error-container'
                  : item.due === 'Tomorrow'
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-secondary-container text-on-secondary-container';

                return (
                  <li
                    key={item.id}
                    className="p-gutter-sm rounded border border-outline-variant flex items-center justify-between gap-gutter-sm"
                  >
                    <label className="flex items-center gap-gutter-sm min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggleAssignmentStatus(item.id)}
                        className="rounded border-outline text-secondary focus:ring-secondary shrink-0"
                        aria-label={`Mark ${item.title} completed`}
                      />
                      <div className="min-w-0">
                        <p
                          className={`font-title text-title-md truncate ${
                            isDone
                              ? 'line-through text-on-surface-variant'
                              : 'text-on-surface'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant truncate">
                          {item.subject}
                        </p>
                      </div>
                    </label>
                    <span
                      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 tabular-nums ${badgeCls}`}
                    >
                      {item.status === 'Completed'
                        ? 'Completed'
                        : item.status === 'Overdue'
                        ? 'Overdue'
                        : item.due}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* AI Study Recommendations Widget */}
          <article className="glademic-card bg-[#153B35] dark:bg-[#1A2924] dark:border dark:border-[#30443B] text-white rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={2} tone="forest" />
            <header className="flex items-start justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <div className="w-9 h-9 rounded bg-[#247A64] dark:bg-[#55B89A] text-white dark:text-[#0C1714] flex items-center justify-center shrink-0">
                  <MaterialIcon name="auto_awesome" className="text-title-lg" />
                </div>
                <div>
                  <h2 className="font-headline text-headline-sm text-white dark:text-[#F1F5F2]">
                    AI Study Recommendations
                  </h2>
                  <p className="font-label text-label-sm text-[#B8D5C7] dark:text-[#86CDB2]">
                    Live insights from your GLA record
                  </p>
                </div>
              </div>
            </header>

            <ul className="flex flex-col gap-gutter-sm">
              {metrics.belowTargetSubjects.length > 0 ? (
                <li className="p-gutter-sm rounded bg-[#1E4D45]/75 dark:bg-[#14221D] border border-[#247A64]/30 dark:border-[#30443B] flex items-start gap-gutter-sm">
                  <MaterialIcon name="warning" className="text-[#D69A38] text-title-lg shrink-0" />
                  <p className="font-body text-body-sm text-white dark:text-[#F1F5F2]">
                    {metrics.belowTargetSubjects[0].name} is at{' '}
                    {metrics.belowTargetSubjects[0].total > 0
                      ? Math.round(
                          (metrics.belowTargetSubjects[0].present /
                            metrics.belowTargetSubjects[0].total) *
                            100
                        )
                      : 0}
                    %. Attend upcoming classes to cross the {attendanceTarget}% target.
                  </p>
                </li>
              ) : (
                <li className="p-gutter-sm rounded bg-[#1E4D45]/75 dark:bg-[#14221D] border border-[#247A64]/30 dark:border-[#30443B] flex items-start gap-gutter-sm">
                  <MaterialIcon name="check_circle" className="text-[#86CDB2] text-title-lg shrink-0" />
                  <p className="font-body text-body-sm text-white dark:text-[#F1F5F2]">
                    All 8 official subjects are meeting the {attendanceTarget}% attendance threshold.
                  </p>
                </li>
              )}

              <li className="p-gutter-sm rounded bg-[#1E4D45]/75 dark:bg-[#14221D] border border-[#247A64]/30 dark:border-[#30443B] flex items-start gap-gutter-sm">
                <MaterialIcon name="schedule" className="text-[#86CDB2] text-title-lg shrink-0" />
                <p className="font-body text-body-sm text-white dark:text-[#F1F5F2]">
                  {overdueAssignment
                    ? `Submit the overdue ${overdueAssignment.title} for ${overdueAssignment.subject} today.`
                    : `All urgent overdue work is cleared. ${metrics.pendingCount} pending tasks remain.`}
                </p>
              </li>
            </ul>

            <footer className="pt-gutter-xs flex items-center justify-end">
              <button
                type="button"
                onClick={() => setRoute('assistant')}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#E9F1EC] text-[#153B35] font-label text-label-md hover:bg-white dark:bg-[#55B89A] dark:text-[#0C1714] dark:hover:bg-[#86CDB2] transition-colors duration-150 w-full sm:w-auto whitespace-nowrap"
              >
                <MaterialIcon name="chat" className="text-title-md" />
                <span>Open AI Study Assistant</span>
              </button>
            </footer>
          </article>
        </div>
      </div>
    </>
  );
}
