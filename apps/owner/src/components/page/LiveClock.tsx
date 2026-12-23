'use client';

import { useEffect, useState } from 'react';

const zone = 'Asia/Jakarta';
const day = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: zone });
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: zone });

/** The server sends its own time first, so the date is readable before the clock starts ticking. */
export function LiveClock({ now }: { now: string }) {
  const [time, setTime] = useState(() => new Date(now));
  useEffect(() => {
    setTime(new Date());
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time dateTime={time.toISOString()} className="block sm:text-right" suppressHydrationWarning>
      <span className="block text-2xl font-semibold tabular-nums text-foreground sm:text-3xl" suppressHydrationWarning>{clock.format(time)} <span className="text-sm font-medium text-muted-foreground">WIB</span></span>
      <span className="block text-sm text-muted-foreground" suppressHydrationWarning>{day.format(time)}</span>
    </time>
  );
}
