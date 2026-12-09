import React from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from './MaterialIcon';
import { CardAmbientBackdrop } from './CardAmbientBackdrop';

interface NoAssignedStudentStateProps {
  title?: string;
}

export function NoAssignedStudentState({
  title = 'No Assigned Students Yet',
}: NoAssignedStudentStateProps) {
  const { mentorProfile, setRoute } = useGlademic();

  return (
    <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col items-center text-center gap-gutter-md max-w-2xl mx-auto my-gutter-lg">
      <CardAmbientBackdrop variant={0} />
      <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
        <MaterialIcon name="group" className="text-headline-md" />
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
          {title}
        </h2>
        <p className="font-body text-body-md text-on-surface-variant max-w-lg">
          Your Class Mentor account is signed in, and no students in Cloud Firestore currently reference your Mentor UID in their{' '}
          <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-surface-container-low border border-outline-variant">
            assignedMentorId
          </span>{' '}
          field.
        </p>
        {mentorProfile?.id && (
          <p className="font-mono text-xs text-on-surface-variant bg-surface-container-low border border-outline-variant rounded px-3 py-1.5 mt-1 select-all">
            Mentor UID: {mentorProfile.id}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
        <button
          type="button"
          onClick={() => setRoute('mentor-profile')}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#247A64] hover:bg-[#153B35] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-md transition-colors duration-150"
        >
          <MaterialIcon name="person" className="text-title-md" />
          <span>View Mentor Profile</span>
        </button>
      </div>
    </section>
  );
}
