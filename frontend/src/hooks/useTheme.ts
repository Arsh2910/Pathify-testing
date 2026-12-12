import { useEffect, useSyncExternalStore } from 'react';

const key = 'goalweave_theme';
const snapshot = () => (localStorage.getItem(key) || localStorage.getItem('trailhead_theme')) === 'dark';
function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh);
  window.addEventListener('gw-theme', refresh);
  return () => {
    window.removeEventListener('storage', refresh);
    window.removeEventListener('gw-theme', refresh);
  };
}
export function useTheme() {
  const isDark = useSyncExternalStore(subscribe, snapshot);
  useEffect(() => { document.documentElement.classList.toggle('dark', isDark); }, [isDark]);
  function toggle() {
    localStorage.setItem(key, isDark ? 'light' : 'dark');
    window.dispatchEvent(new Event('gw-theme'));
  }
  return { isDark, toggle };
}
