import React, { useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from '../common/MaterialIcon';
import { ThemeToggle } from '../common/ThemeToggle';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function SettingsView() {
  const {
    role,
    activeStudent,
    mentorProfile,
    attendanceTarget,
    setAttendanceTarget,
    logout,
    resetAcademicData,
  } = useGlademic();

  const [resetConfirmed, setResetConfirmed] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    setResetting(true);
    setResetError(null);
    try {
      await resetAcademicData();
      setResetConfirmed(true);
      window.setTimeout(() => setResetConfirmed(false), 2500);
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : 'Unable to reset academic records right now.'
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <>
      <section>
        <h1 className="font-headline text-headline-lg text-[#153B35] dark:text-[#F1F5F2]">
          Portal Settings
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Configure academic thresholds, appearance theme, or manage your active GLA University session.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section className="glademic-card lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-lg">
          <CardAmbientBackdrop variant={4} />
          <div className="flex flex-col gap-gutter-xs pb-gutter-md border-b border-outline-variant">
            <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
              Academic Thresholds
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Adjust the minimum attendance warning threshold across Overview, My Subjects, and Academic Progress.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <label
                htmlFor="attendance-target-slider"
                className="font-title text-title-md text-on-surface"
              >
                Minimum Attendance Target
              </label>
              <span className="font-headline text-headline-sm text-[#247A64] dark:text-[#55B89A] tabular-nums">
                {attendanceTarget}%
              </span>
            </div>
            <input
              id="attendance-target-slider"
              type="range"
              min={65}
              max={90}
              step={5}
              value={attendanceTarget}
              onChange={(e) => setAttendanceTarget(Number(e.target.value))}
              className="w-full accent-[#247A64] dark:accent-[#55B89A] cursor-pointer"
            />
            <div className="flex justify-between font-label text-label-sm text-on-surface-variant tabular-nums">
              <span>65%</span>
              <span>75% (GLA Standard)</span>
              <span>90%</span>
            </div>
          </div>

          <div className="pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h3 className="font-title text-title-md text-on-surface">
                Appearance Theme
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Switch between Light Mode and Dark Mode across the entire platform.
              </p>
            </div>
            <ThemeToggle />
          </div>

          {role === 'student' && activeStudent && (
            <div className="pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h3 className="font-title text-title-md text-on-surface">
                  Reset Academic Progress
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Clears logged attendance, marks, assignments, and weekly study hours in your Firestore profile.
                </p>
              </div>
              <button
                type="button"
                disabled={resetting}
                onClick={handleReset}
                className="px-gutter-md py-gutter-sm rounded border border-outline text-[#153B35] dark:text-[#F1F5F2] font-label text-label-md hover:bg-surface-container-low transition-colors duration-150 whitespace-nowrap disabled:opacity-60"
              >
                {resetting ? 'Resetting...' : 'Reset Academic Data'}
              </button>
            </div>
          )}

          {resetConfirmed && (
            <div
              role="status"
              className="p-gutter-sm rounded bg-success-container text-on-success-container font-body text-body-sm"
            >
              Academic progress counters have been reset in Firestore.
            </div>
          )}

          {resetError && (
            <div
              role="alert"
              className="p-gutter-sm rounded bg-error-container text-on-error-container font-body text-body-sm"
            >
              {resetError}
            </div>
          )}
        </section>

        <section className="glademic-card lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={2} />
          <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
            Active Session
          </h2>
          <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-xs">
            <p className="font-label text-label-sm text-on-surface-variant">
              Signed-in Role
            </p>
            <p className="font-title text-title-lg text-on-surface">
              {role === 'mentor'
                ? `Class Mentor (${mentorProfile?.name || 'Faculty'})`
                : `Student (${activeStudent?.name || 'GLA Student'})`}
            </p>
            <p className="font-mono text-mono-sm text-on-surface-variant break-all">
              {role === 'mentor'
                ? `${mentorProfile?.email || ''} · ${mentorProfile?.facultyId || ''}`
                : `${activeStudent?.email || ''} · ${activeStudent?.rollNo || ''}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#153B35] hover:bg-[#247A64] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-lg transition-colors duration-150"
          >
            <MaterialIcon name="logout" className="text-title-md" />
            <span>Switch Role / Sign Out</span>
          </button>
        </section>
      </div>
    </>
  );
}
