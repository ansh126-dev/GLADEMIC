import React from 'react';
import { Loader2 } from 'lucide-react';
import { GlademicProvider, useGlademic } from './context/GlademicContext';
import { FirebaseErrorBoundary } from './components/common/FirebaseErrorBoundary';
import { LandingPage } from './components/landing/LandingPage';
import { WelcomeRoleSelection } from './components/auth/WelcomeRoleSelection';
import { StudentLogin } from './components/auth/StudentLogin';
import { MentorLogin } from './components/auth/MentorLogin';
import { DashboardShell } from './components/layout/DashboardShell';
import { OverviewView } from './components/dashboard/OverviewView';
import { SubjectsView } from './components/dashboard/SubjectsView';
import { SubjectDetailView } from './components/dashboard/SubjectDetailView';
import { AssignmentsView } from './components/dashboard/AssignmentsView';
import { ProgressView } from './components/dashboard/ProgressView';
import { AIAssistantView } from './components/dashboard/AIAssistantView';
import { SettingsView } from './components/dashboard/SettingsView';
import { StudentProfileView } from './components/profile/StudentProfileView';
import { MentorProfileView } from './components/profile/MentorProfileView';
import { StudySessionModal } from './components/common/StudySessionModal';
import { GlowingCursor } from './components/common/GlowingCursor';

function GlademicRouter() {
  const { authReady, profileLoading, route, role } = useGlademic();

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#FAF9F6] dark:bg-[#101B18] text-[#153B35] dark:text-[#F1F5F2]">
        <Loader2 className="w-7 h-7 animate-spin text-[#247A64] dark:text-[#55B89A]" aria-hidden="true" />
        <p className="font-body text-sm text-[#737D78] dark:text-[#A6B4AC]">
          Loading GLADEMIC session...
        </p>
      </div>
    );
  }

  if (
    !role ||
    route === 'landing' ||
    route === 'welcome' ||
    route === 'student-login' ||
    route === 'mentor-login'
  ) {
    if (route === 'student-login') return <StudentLogin />;
    if (route === 'mentor-login') return <MentorLogin />;
    if (route === 'welcome') return <WelcomeRoleSelection />;
    return <LandingPage />;
  }

  return (
    <DashboardShell>
      {route === 'overview' && <OverviewView />}
      {route === 'subjects' && <SubjectsView />}
      {route === 'subject-detail' && <SubjectDetailView />}
      {route === 'assignments' && <AssignmentsView />}
      {route === 'progress' && <ProgressView />}
      {route === 'assistant' && <AIAssistantView />}
      {route === 'student-profile' && <StudentProfileView />}
      {route === 'mentor-profile' && <MentorProfileView />}
      {route === 'settings' && <SettingsView />}
      <StudySessionModal />
    </DashboardShell>
  );
}

export default function App() {
  return (
    <FirebaseErrorBoundary>
      <GlademicProvider>
        <GlowingCursor />
        <GlademicRouter />
      </GlademicProvider>
    </FirebaseErrorBoundary>
  );
}
