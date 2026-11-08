import { useEffect, useState } from 'react';
import { formatWeeklySchedule, parseWeeklySchedule } from './working-hours';

export function useOpeningHours(locale: string, fallback: string, closedLabel: string, appointmentNote: string): string {
  const [schedule, setSchedule] = useState<ReturnType<typeof parseWeeklySchedule>>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/admin/working-days', { cache: 'no-store', signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Opening hours could not be loaded.');
        return response.json();
      })
      .then((data: { schedule?: unknown }) => {
        const parsed = parseWeeklySchedule(data.schedule);
        if (parsed) setSchedule(parsed);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== 'AbortError') {
          console.error('Could not load public opening hours:', error);
        }
      });

    return () => controller.abort();
  }, [locale]);

  if (!schedule) return fallback;
  return formatWeeklySchedule(schedule, locale, closedLabel, appointmentNote);
}
