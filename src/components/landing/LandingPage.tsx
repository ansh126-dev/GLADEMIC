import React from 'react';
import { ArrowRight, GraduationCap, Moon, Sun, UserCheck } from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import { AmbientSceneBackground } from '../common/AmbientSceneBackground';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function LandingPage() {
  const { setRoute, darkMode, setDarkMode } = useGlademic();

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem('glademic_theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#343B39] dark:bg-[#101B18] dark:text-[#F1F5F2] transition-colors duration-200 relative overflow-hidden">
      <AmbientSceneBackground variant="landing" />

      {/* Minimal Top Navigation Bar */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <div className="w-9 h-9 rounded-lg bg-[#153B35] dark:bg-[#55B89A] text-white dark:text-[#0C1714] flex items-center justify-center shadow-xs shrink-0 transition-colors duration-200">
            <GraduationCap className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-headline text-title-lg font-bold tracking-tight text-[#153B35] dark:text-[#F1F5F2] transition-colors duration-200">
            GLADEMIC
          </span>
        </div>

        {/* Light / Dark Mode Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-pressed={darkMode}
          className="inline-flex items-center gap-1 p-1 rounded-full bg-white dark:bg-[#1A2924] border border-[#E4E9E5] dark:border-[#30443B] shadow-xs hover:border-[#247A64]/40 dark:hover:border-[#55B89A]/50 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A64] dark:focus-visible:ring-[#55B89A] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#101B18] shrink-0"
        >
          <span
            className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors duration-200 ${
              !darkMode
                ? 'bg-[#153B35] text-white shadow-xs'
                : 'text-[#A6B4AC] hover:text-[#F1F5F2]'
            }`}
          >
            <Sun className="w-4 h-4" aria-hidden="true" />
          </span>
          <span
            className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors duration-200 ${
              darkMode
                ? 'bg-[#55B89A] text-[#0C1714] shadow-xs'
                : 'text-[#737D78] hover:text-[#153B35]'
            }`}
          >
            <Moon className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>
      </header>

      {/* Centered Role Selection Core */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-3xl flex flex-col items-center">
          <div className="text-center flex flex-col items-center gap-3 max-w-xl">
            <p className="font-label text-label-md font-medium text-[#247A64] dark:text-[#86CDB2] tracking-wide">
              GLA University · Smart Student Academic Dashboard
            </p>
            <h1 className="font-display font-bold text-[clamp(2rem,4vw,2.85rem)] leading-[1.12] tracking-[-0.025em] text-[#153B35] dark:text-[#F1F5F2] text-balance transition-colors duration-200">
              Your Academic Journey, Simplified.
            </h1>
            <p className="font-body text-body-md sm:text-body-lg text-[#737D78] dark:text-[#A6B4AC] text-pretty transition-colors duration-200">
              Select your portal to access attendance, marks, assignments, and academic progress.
            </p>
          </div>

          {/* Two Prominent Role Cards */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-5 mt-10 items-stretch">
            {/* Option 1: Continue as Student */}
            <button
              type="button"
              onClick={() => setRoute('student-login')}
              className="glademic-card group text-left bg-white/95 dark:bg-[#1A2924]/95 border border-[#E4E9E5] dark:border-[#30443B] rounded-2xl p-6 sm:p-7 shadow-xs hover:border-[#247A64] dark:hover:border-[#55B89A] flex flex-col justify-between gap-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A64] dark:focus-visible:ring-[#55B89A] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#101B18]"
            >
              <CardAmbientBackdrop variant={0} />
              <div className="flex flex-col gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#E9F1EC] dark:bg-[#213B33] text-[#247A64] dark:text-[#55B89A] border border-[#D4E3DA] dark:border-[#30443B] flex items-center justify-center group-hover:bg-[#247A64] group-hover:text-white dark:group-hover:bg-[#55B89A] dark:group-hover:text-[#0C1714] transition-colors duration-200 shrink-0">
                  <GraduationCap className="w-6 h-6" aria-hidden="true" />
                </div>

                <div className="flex flex-col gap-1.5">
                  <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2] transition-colors duration-200">
                    Student Portal
                  </h2>
                  <p className="font-body text-body-md text-[#737D78] dark:text-[#A6B4AC] text-pretty transition-colors duration-200">
                    Access your subjects, attendance, marks, assignments, and AI study planner.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E9E5] dark:border-[#30443B] flex items-center justify-between gap-3">
                <span className="font-label text-label-lg font-semibold text-[#247A64] dark:text-[#55B89A] group-hover:text-[#153B35] dark:group-hover:text-[#86CDB2] transition-colors duration-200">
                  Continue as Student
                </span>
                <span className="w-8 h-8 rounded-full bg-[#E9F1EC] dark:bg-[#22352E] text-[#153B35] dark:text-[#F1F5F2] group-hover:bg-[#247A64] dark:group-hover:bg-[#55B89A] group-hover:text-white dark:group-hover:text-[#0C1714] flex items-center justify-center transition-all duration-200 shrink-0">
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </button>

            {/* Option 2: Continue as Mentor */}
            <button
              type="button"
              onClick={() => setRoute('mentor-login')}
              className="glademic-card group text-left bg-white/95 dark:bg-[#1A2924]/95 border border-[#E4E9E5] dark:border-[#30443B] rounded-2xl p-6 sm:p-7 shadow-xs hover:border-[#153B35] dark:hover:border-[#86CDB2] flex flex-col justify-between gap-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#153B35] dark:focus-visible:ring-[#86CDB2] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#101B18]"
            >
              <CardAmbientBackdrop variant={2} />
              <div className="flex flex-col gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#E9F1EC] dark:bg-[#213B33] text-[#153B35] dark:text-[#86CDB2] border border-[#D4E3DA] dark:border-[#30443B] flex items-center justify-center group-hover:bg-[#153B35] group-hover:text-white dark:group-hover:bg-[#86CDB2] dark:group-hover:text-[#0C1714] transition-colors duration-200 shrink-0">
                  <UserCheck className="w-6 h-6" aria-hidden="true" />
                </div>

                <div className="flex flex-col gap-1.5">
                  <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2] transition-colors duration-200">
                    Class Mentor Portal
                  </h2>
                  <p className="font-body text-body-md text-[#737D78] dark:text-[#A6B4AC] text-pretty transition-colors duration-200">
                    Monitor student attendance, academic performance, and cohort progress.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E9E5] dark:border-[#30443B] flex items-center justify-between gap-3">
                <span className="font-label text-label-lg font-semibold text-[#153B35] dark:text-[#86CDB2] group-hover:text-[#247A64] dark:group-hover:text-[#55B89A] transition-colors duration-200">
                  Continue as Mentor
                </span>
                <span className="w-8 h-8 rounded-full bg-[#E9F1EC] dark:bg-[#22352E] text-[#153B35] dark:text-[#F1F5F2] group-hover:bg-[#153B35] dark:group-hover:bg-[#86CDB2] group-hover:text-white dark:group-hover:text-[#0C1714] flex items-center justify-center transition-all duration-200 shrink-0">
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto px-6 py-5 text-center">
        <p className="font-body text-body-sm text-[#737D78] dark:text-[#A6B4AC] transition-colors duration-200">
          © 2026 GLADEMIC · GLA University · Your Academics. Your Growth. Your GLA Journey.
        </p>
      </footer>
    </div>
  );
}
