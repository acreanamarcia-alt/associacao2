import { Moon, Sun } from 'lucide-react';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'arsbp_theme_mode';

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }

    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', theme === 'dark' ? '#0A100E' : '#1E5631');
    }

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}

interface ThemeToggleButtonProps {
  variant?: 'header' | 'mobile' | 'admin';
  className?: string;
}

export function ThemeToggleButton({
  variant = 'header',
  className = '',
}: ThemeToggleButtonProps) {
  const { isDark, toggleTheme } = useTheme();
  const { lang } = useLanguage();

  const label =
    lang === 'en'
      ? isDark
        ? 'Light mode'
        : 'Dark mode'
      : lang === 'es'
        ? isDark
          ? 'Modo claro'
          : 'Modo oscuro'
        : isDark
          ? 'Modo claro'
          : 'Modo escuro';

  const ariaLabel =
    lang === 'en'
      ? isDark
        ? 'Switch to light mode'
        : 'Switch to dark mode'
      : lang === 'es'
        ? isDark
          ? 'Cambiar a modo claro'
          : 'Cambiar a modo oscuro'
        : isDark
          ? 'Alternar para modo claro'
          : 'Alternar para modo escuro';

  if (variant === 'mobile') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={ariaLabel}
        aria-pressed={isDark}
        className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md border border-[#D6CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F5F1E8] dark:border-[#D4AF37]/35 dark:bg-[#131F1B] dark:text-[#F3F4F6] dark:hover:bg-[#1B2B25] ${className}`}
      >
        {isDark ? (
          <Sun className="h-3.5 w-3.5 text-[#E5C158]" aria-hidden="true" />
        ) : (
          <Moon className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
        )}
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={ariaLabel}
      aria-label={ariaLabel}
      aria-pressed={isDark}
      className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#EFEBE3] px-2.5 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-white dark:border-[#D4AF37]/35 dark:bg-[#131F1B] dark:text-[#F3F4F6] dark:hover:bg-[#1B2B25] whitespace-nowrap shrink-0 ${className}`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-[#E5C158]" aria-hidden="true" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-[#1E5631]" aria-hidden="true" />
      )}
      <span className={variant === 'header' ? 'hidden 2xl:inline' : 'inline'}>
        {isDark ? (lang === 'en' ? 'Light' : 'Claro') : lang === 'en' ? 'Dark' : 'Escuro'}
      </span>
    </button>
  );
}
