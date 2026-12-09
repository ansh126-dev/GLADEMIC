import React, { useMemo, useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import type { ScreenRoute } from '../../types/academic';
import { MaterialIcon } from '../common/MaterialIcon';
import { ThemeToggle } from '../common/ThemeToggle';
import { UserAvatar } from '../common/UserAvatar';
import { AmbientSceneBackground } from '../common/AmbientSceneBackground';

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const {
    role,
    route,
    setRoute,
    logout,
    students,
    activeStudent,
    mentorProfile,
    setActiveStudentId,
    globalSearch,
    setGlobalSearch,
    notifications,
    markAllNotificationsRead,
  } = useGlademic();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const pendingOrOverdueCount = useMemo(
    () => (activeStudent?.assignments ?? []).filter((a) => a.status !== 'Completed').length,
    [activeStudent?.assignments]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const profileRoute: ScreenRoute =
    role === 'mentor' ? 'mentor-profile' : 'student-profile';

  const navItems: Array<{
    key: ScreenRoute;
    label: string;
    icon: string;
    badge?: number;
  }> = [
    { key: 'overview', label: 'Dashboard', icon: 'dashboard' },
    { key: 'subjects', label: 'Academic Details', icon: 'menu_book' },
    {
      key: 'assignments',
      label: 'Assignments',
      icon: 'assignment',
      badge: pendingOrOverdueCount,
    },
    { key: 'progress', label: 'Academic Progress', icon: 'insights' },
    { key: 'assistant', label: 'AI Study Assistant', icon: 'auto_awesome' },
    { key: profileRoute, label: 'My Profile', icon: 'person' },
    { key: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const handleNavClick = (key: ScreenRoute) => {
    setRoute(key);
    setMobileOpen(false);
  };

  const searchPlaceholder =
    route === 'subjects' || route === 'subject-detail'
      ? 'Filter by course code, subject, or faculty...'
      : route === 'assignments'
      ? 'Search assignments or subjects...'
      : route === 'assistant'
      ? 'Search study recommendations...'
      : 'Search GLA subjects, assignments...';

  const displayName =
    role === 'mentor'
      ? mentorProfile?.name || 'Class Mentor'
      : activeStudent?.name || 'Student';
  const displaySubtitle =
    role === 'mentor'
      ? `${mentorProfile?.designation || 'Faculty Mentor'} · GLA`
      : activeStudent?.program || 'GLA University';
  const avatarSrc =
    role === 'mentor' ? mentorProfile?.avatarUrl : activeStudent?.avatarUrl;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-primary/40 z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-40 min-h-screen bg-[#153B35] dark:bg-[#0C1714] dark:border-r dark:border-[#30443B] text-white flex flex-col justify-between transform transition-transform duration-200 lg:static shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'w-64 lg:w-16' : 'w-64'}`}
      >
        <div className="flex flex-col gap-gutter-lg p-gutter-md">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-gutter-sm px-gutter-sm py-gutter-xs">
            <button
              type="button"
              onClick={() => handleNavClick('overview')}
              className="flex items-center gap-gutter-sm min-w-0 text-left"
            >
              <div className="w-9 h-9 rounded bg-[#247A64] dark:bg-[#55B89A] text-white dark:text-[#0C1714] flex items-center justify-center shrink-0 shadow-xs">
                <MaterialIcon name="school" className="text-headline-sm" />
              </div>
              <div className={`min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
                <p className="font-headline text-title-lg text-white truncate">
                  GLADEMIC
                </p>
                <p className="font-label text-label-sm text-[#B8D5C7] dark:text-[#A6B4AC] truncate">
                  GLA University
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded text-[#E9F1EC] hover:bg-[#247A64]/30"
            >
              <MaterialIcon name="close" className="text-title-lg" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-gutter-xs" aria-label="Dashboard sections">
            {navItems.map((item) => {
              const active =
                route === item.key ||
                (item.key === 'subjects' && route === 'subject-detail');
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  aria-current={active ? 'page' : undefined}
                  title={isCollapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-sm py-gutter-sm rounded font-label text-label-lg transition-colors duration-150 text-left ${
                    active
                      ? 'bg-[#247A64] text-white dark:bg-[#55B89A] dark:text-[#0C1714] shadow-xs'
                      : 'text-white/90 dark:text-[#F1F5F2]/85 hover:bg-[#247A64]/25 dark:hover:bg-[#1A2924] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-gutter-sm min-w-0">
                    <MaterialIcon
                      name={item.icon}
                      filled={active}
                      className={`text-title-lg shrink-0 ${
                        active
                          ? 'text-white dark:text-[#0C1714]'
                          : 'text-[#9BC7B4] dark:text-[#86CDB2]/80'
                      }`}
                    />
                    <span
                      className={`truncate whitespace-nowrap ${
                        isCollapsed ? 'lg:hidden' : ''
                      }`}
                    >
                      {item.label}
                    </span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      role="status"
                      className={`inline-flex items-center justify-center min-w-6 h-6 px-gutter-xs rounded-full font-label text-label-sm tabular-nums shrink-0 ${
                        active
                          ? 'bg-[#E9F1EC] text-[#153B35] dark:bg-[#0C1714] dark:text-[#86CDB2]'
                          : 'bg-[#247A64]/60 text-white dark:bg-[#1A2924] dark:text-[#86CDB2] dark:border dark:border-[#30443B]'
                      } ${isCollapsed ? 'lg:hidden' : ''}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-gutter-md border-t border-[#247A64]/35 dark:border-[#30443B] flex flex-col gap-gutter-sm">
          <div
            className={`bg-[#1E4D45]/75 dark:bg-[#1A2924] border border-[#247A64]/25 dark:border-[#30443B] rounded-md p-gutter-sm ${
              isCollapsed ? 'lg:hidden' : ''
            }`}
          >
            <p className="font-label text-label-sm text-[#A8CFC0] dark:text-[#86CDB2]">
              {role === 'mentor' ? 'Monitoring Student' : 'Class Mentor'}
            </p>
            <p className="font-title text-title-md text-white dark:text-[#F1F5F2] truncate">
              {role === 'mentor'
                ? activeStudent?.name || 'No Assigned Students'
                : activeStudent?.mentorName || mentorProfile?.name || 'Class Mentor'}
            </p>
            <p className="font-body text-body-sm text-[#C7DDD3] dark:text-[#A6B4AC] truncate">
              {role === 'mentor'
                ? activeStudent?.rollNo || 'Awaiting student assignment'
                : `Section · ${activeStudent?.section || 'B.Tech Sem I'}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded text-[#C8DFD4] dark:text-[#A6B4AC] hover:bg-[#247A64]/25 dark:hover:bg-[#1A2924] hover:text-white font-label text-label-md transition-colors duration-150"
          >
            <MaterialIcon
              name={isCollapsed ? 'left_panel_open' : 'left_panel_close'}
              className="text-title-lg shrink-0"
            />
            <span className={`whitespace-nowrap ${isCollapsed ? 'lg:hidden' : ''}`}>
              Collapse sidebar
            </span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <AmbientSceneBackground variant="dashboard" />
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-surface-container-lowest border-b border-outline-variant px-gutter-md lg:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-low text-on-surface hover:bg-surface-container shrink-0"
            >
              <MaterialIcon name="menu" className="text-title-lg" />
            </button>

            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                if (globalSearch.trim() && route !== 'subjects' && route !== 'assignments') {
                  setRoute('subjects');
                }
              }}
              className="relative flex items-center w-full max-w-sm"
            >
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                className="w-full pl-gutter-md pr-10 py-gutter-sm rounded bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-on-surface-variant font-body text-body-md focus:bg-surface-container-lowest focus:border-[#247A64] dark:focus:border-[#55B89A] focus:ring-2 focus:ring-[#247A64]/20 dark:focus:ring-[#55B89A]/20 focus:outline-none transition-colors duration-150"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-2 inline-flex items-center justify-center w-7 h-7 rounded text-on-surface-variant hover:text-[#153B35] dark:hover:text-[#55B89A]"
              >
                <MaterialIcon name="search" className="text-title-lg" />
              </button>
            </form>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <span className="hidden md:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-[#E9F1EC] text-[#153B35] dark:bg-[#1A2924] dark:text-[#86CDB2] dark:border dark:border-[#30443B] font-label text-label-md whitespace-nowrap">
              <MaterialIcon name="calendar_today" className="text-title-md" />
              B.Tech · Sem I · 2026
            </span>

            {/* Light / Dark Mode Toggle */}
            <ThemeToggle size="sm" />

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low hover:text-primary dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-150"
              >
                <MaterialIcon name="notifications" className="text-title-lg" />
              </button>
              {unreadCount > 0 && (
                <span
                  role="status"
                  aria-label="Unread notifications"
                  className="absolute top-1.5 right-1.5 inline-block w-2.5 h-2.5 rounded-full bg-error ring-2 ring-surface-container-lowest"
                />
              )}

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-surface-container-lowest border border-outline-variant rounded-md shadow-lg p-gutter-md z-30 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between pb-gutter-xs border-b border-outline-variant">
                    <span className="font-title text-title-md text-on-surface">
                      Academic Alerts ({unreadCount})
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="font-label text-label-sm text-[#247A64] dark:text-[#55B89A] hover:text-[#153B35] dark:hover:text-[#86CDB2]"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="flex flex-col gap-gutter-xs max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          setRoute(n.type === 'error' ? 'subjects' : 'assignments');
                        }}
                        className={`text-left p-gutter-sm rounded border transition-colors duration-150 ${
                          n.read
                            ? 'bg-surface-container-lowest border-outline-variant opacity-80'
                            : 'bg-surface-container-low border-outline'
                        } hover:border-secondary`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-title text-label-lg text-on-surface">
                            {n.title}
                          </span>
                          <span className="font-label text-label-sm text-on-surface-variant shrink-0">
                            {n.time}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                          {n.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile & Role Menu */}
            <div className="relative pl-gutter-sm border-l border-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((p) => !p);
                  setNotifOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                className="flex items-center gap-gutter-sm rounded px-1.5 py-1 hover:bg-surface-container-low transition-colors duration-150 text-left"
              >
                <UserAvatar src={avatarSrc} name={displayName} />
                <div className="hidden md:block">
                  <p className="font-title text-title-md text-on-surface whitespace-nowrap">
                    {displayName}
                  </p>
                  <p className="font-label text-label-sm text-on-surface-variant whitespace-nowrap">
                    {displaySubtitle}
                  </p>
                </div>
                <MaterialIcon name="expand_more" className="text-title-md text-on-surface-variant hidden md:inline-block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-surface-container-lowest border border-outline-variant rounded-md shadow-lg p-gutter-sm z-30 flex flex-col gap-gutter-xs">
                  <div className="px-gutter-sm py-gutter-xs border-b border-outline-variant">
                    <p className="font-title text-title-md text-on-surface">{displayName}</p>
                    <p className="font-body text-body-sm text-on-surface-variant truncate">
                      {role === 'mentor'
                        ? mentorProfile?.email || ''
                        : activeStudent?.email || ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setRoute(profileRoute);
                    }}
                    className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-on-surface hover:bg-surface-container-low font-label text-label-md text-left"
                  >
                    <MaterialIcon name="person" className="text-title-md" />
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logout();
                    }}
                    className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-on-error-container hover:bg-error-container font-label text-label-md text-left"
                  >
                    <MaterialIcon name="logout" className="text-title-md" />
                    <span>Switch Role / Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mentor Cohort Switcher Bar (Only visible in Mentor Role) */}
        {role === 'mentor' && (
          <div className="bg-[#E9F1EC]/65 dark:bg-[#14221D] border-b border-outline-variant px-gutter-md lg:px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <MaterialIcon name="how_to_reg" className="text-title-lg text-[#247A64] dark:text-[#55B89A]" />
              <span className="font-label text-label-md text-[#153B35] dark:text-[#F1F5F2] font-semibold">
                Class Mentor Oversight · {mentorProfile?.assignedSection || 'B.Tech Cohort'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              {students.length === 0 ? (
                <span className="font-label text-label-sm text-on-surface-variant">
                  0 assigned students linked yet
                </span>
              ) : (
                <>
                  <span className="font-label text-label-sm text-on-surface-variant mr-1">
                    Inspecting student:
                  </span>
                  {students.map((stu) => {
                    const isSelected = stu.id === activeStudent?.id;
                    return (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => setActiveStudentId(stu.id)}
                        className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-150 whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#153B35] text-white dark:bg-[#55B89A] dark:text-[#0C1714]'
                            : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low'
                        }`}
                      >
                        {stu.name} ({stu.rollNo.slice(-4)})
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="relative z-10 flex-1 p-gutter-md lg:p-gutter-lg w-full flex flex-col gap-gutter-lg">
          {children}
        </main>
      </div>
    </div>
  );
}
