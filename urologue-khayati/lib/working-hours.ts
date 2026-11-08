export type WorkingHourInterval = {
  opensAt: string;
  closesAt: string;
};

export type WorkingDaySchedule = {
  isOpen: boolean;
  intervals: WorkingHourInterval[];
};

export type WeeklySchedule = WorkingDaySchedule[];

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = Array.from({ length: 7 }, (_, day) => ({
  isOpen: day === 3 || day === 5,
  intervals: day === 3 || day === 5 ? [{ opensAt: '16:00', closesAt: '20:00' }] : [],
}));

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function parseWeeklySchedule(value: unknown): WeeklySchedule | null {
  if (Array.isArray(value) && value.every((day) => Number.isInteger(day) && day >= 0 && day <= 6)) {
    return DEFAULT_WEEKLY_SCHEDULE.map((day, index) => ({
      ...day,
      isOpen: value.includes(index),
      intervals: value.includes(index) ? [{ opensAt: '16:00', closesAt: '20:00' }] : [],
    }));
  }

  if (!Array.isArray(value) || value.length !== 7) return null;

  const schedule: WeeklySchedule = [];
  for (const day of value) {
    if (!day || typeof day.isOpen !== 'boolean' || !Array.isArray(day.intervals)) return null;

    const intervals: WorkingHourInterval[] = [];
    for (const interval of day.intervals) {
      if (
        !interval ||
        typeof interval.opensAt !== 'string' ||
        !TIME_PATTERN.test(interval.opensAt) ||
        typeof interval.closesAt !== 'string' ||
        !TIME_PATTERN.test(interval.closesAt) ||
        interval.closesAt <= interval.opensAt
      ) {
        return null;
      }
      intervals.push({ opensAt: interval.opensAt, closesAt: interval.closesAt });
    }

    intervals.sort((a, b) => a.opensAt.localeCompare(b.opensAt));
    for (let i = 1; i < intervals.length; i += 1) {
      if (intervals[i].opensAt < intervals[i - 1].closesAt) return null;
    }
    schedule.push({
      isOpen: day.isOpen,
      intervals: day.isOpen && intervals.length === 0 ? [{ opensAt: '16:00', closesAt: '20:00' }] : intervals,
    });
  }

  return schedule;
}

export function formatWeeklySchedule(
  schedule: WeeklySchedule,
  locale: string,
  closedLabel: string,
  appointmentNote: string
): string {
  const lines = schedule.flatMap((day, index) => {
    if (!day.isOpen || day.intervals.length === 0) return [];

    const weekday = new Intl.DateTimeFormat(locale.replace('_', '-'), {
      weekday: 'long',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(2023, 0, index + 1)));
    const hours = day.intervals
      .map(({ opensAt, closesAt }) => `${opensAt}–${closesAt}`)
      .join(', ');

    return [`${weekday}: ${hours}`];
  });

  if (lines.length === 0) return closedLabel;
  if (appointmentNote) lines.push(appointmentNote);
  return lines.join('\n');
}
