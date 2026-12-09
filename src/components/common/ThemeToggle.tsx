import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';

interface ThemeToggleProps {
  size?: 'sm' | 'md';
}

export function ThemeToggle({ size = 'md' }: ThemeToggleProps) {
  const { darkMode, setDarkMode } = useGlademic();

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem('glademic_theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  const iconBoxSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-pressed={darkMode}
      title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="inline-flex items-center gap-1 p-1 rounded-full bg-white dark:bg-[#1A2924] border border-[#E4E9E5] dark:border-[#30443B] shadow-xs hover:border-[#247A64]/40 dark:hover:border-[#55B89A]/50 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A64] dark:focus-visible:ring-[#55B89A] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#101B18] shrink-0"
    >
      <span
        className={`inline-flex items-center justify-center ${iconBoxSize} rounded-full transition-colors duration-200 ${
          !darkMode
            ? 'bg-[#153B35] text-white shadow-xs'
            : 'text-[#A6B4AC] hover:text-[#F1F5F2]'
        }`}
      >
        <Sun className={iconSize} aria-hidden="true" />
      </span>
      <span
        className={`inline-flex items-center justify-center ${iconBoxSize} rounded-full transition-colors duration-200 ${
          darkMode
            ? 'bg-[#55B89A] text-[#0C1714] shadow-xs'
            : 'text-[#737D78] hover:text-[#153B35]'
        }`}
      >
        <Moon className={iconSize} aria-hidden="true" />
      </span>
    </button>
  );
}
