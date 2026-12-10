'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { remainingText } from '@/lib/format';

export function Countdown({
  endsAt,
  className,
  prefix = '⏱ '
}: {
  endsAt: string;
  className?: string;
  prefix?: string;
}) {
  const [text, setText] = useState(() => remainingText(endsAt));

  useEffect(() => {
    setText(remainingText(endsAt));
    const timer = window.setInterval(() => {
      setText(remainingText(endsAt));
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  const ended = text === '마감';

  return (
    <span
      className={cn('font-mono text-[11.5px] font-bold tabular-nums', ended ? 'text-ink-3' : 'text-orange', className)}
      suppressHydrationWarning
    >
      {prefix}
      {text}
    </span>
  );
}
