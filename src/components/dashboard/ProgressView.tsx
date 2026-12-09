import React, { useMemo } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { NoAssignedStudentState } from '../common/NoAssignedStudentState';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function ProgressView() {
  const {
    activeStudent,
    activeSubjectViews,
    attendanceTarget,
    globalSearch,
    openSubjectDetails,
  } = useGlademic();

  const stats = useMemo(() => {
    const subs = activeStudent?.subjects ?? [];
    const attViews = activeSubjectViews.filter((v) => v.attendancePercentage !== null);
    const avgAtt =
      attViews.length > 0
        ? Math.round(
            attViews.reduce((sum, v) => sum + (v.attendancePercentage ?? 0), 0) /
              attViews.length
          )
        : null;

    const markViews = activeSubjectViews.filter((v) => v.marksPercentage !== null);
    const avgMarks =
      markViews.length > 0
        ? Math.round(
            markViews.reduce((sum, v) => sum + (v.marksPercentage ?? 0), 0) /
              markViews.length
          )
        : null;

    const belowCount = activeSubjectViews.filter(
      (v) => v.attendancePercentage !== null && v.targetMet === false
    ).length;

    const weeklyHoursTotal = Number(
      (activeStudent?.weeklyHours ?? []).reduce((sum, h) => sum + h, 0).toFixed(1)
    );
    const totalAssignments = activeStudent?.assignments.length ?? 0;
    const completedAssignments = (activeStudent?.assignments ?? []).filter(
      (a) => a.status === 'Completed'
    ).length;
    const totalPresent = subs.reduce((sum, s) => sum + s.present, 0);
    const totalClasses = subs.reduce((sum, s) => sum + s.total, 0);

    return {
      avgAtt,
      avgMarks,
      belowCount,
      weeklyHoursTotal,
      totalAssignments,
      completedAssignments,
      totalPresent,
      totalClasses,
    };
  }, [activeStudent, activeSubjectViews]);

  const filteredViews = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return activeSubjectViews;
    return activeSubjectViews.filter(
      (v) =>
        v.subject.name.toLowerCase().includes(q) ||
        v.subject.course_code.toLowerCase().includes(q)
    );
  }, [activeSubjectViews, globalSearch]);

  if (!activeStudent) {
    return <NoAssignedStudentState />;
  }

  return (
    <>
      <section>
        <h1 className="font-headline text-headline-lg text-[#153B35] dark:text-[#F1F5F2]">
          Academic Progress
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Attendance vs. {attendanceTarget}% target, assessment marks comparison, and semester trends across all 8 official subjects
        </p>
      </section>

      {/* Summary KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        <article className="glademic-card h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
          <CardAmbientBackdrop variant={0} />
          <span className="font-label text-label-lg text-on-surface-variant">
            Overall Attendance
          </span>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-display-lg text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {stats.avgAtt !== null ? `${stats.avgAtt}%` : '—'}
            </p>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums whitespace-nowrap">
              {stats.avgAtt !== null ? `Target ${attendanceTarget}%` : 'No data'}
            </span>
          </div>
        </article>

        <article className="glademic-card h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
          <CardAmbientBackdrop variant={1} />
          <span className="font-label text-label-lg text-on-surface-variant">
            Average Marks
          </span>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-display-lg text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {stats.avgMarks !== null ? `${stats.avgMarks}%` : '—'}
            </p>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm whitespace-nowrap">
              {stats.avgMarks !== null
                ? `${activeSubjectViews.length} Subjects`
                : 'No marks'}
            </span>
          </div>
        </article>

        <article className="glademic-card h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
          <CardAmbientBackdrop variant={2} />
          <span className="font-label text-label-lg text-on-surface-variant">
            Below Target
          </span>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-display-lg text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {stats.belowCount}
            </p>
            <span
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                stats.belowCount > 0
                  ? 'bg-error-container text-on-error-container'
                  : 'bg-success-container text-on-success-container'
              }`}
            >
              {stats.belowCount > 0 ? 'Needs Focus' : 'All Clear'}
            </span>
          </div>
        </article>

        <article className="glademic-card h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
          <CardAmbientBackdrop variant={3} />
          <span className="font-label text-label-lg text-on-surface-variant">
            Weekly Study Logged
          </span>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-display-lg text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {stats.weeklyHoursTotal}h
            </p>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm whitespace-nowrap">
              7-Day Window
            </span>
          </div>
        </article>
      </section>

      {/* Comparison Charts (8 Subjects) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Subject-wise Attendance Comparison */}
        <section className="glademic-card lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={4} />
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                Subject-wise Attendance
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Calculated dynamically from Firestore attendance logs
              </p>
            </div>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {filteredViews.map((v) => {
              const hasAtt = v.attendancePercentage !== null;
              const pct = v.attendancePercentage ?? 0;
              const isBelow = hasAtt && v.targetMet === false;

              return (
                <button
                  key={v.subject.id}
                  type="button"
                  onClick={() => openSubjectDetails(v.subject.id)}
                  className="text-left group"
                >
                  <div className="flex justify-between gap-gutter-sm mb-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface group-hover:text-[#247A64] dark:group-hover:text-[#86CDB2] truncate">
                      <span className="font-mono text-xs text-[#247A64] dark:text-[#55B89A] mr-1.5">
                        {v.subject.course_code}
                      </span>
                      {v.subject.name}
                    </span>
                    <span
                      className={`font-label text-label-sm tabular-nums shrink-0 ${
                        !hasAtt
                          ? 'text-on-surface-variant'
                          : isBelow
                          ? 'text-on-error-container'
                          : 'text-on-success-container'
                      }`}
                    >
                      {hasAtt
                        ? `${pct}% (${v.presentCount}/${v.totalAttendance})`
                        : 'No attendance data'}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        !hasAtt
                          ? 'bg-[#E4E9E5] dark:bg-[#30443B]'
                          : isBelow
                          ? 'bg-[#C65353]'
                          : 'bg-[#247A64] dark:bg-[#55B89A]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Subject-wise Marks Comparison */}
        <section className="glademic-card lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={5} />
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                Marks Comparison
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Assessment percentages across all 8 subjects
              </p>
            </div>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {filteredViews.map((v) => {
              const hasMarks = v.marksRecords.length > 0 && v.marksPercentage !== null;
              const marksPct = v.marksPercentage ?? 0;
              return (
                <button
                  key={v.subject.id}
                  type="button"
                  onClick={() => openSubjectDetails(v.subject.id)}
                  className="text-left group"
                >
                  <div className="flex justify-between gap-gutter-sm mb-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface group-hover:text-[#247A64] dark:group-hover:text-[#86CDB2] truncate">
                      <span className="font-mono text-xs text-[#247A64] dark:text-[#55B89A] mr-1.5">
                        {v.subject.course_code}
                      </span>
                      {v.subject.name}
                    </span>
                    <span className="font-label text-label-sm tabular-nums text-on-surface shrink-0">
                      {hasMarks
                        ? `${marksPct}% (${v.totalObtainedMarks}/${v.totalMaximumMarks})`
                        : 'No marks available'}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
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
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Live Academic Record Summary */}
      <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <CardAmbientBackdrop variant={1} />
        <header className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
              Live Semester Summary
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Computed directly from your persisted Firestore academic records
            </p>
          </div>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
          <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
            <p className="font-label text-label-sm text-on-surface-variant">
              Classes Attended
            </p>
            <p className="font-headline text-headline-md text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {stats.totalPresent} / {stats.totalClasses}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {stats.avgAtt !== null ? `${stats.avgAtt}% Avg Attendance` : 'No attendance data'}
            </p>
          </div>

          <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
            <p className="font-label text-label-sm text-on-surface-variant">
              Assessment Score
            </p>
            <p className="font-headline text-headline-md text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {stats.avgMarks !== null ? `${stats.avgMarks}%` : '—'}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {stats.avgMarks !== null
                ? `Across ${activeSubjectViews.length} Subjects`
                : 'No marks available'}
            </p>
          </div>

          <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
            <p className="font-label text-label-sm text-on-surface-variant">
              Assignments Completed
            </p>
            <p className="font-headline text-headline-md text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {stats.completedAssignments} / {stats.totalAssignments}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              Coursework Progress
            </p>
          </div>

          <div className="p-gutter-md rounded bg-[#E9F1EC] dark:bg-[#1B3B2E] border border-[#247A64]/45 dark:border-[#55B89A]/50">
            <p className="font-label text-label-sm text-[#153B35] dark:text-[#86CDB2]">
              Study Focus Logged
            </p>
            <p className="font-headline text-headline-md text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
              {stats.weeklyHoursTotal} hrs
            </p>
            <p className="font-body text-body-sm text-[#23865B] dark:text-[#55B89A] tabular-nums">
              This Week
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
