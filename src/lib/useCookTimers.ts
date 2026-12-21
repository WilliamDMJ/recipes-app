import { useCallback, useEffect, useRef, useState } from 'react';
import { Vibration } from 'react-native';

export type CookTimer = {
  id: string;
  /** e.g. "20 minutes" */
  label: string;
  /** Step it belongs to, counted from 0. */
  step: number;
  seconds: number;
  /** When it rings, in ms since epoch. Unset while paused. */
  endsAt?: number;
  /** Seconds left while paused. */
  remaining: number;
  ringing: boolean;
};

const RING_PATTERN = [0, 600, 400];

/**
 * Kitchen timers for cooking mode. Several can run at once (fries in the oven
 * while the steak fries). Times come from timestamps, so they stay right if
 * the phone is slow to redraw.
 */
export function useCookTimers() {
  const [timers, setTimers] = useState<CookTimer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const running = timers.some((t) => t.endsAt && !t.ringing);
  const ringing = timers.some((t) => t.ringing);
  const wasRinging = useRef(false);

  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => {
      const at = Date.now();
      setNow(at);
      // Ring timers that have reached zero.
      const due = (t: CookTimer) => !!t.endsAt && !t.ringing && t.endsAt <= at;
      setTimers((list) => (list.some(due) ? list.map((t) => (due(t) ? { ...t, ringing: true, remaining: 0 } : t)) : list));
    }, 250);
    return () => clearInterval(tick);
  }, [running]);

  useEffect(() => {
    if (ringing && !wasRinging.current) Vibration.vibrate(RING_PATTERN, true);
    if (!ringing && wasRinging.current) Vibration.cancel();
    wasRinging.current = ringing;
  }, [ringing]);

  useEffect(() => () => Vibration.cancel(), []);

  const secondsLeft = useCallback(
    (t: CookTimer) => (t.ringing ? 0 : t.endsAt ? Math.max(0, (t.endsAt - now) / 1000) : t.remaining),
    [now],
  );

  const start = useCallback((step: number, label: string, seconds: number) => {
    const id = `${step}-${label}`;
    const at = Date.now();
    setNow(at);
    setTimers((list) => [
      ...list.filter((t) => t.id !== id),
      { id, label, step, seconds, endsAt: at + seconds * 1000, remaining: seconds, ringing: false },
    ]);
  }, []);

  const pause = useCallback((id: string) => {
    const at = Date.now();
    setTimers((list) =>
      list.map((t) =>
        t.id === id && t.endsAt ? { ...t, endsAt: undefined, remaining: Math.max(0, (t.endsAt - at) / 1000) } : t,
      ),
    );
  }, []);

  const resume = useCallback((id: string) => {
    const at = Date.now();
    setNow(at);
    setTimers((list) => list.map((t) => (t.id === id && !t.endsAt ? { ...t, endsAt: at + t.remaining * 1000 } : t)));
  }, []);

  /** Stops a timer and takes it away (also silences it). */
  const stop = useCallback((id: string) => setTimers((list) => list.filter((t) => t.id !== id)), []);

  const find = useCallback((step: number, label: string) => timers.find((t) => t.id === `${step}-${label}`), [timers]);

  return { timers, secondsLeft, start, pause, resume, stop, find };
}
