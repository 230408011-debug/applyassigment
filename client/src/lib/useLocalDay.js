import { useEffect, useState } from 'react';
import { localDay } from './tasks.js';
export function useLocalDay() {
  const [today, setToday] = useState(localDay);
  useEffect(() => {
    const update = () => setToday(localDay());
    const interval = setInterval(update, 30000);
    window.addEventListener('focus', update);
    return () => { clearInterval(interval); window.removeEventListener('focus', update); };
  }, []);
  return today;
}
