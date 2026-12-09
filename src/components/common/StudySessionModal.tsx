import React, { useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from '../common/MaterialIcon';

export function StudySessionModal() {
  const {
    activeStudent,
    studySession,
    closeStudySession,
    toggleStudySessionRunning,
    resetStudySession,
    setStudyDuration,
    setStudySubject,
    logStudyMinutes,
  } = useGlademic();

  const [loggedToast, setLoggedToast] = useState(false);

  if (!studySession.isOpen || !activeStudent) return null;

  const mins = Math.floor(studySession.secondsRemaining / 60);
  const secs = studySession.secondsRemaining % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const elapsedSeconds =
    studySession.durationMinutes * 60 - studySession.secondsRemaining;
  const elapsedMinutes = Math.max(15, Math.round(elapsedSeconds / 60));

  const handleLogAndClose = () => {
    logStudyMinutes(elapsedMinutes);
    setLoggedToast(true);
    window.setTimeout(() => {
      setLoggedToast(false);
      closeStudySession();
    }, 900);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-modal-title"
      className="fixed inset-0 z-50 bg-primary/40 dark:bg-black/70 flex items-center justify-center p-gutter-md"
    >
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-lg shadow-lg p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex items-start justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
          <div>
            <h2 id="study-modal-title" className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
              Focused Study Session
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Logs directly to your Weekly Study Activity chart
            </p>
          </div>
          <button
            type="button"
            onClick={closeStudySession}
            aria-label="Close study timer"
            className="w-8 h-8 rounded inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
          >
            <MaterialIcon name="close" className="text-title-lg" />
          </button>
        </header>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="session-subject"
            className="font-label text-label-md text-on-surface-variant"
          >
            Target Subject
          </label>
          <select
            id="session-subject"
            value={studySession.subjectName}
            onChange={(e) => setStudySubject(e.target.value)}
            className="w-full rounded border border-outline-variant bg-surface-container-low px-gutter-sm py-gutter-sm font-body text-body-md text-on-surface focus:border-[#247A64] dark:focus:border-[#55B89A] focus:outline-none"
          >
            {activeStudent.subjects.map((sub) => (
              <option key={sub.id} value={sub.name}>
                {sub.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-center gap-gutter-xs">
          {[25, 45, 60].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setStudyDuration(preset)}
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-150 ${
                studySession.durationMinutes === preset
                  ? 'bg-[#247A64] text-white dark:bg-[#55B89A] dark:text-[#0C1714]'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              {preset} min
            </button>
          ))}
        </div>

        <div className="py-gutter-lg rounded-md bg-surface-container-low border border-outline-variant flex flex-col items-center justify-center gap-gutter-xs">
          <p className="font-mono text-display-lg text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
            {formatted}
          </p>
          <p className="font-label text-label-sm text-on-surface-variant">
            {studySession.isRunning ? 'Session in progress' : 'Timer paused'}
          </p>
        </div>

        {loggedToast && (
          <div
            role="status"
            className="p-gutter-sm rounded bg-success-container text-on-success-container font-label text-label-md text-center"
          >
            Added study time to Today&apos;s activity bar!
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={toggleStudySessionRunning}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#153B35] hover:bg-[#247A64] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-md transition-colors duration-150"
            >
              <MaterialIcon
                name={studySession.isRunning ? 'pause' : 'play_arrow'}
                className="text-title-md"
              />
              <span>{studySession.isRunning ? 'Pause' : 'Resume'}</span>
            </button>
            <button
              type="button"
              onClick={resetStudySession}
              className="px-gutter-sm py-gutter-sm rounded border border-outline text-on-surface font-label text-label-md hover:bg-surface-container-low transition-colors duration-150"
            >
              Reset
            </button>
          </div>

          <button
            type="button"
            onClick={handleLogAndClose}
            className="px-gutter-md py-gutter-sm rounded bg-[#247A64] hover:bg-[#153B35] dark:bg-[#86CDB2] dark:hover:bg-[#55B89A] text-white dark:text-[#0C1714] font-label text-label-md transition-colors duration-150"
          >
            Log {elapsedMinutes}m &amp; Finish
          </button>
        </footer>
      </div>
    </div>
  );
}
