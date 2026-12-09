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
    <section className="glademic-card glademic-card-primary border rounded-md p-gutter-xl shadow-sm flex flex-col items-center text-center gap-gutter-md max-w-2xl mx-auto my-gutter-lg">
      <CardAmbientBackdrop variant={0} />
      <div className="w-12 h-12 rounded-full bg-[#365F8B] dark:bg-[#EEF4FB] text-[#A9C6E5] dark:text-[#24466F] border border-[#A9C6E5]/30 dark:border-[#C5D8EE] flex items-center justify-center">
        <MaterialIcon name="group" className="text-headline-md" />
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
          {title}
        </h2>
        <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9] max-w-lg">
          Your Class Mentor account is signed in, and no students in Cloud Firestore currently reference your Mentor UID in their{' '}
          <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#172D50]/75 dark:bg-[#EEF4FB] border border-[#A9C6E5]/25 dark:border-[#C5D8EE] text-[#A9C6E5] dark:text-[#172D50]">
            assignedMentorId
          </span>{' '}
          field.
        </p>
        {mentorProfile?.id && (
          <p className="font-mono text-xs text-[#DCE5F2] dark:text-[#172D50] bg-[#172D50]/75 dark:bg-[#EEF4FB] border border-[#A9C6E5]/25 dark:border-[#C5D8EE] rounded px-3 py-1.5 mt-1 select-all">
            Mentor UID: {mentorProfile.id}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
        <button
          type="button"
          onClick={() => setRoute('mentor-profile')}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] text-[#172D50] dark:bg-[#172D50] dark:hover:bg-[#24466F] dark:text-white font-label text-label-md font-semibold transition-colors duration-150"
        >
          <MaterialIcon name="person" className="text-title-md" />
          <span>View Mentor Profile</span>
        </button>
      </div>
    </section>
  );
}
