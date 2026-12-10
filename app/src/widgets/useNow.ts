import { useEffect, useState } from 'preact/hooks';

const minuteOf = (date: Date) => Math.floor(date.getTime() / 60000);

/** The time, renewed every minute. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      const next = new Date();
      setNow((old) => (minuteOf(old) === minuteOf(next) ? old : next));
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
