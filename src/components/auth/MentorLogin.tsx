import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  User,
  UserCheck,
} from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import { mapFirebaseAuthError, sendAccountPasswordReset } from '../../lib/authService';
import { FIREBASE_CONSTRAINTS } from '../../lib/firebase';
import { AmbientSceneBackground } from '../common/AmbientSceneBackground';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

const REMEMBERED_MENTOR_KEY = 'glademic_remembered_mentor_id';

function getInitialRememberedMentor(): { identifier: string; remember: boolean } {
  try {
    const saved = localStorage.getItem(REMEMBERED_MENTOR_KEY);
    if (saved) {
      return { identifier: saved, remember: true };
    }
  } catch {
    // Ignore storage errors
  }
  return { identifier: '', remember: true };
}

export function MentorLogin() {
  const { setRoute, loginWithCredentials, registerMentor, darkMode, setDarkMode } = useGlademic();
  const initialRemembered = getInitialRememberedMentor();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState(initialRemembered.identifier);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(initialRemembered.remember);

  // Registration-only fields
  const [fullName, setFullName] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [department, setDepartment] = useState('Computer Engineering & Applications');

  // Password recovery state
  const [showForgotBox, setShowForgotBox] = useState(false);
  const [resetEmail, setResetEmail] = useState(
    initialRemembered.identifier.includes('@') ? initialRemembered.identifier : ''
  );
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');

  const [identifierError, setIdentifierError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [bannerError, setBannerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem('glademic_theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setIdentifierError('');
    setPasswordError('');
    setBannerError('');
    setResetSuccessMsg('');
    setShowForgotBox(false);
  };

  const validateIdentifier = (value: string): string => {
    if (!value) {
      return mode === 'register'
        ? 'Please enter your official GLA faculty email.'
        : 'Please enter your Mentor email or registered Faculty ID.';
    }
    if (mode === 'register') {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(value) || value.length > FIREBASE_CONSTRAINTS.emailMax) {
        return 'Please enter a valid official email address.';
      }
      return '';
    }
    if (value.includes('@')) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(value)) {
        return 'Please enter a valid official email address.';
      }
    } else if (value.length < 3 || !FIREBASE_CONSTRAINTS.idPattern.test(value)) {
      return 'Faculty ID must be at least 3 alphanumeric characters.';
    }
    return '';
  };

  const handlePasswordReset = async () => {
    setBannerError('');
    setResetSuccessMsg('');
    const targetEmail = (resetEmail || (identifier.includes('@') ? identifier : '')).trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setBannerError('Enter your registered official email address to send a password reset link.');
      return;
    }

    setIsSendingReset(true);
    try {
      await sendAccountPasswordReset(targetEmail);
      setResetSuccessMsg(`Password reset email sent to ${targetEmail}. Check your inbox.`);
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err));
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const idTrimmed = identifier.trim();
    const pwTrimmed = password;

    const idErr = validateIdentifier(idTrimmed);
    const pwErr =
      pwTrimmed.length < 6 ? 'Password must be at least 6 characters.' : '';

    setIdentifierError(idErr);
    setPasswordError(pwErr);

    if (mode === 'register') {
      if (fullName.trim().length < FIREBASE_CONSTRAINTS.nameMin) {
        setBannerError('Please enter your full name (at least 2 characters).');
        return;
      }
      const cleanFacId = facultyId.trim();
      if (
        cleanFacId.length < FIREBASE_CONSTRAINTS.facultyIdMin ||
        cleanFacId.length > FIREBASE_CONSTRAINTS.facultyIdMax ||
        !FIREBASE_CONSTRAINTS.idPattern.test(cleanFacId)
      ) {
        setBannerError(
          'Faculty ID must be 3–40 characters (letters, numbers, hyphens, or underscores).'
        );
        return;
      }
    }

    if (idErr || pwErr) {
      setBannerError('Please correct the highlighted fields to continue.');
      return;
    }

    setBannerError('');
    setResetSuccessMsg('');
    setIsSubmitting(true);

    try {
      if (rememberMe && idTrimmed.includes('@')) {
        localStorage.setItem(REMEMBERED_MENTOR_KEY, idTrimmed.toLowerCase());
      } else if (!rememberMe) {
        localStorage.removeItem(REMEMBERED_MENTOR_KEY);
      }
    } catch {
      // Ignore storage errors
    }

    try {
      if (mode === 'login') {
        await loginWithCredentials('mentor', idTrimmed, pwTrimmed, rememberMe);
      } else {
        await registerMentor(
          {
            name: fullName.trim(),
            facultyId: facultyId.trim(),
            email: idTrimmed,
            password: pwTrimmed,
            department: department.trim(),
          },
          rememberMe
        );
      }
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#343B39] dark:bg-[#101B18] dark:text-[#F1F5F2] transition-colors duration-200 relative overflow-hidden">
      <AmbientSceneBackground variant="mentor-login" />

      {/* Top Navigation Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setRoute('landing')}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#153B35] dark:focus-visible:ring-[#55B89A] rounded-lg pr-1"
        >
          <div className="w-9 h-9 rounded-lg bg-[#153B35] dark:bg-[#55B89A] text-white dark:text-[#0C1714] flex items-center justify-center shadow-xs shrink-0 transition-colors duration-200">
            <GraduationCap className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-headline text-title-lg font-bold tracking-tight text-[#153B35] dark:text-[#F1F5F2] transition-colors duration-200">
            GLADEMIC
          </span>
        </button>

        {/* Right Controls: Back to Homepage & Light / Dark Mode Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setRoute('landing')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-[#737D78] dark:text-[#A6B4AC] hover:text-[#153B35] dark:hover:text-[#F1F5F2] hover:bg-[#E9F1EC]/70 dark:hover:bg-[#1A2924] transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A64] dark:focus-visible:ring-[#55B89A]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Homepage</span>
          </button>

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
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-6 sm:py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Authoritative Mentor Context & Cohort Illustration (Desktop) */}
          <section
            aria-label="Class Mentor Portal Overview"
            className="hidden lg:flex lg:col-span-5 flex-col gap-6"
          >
            <div className="flex flex-col gap-3">
              <p className="font-label text-label-md font-medium text-[#247A64] dark:text-[#86CDB2] tracking-wide">
                Class Mentor Portal · GLA University
              </p>
              <h2 className="font-display font-bold text-3xl leading-tight tracking-tight text-[#153B35] dark:text-[#F1F5F2] text-balance">
                Academic oversight with clarity.
              </h2>
              <p className="font-body text-body-md text-[#737D78] dark:text-[#A6B4AC] text-pretty max-w-md">
                Monitor B.Tech cohort attendance thresholds, review subject-level performance, and guide students early.
              </p>
            </div>

            {/* Clean Geometric Mentor Oversight SVG Illustration */}
            <div className="glademic-card rounded-2xl bg-[#153B35] dark:bg-[#1A2924] border border-[#247A64]/35 dark:border-[#30443B] p-6 shadow-sm">
              <CardAmbientBackdrop variant={2} tone="forest" />
              <svg
                viewBox="0 0 360 190"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto"
                role="img"
                aria-label="Illustration of mentor cohort oversight dashboard with attendance threshold analytics"
              >
                <rect
                  x="8"
                  y="10"
                  width="344"
                  height="170"
                  rx="14"
                  className="fill-[#0C1714]/75 dark:fill-[#101B18] stroke-[#86CDB2]/15 dark:stroke-[#30443B]"
                  strokeWidth="1.2"
                />
                <rect
                  x="26"
                  y="26"
                  width="308"
                  height="38"
                  rx="9"
                  className="fill-white/5 dark:fill-[#1A2924] stroke-white/10 dark:stroke-[#30443B]"
                  strokeWidth="1"
                />
                <circle cx="48" cy="45" r="11" fill="#55B89A" fillOpacity="0.2" />
                <path
                  d="M48 39L43 41.2V45.4C43 48.6 45.1 51.5 48 52.3C50.9 51.5 53 48.6 53 45.4V41.2L48 39Z"
                  stroke="#55B89A"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect x="68" y="40" width="96" height="6" rx="3" fill="#F1F5F2" fillOpacity="0.88" />
                <rect x="68" y="50" width="60" height="4" rx="2" fill="#A6B4AC" fillOpacity="0.65" />
                <rect x="274" y="39" width="46" height="12" rx="6" fill="#55B89A" fillOpacity="0.25" />
                <rect
                  x="26"
                  y="74"
                  width="186"
                  height="90"
                  rx="10"
                  className="fill-white/5 dark:fill-[#1A2924] stroke-white/10 dark:stroke-[#30443B]"
                  strokeWidth="1"
                />
                <circle cx="44" cy="95" r="7" fill="#55B89A" fillOpacity="0.4" />
                <rect x="59" y="92" width="76" height="6" rx="3" fill="#E9F1EC" fillOpacity="0.85" />
                <rect x="166" y="92" width="32" height="6" rx="3" fill="#55B89A" />
                <circle cx="44" cy="119" r="7" fill="#86CDB2" fillOpacity="0.35" />
                <rect x="59" y="116" width="64" height="6" rx="3" fill="#E9F1EC" fillOpacity="0.7" />
                <rect x="166" y="116" width="32" height="6" rx="3" fill="#86CDB2" />
                <circle cx="44" cy="143" r="7" fill="#D69A38" fillOpacity="0.35" />
                <rect x="59" y="140" width="84" height="6" rx="3" fill="#E9F1EC" fillOpacity="0.7" />
                <rect x="166" y="140" width="32" height="6" rx="3" fill="#D69A38" />
                <rect
                  x="224"
                  y="74"
                  width="110"
                  height="90"
                  rx="10"
                  className="fill-white/5 dark:fill-[#1A2924] stroke-white/10 dark:stroke-[#30443B]"
                  strokeWidth="1"
                />
                <line
                  x1="236"
                  y1="115"
                  x2="322"
                  y2="115"
                  stroke="#55B89A"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  strokeOpacity="0.6"
                />
                <path
                  d="M236 138L254 126L272 131L292 106L318 96"
                  stroke="#86CDB2"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="292" cy="106" r="3.5" fill="#55B89A" />
                <circle cx="318" cy="96" r="3.5" fill="#86CDB2" />
                <rect x="236" y="148" width="52" height="5" rx="2.5" fill="#A6B4AC" fillOpacity="0.55" />
              </svg>
            </div>

            {/* Quiet Unboxed Key Context */}
            <div className="pt-4 border-t border-[#E4E9E5] dark:border-[#30443B] grid grid-cols-2 gap-6">
              <div>
                <p className="font-headline text-title-lg font-semibold text-[#153B35] dark:text-[#F1F5F2] tabular-nums">
                  B.Tech Sem I
                </p>
                <p className="font-body text-body-sm text-[#737D78] dark:text-[#A6B4AC]">
                  Assigned student cohort
                </p>
              </div>
              <div>
                <p className="font-headline text-title-lg font-semibold text-[#247A64] dark:text-[#86CDB2] tabular-nums">
                  75% Threshold
                </p>
                <p className="font-body text-body-sm text-[#737D78] dark:text-[#A6B4AC]">
                  Early warning tracking
                </p>
              </div>
            </div>
          </section>

          {/* Right Column: Class Mentor Login / Registration Card */}
          <section
            aria-label="Class Mentor Login Form"
            className="lg:col-span-7 flex flex-col items-center lg:items-end"
          >
            <div className="w-full max-w-[440px] flex flex-col gap-4">
              {/* Mobile/Tablet Back to Homepage link */}
              <div className="sm:hidden">
                <button
                  type="button"
                  onClick={() => setRoute('landing')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#737D78] dark:text-[#A6B4AC] hover:text-[#153B35] dark:hover:text-[#F1F5F2] transition-colors duration-200"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back to Homepage</span>
                </button>
              </div>

              <div className="glademic-card bg-white/95 dark:bg-[#1A2924]/95 border border-[#E4E9E5] dark:border-[#30443B] rounded-2xl p-6 sm:p-8 shadow-[0_14px_40px_-14px_rgba(21,59,53,0.10)] dark:shadow-[0_18px_42px_-14px_rgba(0,0,0,0.6)] flex flex-col gap-5">
                <CardAmbientBackdrop variant={4} />
                {/* Authoritative Header */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#153B35] dark:bg-[#213B33] text-white dark:text-[#86CDB2] border border-[#153B35] dark:border-[#30443B] flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#737D78] dark:text-[#A6B4AC]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#247A64] dark:text-[#86CDB2]" aria-hidden="true" />
                      <span>Class Mentor Portal</span>
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <h1 className="font-display font-bold text-2xl sm:text-[26px] leading-tight tracking-tight text-[#153B35] dark:text-[#F1F5F2]">
                      {mode === 'login' ? 'Welcome Back, Mentor!' : 'Mentor Registration'}
                    </h1>
                    <p className="font-body text-body-md text-[#737D78] dark:text-[#A6B4AC]">
                      {mode === 'login'
                        ? 'Sign in to manage your students and academic activities.'
                        : 'Create your Class Mentor faculty account with your GLA University email and Faculty ID.'}
                    </p>
                  </div>
                </div>

                {/* Sign In / Create Account Switcher */}
                <div className="grid grid-cols-2 p-1 rounded-xl bg-[#E9F1EC]/75 dark:bg-[#101B18] border border-[#E4E9E5] dark:border-[#30443B]">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`py-2 rounded-lg font-label text-xs font-semibold transition-colors ${
                      mode === 'login'
                        ? 'bg-white dark:bg-[#1A2924] text-[#153B35] dark:text-[#F1F5F2] shadow-xs'
                        : 'text-[#737D78] dark:text-[#A6B4AC] hover:text-[#153B35] dark:hover:text-[#F1F5F2]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`py-2 rounded-lg font-label text-xs font-semibold transition-colors ${
                      mode === 'register'
                        ? 'bg-white dark:bg-[#1A2924] text-[#153B35] dark:text-[#F1F5F2] shadow-xs'
                        : 'text-[#737D78] dark:text-[#A6B4AC] hover:text-[#153B35] dark:hover:text-[#F1F5F2]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                  {bannerError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-[#FBEAEA] dark:bg-[#3B1D1D] border border-[#C65353]/35 dark:border-[#C65353]/50 text-[#8A2C2C] dark:text-[#F2A5A5] flex items-start gap-2.5"
                    >
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                      <p className="font-body text-body-sm">{bannerError}</p>
                    </div>
                  )}

                  {resetSuccessMsg && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-[#E9F1EC] dark:bg-[#1B3B2E] border border-[#23865B]/30 dark:border-[#55B89A]/40 text-[#153B35] dark:text-[#86CDB2] flex items-start gap-2.5"
                    >
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                      <p className="font-body text-body-sm">{resetSuccessMsg}</p>
                    </div>
                  )}

                  {mode === 'register' && (
                    <>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="mentor-full-name"
                          className="font-label text-label-lg font-medium text-[#343B39] dark:text-[#F1F5F2]"
                        >
                          Full Name
                        </label>
                        <div className="relative flex items-center">
                          <User
                            className="w-4 h-4 text-[#737D78] dark:text-[#A6B4AC] absolute left-3.5 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="mentor-full-name"
                            type="text"
                            autoComplete="name"
                            value={fullName}
                            disabled={isSubmitting}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Enter your full name"
                            required
                            className="w-full rounded-xl border border-[#E4E9E5] dark:border-[#30443B] pl-10 pr-4 py-2.5 font-body text-body-md bg-[#FAF9F6] dark:bg-[#101B18] text-[#343B39] dark:text-[#F1F5F2] placeholder:text-[#737D78]/70 dark:placeholder:text-[#A6B4AC]/60 focus:outline-none focus:ring-2 focus:border-[#247A64] dark:focus:border-[#55B89A] focus:ring-[#247A64]/20 dark:focus:ring-[#55B89A]/20"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="mentor-faculty-id"
                            className="font-label text-label-lg font-medium text-[#343B39] dark:text-[#F1F5F2]"
                          >
                            Faculty ID
                          </label>
                          <div className="relative flex items-center">
                            <Hash
                              className="w-4 h-4 text-[#737D78] dark:text-[#A6B4AC] absolute left-3.5 pointer-events-none"
                              aria-hidden="true"
                            />
                            <input
                              id="mentor-faculty-id"
                              type="text"
                              value={facultyId}
                              disabled={isSubmitting}
                              onChange={(e) => setFacultyId(e.target.value)}
                              placeholder="e.g. FAC-GLA-108"
                              required
                              className="w-full rounded-xl border border-[#E4E9E5] dark:border-[#30443B] pl-10 pr-3 py-2.5 font-body text-body-md bg-[#FAF9F6] dark:bg-[#101B18] text-[#343B39] dark:text-[#F1F5F2] placeholder:text-[#737D78]/70 dark:placeholder:text-[#A6B4AC]/60 focus:outline-none focus:ring-2 focus:border-[#247A64] dark:focus:border-[#55B89A] focus:ring-[#247A64]/20 dark:focus:ring-[#55B89A]/20"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="mentor-department"
                            className="font-label text-label-lg font-medium text-[#343B39] dark:text-[#F1F5F2]"
                          >
                            Department
                          </label>
                          <input
                            id="mentor-department"
                            type="text"
                            value={department}
                            disabled={isSubmitting}
                            onChange={(e) => setDepartment(e.target.value)}
                            placeholder="e.g. Computer Engineering"
                            className="w-full rounded-xl border border-[#E4E9E5] dark:border-[#30443B] px-3.5 py-2.5 font-body text-body-md bg-[#FAF9F6] dark:bg-[#101B18] text-[#343B39] dark:text-[#F1F5F2] placeholder:text-[#737D78]/70 dark:placeholder:text-[#A6B4AC]/60 focus:outline-none focus:ring-2 focus:border-[#247A64] dark:focus:border-[#55B89A] focus:ring-[#247A64]/20 dark:focus:ring-[#55B89A]/20"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Mentor Email / Registered ID */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="faculty-identifier"
                      className="font-label text-label-lg font-medium text-[#343B39] dark:text-[#F1F5F2]"
                    >
                      {mode === 'login' ? 'Official Email / Faculty ID' : 'Official Email Address'}
                    </label>
                    <div className="relative flex items-center">
                      <Mail
                        className="w-4 h-4 text-[#737D78] dark:text-[#A6B4AC] absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="faculty-identifier"
                        name="identifier"
                        type={mode === 'register' ? 'email' : 'text'}
                        autoComplete={mode === 'register' ? 'email' : 'username'}
                        value={identifier}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setIdentifier(e.target.value);
                          if (identifierError) setIdentifierError('');
                          if (bannerError) setBannerError('');
                        }}
                        placeholder={
                          mode === 'register'
                            ? 'faculty.name@gla.ac.in'
                            : 'Official email or Faculty ID'
                        }
                        required
                        aria-invalid={Boolean(identifierError)}
                        className={`w-full rounded-xl border pl-10 pr-4 py-2.5 font-body text-body-md bg-[#FAF9F6] dark:bg-[#101B18] text-[#343B39] dark:text-[#F1F5F2] placeholder:text-[#737D78]/70 dark:placeholder:text-[#A6B4AC]/60 focus:outline-none focus:ring-2 transition-colors duration-150 disabled:opacity-60 ${
                          identifierError
                            ? 'border-[#C65353] focus:border-[#C65353] focus:ring-[#C65353]/20'
                            : 'border-[#E4E9E5] dark:border-[#30443B] focus:border-[#247A64] dark:focus:border-[#55B89A] focus:ring-[#247A64]/20 dark:focus:ring-[#55B89A]/20'
                        }`}
                      />
                    </div>
                    {identifierError && (
                      <p className="font-body text-xs text-[#C65353] dark:text-[#F2A5A5]">
                        {identifierError}
                      </p>
                    )}
                  </div>

                  {/* Password */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mentor-password"
                      className="font-label text-label-lg font-medium text-[#343B39] dark:text-[#F1F5F2]"
                    >
                      Password
                    </label>
                    <div className="relative flex items-center">
                      <Lock
                        className="w-4 h-4 text-[#737D78] dark:text-[#A6B4AC] absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="mentor-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        value={password}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (passwordError) setPasswordError('');
                          if (bannerError) setBannerError('');
                        }}
                        placeholder={
                          mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'
                        }
                        required
                        aria-invalid={Boolean(passwordError)}
                        className={`w-full rounded-xl border pl-10 pr-11 py-2.5 font-body text-body-md bg-[#FAF9F6] dark:bg-[#101B18] text-[#343B39] dark:text-[#F1F5F2] placeholder:text-[#737D78]/70 dark:placeholder:text-[#A6B4AC]/60 focus:outline-none focus:ring-2 transition-colors duration-150 disabled:opacity-60 ${
                          passwordError
                            ? 'border-[#C65353] focus:border-[#C65353] focus:ring-[#C65353]/20'
                            : 'border-[#E4E9E5] dark:border-[#30443B] focus:border-[#247A64] dark:focus:border-[#55B89A] focus:ring-[#247A64]/20 dark:focus:ring-[#55B89A]/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#737D78] dark:text-[#A6B4AC] hover:text-[#153B35] dark:hover:text-[#F1F5F2] hover:bg-[#E9F1EC] dark:hover:bg-[#22352E] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A64] dark:focus-visible:ring-[#55B89A]"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {passwordError && (
                      <p className="font-body text-xs text-[#C65353] dark:text-[#F2A5A5]">
                        {passwordError}
                      </p>
                    )}
                  </div>

                  {/* Remember Me & Forgot Password */}
                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none group">
                      <span className="relative inline-flex items-center justify-center">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="peer sr-only"
                        />
                        <span className="w-4 h-4 rounded border border-[#D2DBD5] dark:border-[#3C5248] bg-white dark:bg-[#101B18] peer-checked:bg-[#153B35] dark:peer-checked:bg-[#55B89A] peer-checked:border-[#153B35] dark:peer-checked:border-[#55B89A] peer-focus-visible:ring-2 peer-focus-visible:ring-[#247A64]/40 flex items-center justify-center transition-colors duration-150">
                          {rememberMe && (
                            <Check className="w-3 h-3 text-white dark:text-[#0C1714] stroke-[3]" aria-hidden="true" />
                          )}
                        </span>
                      </span>
                      <span className="font-body text-body-sm text-[#737D78] dark:text-[#A6B4AC] group-hover:text-[#343B39] dark:group-hover:text-[#F1F5F2] transition-colors">
                        Remember Me
                      </span>
                    </label>

                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotBox((prev) => !prev);
                          if (!resetEmail && identifier.includes('@')) {
                            setResetEmail(identifier);
                          }
                        }}
                        className="font-label text-label-md font-medium text-[#153B35] dark:text-[#86CDB2] hover:text-[#247A64] dark:hover:text-[#55B89A] transition-colors duration-150 focus-visible:outline-none focus-visible:underline"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>

                  {/* Inline Firebase Password Recovery */}
                  {mode === 'login' && showForgotBox && (
                    <div className="p-3 rounded-xl bg-[#E9F1EC]/75 dark:bg-[#14221D] border border-[#E4E9E5] dark:border-[#30443B] flex flex-col gap-2">
                      <p className="font-body text-xs text-[#343B39] dark:text-[#A6B4AC]">
                        Enter your registered official email to receive a Firebase password reset link:
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="email"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="faculty.name@gla.ac.in"
                          className="flex-1 rounded-lg border border-[#E4E9E5] dark:border-[#30443B] bg-white dark:bg-[#101B18] px-3 py-1.5 text-xs text-[#343B39] dark:text-[#F1F5F2] focus:outline-none focus:border-[#247A64] dark:focus:border-[#55B89A]"
                        />
                        <button
                          type="button"
                          onClick={handlePasswordReset}
                          disabled={isSendingReset}
                          className="px-3 py-1.5 rounded-lg bg-[#153B35] hover:bg-[#247A64] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
                        >
                          {isSendingReset ? 'Sending...' : 'Send Reset Link'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Authoritative Primary Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="mt-1 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#153B35] hover:bg-[#247A64] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-lg font-semibold shadow-sm hover:shadow transition-all duration-200 disabled:opacity-75 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#153B35] dark:focus-visible:ring-[#55B89A] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1A2924] whitespace-nowrap"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {mode === 'login' ? 'Login as Mentor' : 'Create Mentor Account'}
                        </span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </form>

                {/* Quiet Governance Note */}
                <div className="pt-4 border-t border-[#E4E9E5] dark:border-[#30443B] flex items-center gap-2 text-xs text-[#737D78] dark:text-[#A6B4AC]">
                  <BadgeCheck className="w-3.5 h-3.5 text-[#247A64] dark:text-[#86CDB2] shrink-0" aria-hidden="true" />
                  <span>Role-scoped access for B.Tech cohort oversight</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#737D78] dark:text-[#A6B4AC]">
        <p>© 2026 GLADEMIC · GLA University</p>
        <button
          type="button"
          onClick={() => setRoute('landing')}
          className="hover:text-[#153B35] dark:hover:text-[#F1F5F2] transition-colors duration-150"
        >
          Return to Homepage
        </button>
      </footer>
    </div>
  );
}
