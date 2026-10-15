import { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

/** Resolves `light` | `dark` from ThemeProvider + `html` class (single active raster download). */
export function useResolvedThemeMode() {
  const { theme } = useTheme();
  const [mode, setMode] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setMode(root.classList.contains('dark') ? 'dark' : 'light');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [theme]);

  return mode;
}
