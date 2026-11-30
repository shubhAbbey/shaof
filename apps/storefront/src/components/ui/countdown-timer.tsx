'use client';

import React, { useState, useEffect } from 'react';

export interface CountdownTimerProps {
  targetDate?: string | Date | null;
  className?: string;
  onExpire?: () => void;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  isValid: boolean;
}

function calculateTimeRemaining(targetDate?: string | Date | null): TimeRemaining {
  if (!targetDate) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true, isValid: false };
  }

  const targetMs = typeof targetDate === 'string' ? new Date(targetDate).getTime() : targetDate.getTime();
  if (isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true, isValid: false };
  }

  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true, isValid: true };
  }

  const seconds = Math.floor((diffMs / 1000) % 60);
  const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  return { days, hours, minutes, seconds, isExpired: false, isValid: true };
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({ targetDate, className = '', onExpire }) => {
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState<TimeRemaining>(() => calculateTimeRemaining(targetDate));

  useEffect(() => {
    setMounted(true);
    const update = () => {
      const remaining = calculateTimeRemaining(targetDate);
      setTime(remaining);
      if (remaining.isValid && remaining.isExpired && onExpire) {
        onExpire();
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [targetDate, onExpire]);

  // Fail-closed: If not mounted, invalid date, or expired, do not display a fake or broken countdown
  if (!mounted || !time.isValid || time.isExpired) {
    return null;
  }

  const pad = (n: number) => n.toString().padStart(2, '0');
  const accessibleLabel = `${time.days > 0 ? `${time.days} days ` : ''}${time.hours} hours ${time.minutes} minutes ${time.seconds} seconds remaining`;

  return (
    <div
      role="timer"
      aria-live="polite"
      aria-label={`Deal countdown: ${accessibleLabel}`}
      className={`inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm font-black tabular-nums tracking-wider ${className}`}
    >
      {time.days > 0 && (
        <>
          <span className="flex items-center justify-center rounded-md bg-black/40 px-2 py-1 min-w-[28px] text-white">
            {pad(time.days)}
          </span>
          <span className="text-white/60 font-bold">:</span>
        </>
      )}
      <span className="flex items-center justify-center rounded-md bg-black/40 px-2 py-1 min-w-[28px] text-white">
        {pad(time.hours)}
      </span>
      <span className="text-white/60 font-bold">:</span>
      <span className="flex items-center justify-center rounded-md bg-black/40 px-2 py-1 min-w-[28px] text-white">
        {pad(time.minutes)}
      </span>
      <span className="text-white/60 font-bold">:</span>
      <span className="flex items-center justify-center rounded-md bg-black/40 px-2 py-1 min-w-[28px] text-white">
        {pad(time.seconds)}
      </span>
    </div>
  );
};

CountdownTimer.displayName = 'CountdownTimer';
