import { useEffect, useState } from 'react';

export function useCountdown(endsAt: number | null, serverOffsetMs: number, active: boolean) {
  const computeRemaining = () => {
    if (!active || endsAt === null) return 0;
    const estimatedServerNow = Date.now() + serverOffsetMs;
    return Math.max(0, endsAt - estimatedServerNow);
  };

  const [remainingMs, setRemainingMs] = useState<number>(computeRemaining);

  useEffect(() => {
    if (!active || endsAt === null) {
      setRemainingMs(0);
      return;
    }

    setRemainingMs(computeRemaining());
    const id = window.setInterval(() => {
      const next = Math.max(0, endsAt - (Date.now() + serverOffsetMs));
      setRemainingMs(next);
      if (next === 0) {
        window.clearInterval(id);
      }
    }, 100);

    return () => {
      window.clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endsAt, serverOffsetMs, active]);

  return {
    remainingMs,
    expired: active && endsAt !== null && remainingMs <= 0,
  };
}
