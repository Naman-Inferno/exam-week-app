import { routineCount, routineOn } from "./data";
import { addDays } from "./date";
import { AppData } from "./types";

export type TimeBucket = "morning" | "afternoon" | "evening" | "night";

export interface WeeklySummary {
  days: string[];
  totalStudyMinutes: number;
  minutesBySubject: { subject: string; minutes: number }[];
  tasksCompleted: number;
  tasksCarriedForward: number;
  routineConsistencyPercent: number;
  consistencyDays: number; // steady days in last 14 days (never resets on a missed day)
  bestTimeOfDay: TimeBucket | null;
  softInsight: string;
}

function bucketForHour(hour: number): TimeBucket {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

export function weeklySummary(d: AppData, today: string): WeeklySummary {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const daySet = new Set(days);

  const subjectMap = new Map<string, number>();
  const bucketMinutes: Record<TimeBucket, number> = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  let totalStudyMinutes = 0;

  for (const s of d.focusSessions) {
    const dateKey = s.startedAt.slice(0, 10);
    if (!daySet.has(dateKey)) continue;
    totalStudyMinutes += s.durationMinutes;
    const subj = s.subject || "General";
    subjectMap.set(subj, (subjectMap.get(subj) ?? 0) + s.durationMinutes);
    const dt = new Date(s.startedAt);
    if (!Number.isNaN(dt.getTime())) {
      bucketMinutes[bucketForHour(dt.getHours())] += s.durationMinutes;
    }
  }

  const minutesBySubject = [...subjectMap.entries()]
    .map(([subject, minutes]) => ({ subject, minutes }))
    .sort((a, b) => b.minutes - a.minutes || a.subject.localeCompare(b.subject));

  const tasksInWeek = d.tasks.filter((t) => daySet.has(t.date) || daySet.has(t.originalDate));
  const tasksCompleted = tasksInWeek.filter((t) => t.completed && daySet.has(t.date)).length;
  const tasksCarriedForward = tasksInWeek.filter((t) => t.moves.length > 0).length;

  const routineDoneTotal = days.reduce((sum, day) => sum + routineCount(routineOn(d, day)), 0);
  const routineConsistencyPercent = Math.round((routineDoneTotal / (days.length * 4)) * 100);

  // Consistency over last 14 days: missed days never reset progress to zero
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  let consistencyDays = 0;
  for (const day of last14) {
    const hasTask = d.tasks.some((t) => t.date === day && t.completed);
    const hasRoutine = routineCount(routineOn(d, day)) > 0;
    const hasFocus = d.focusSessions.some((s) => s.startedAt.slice(0, 10) === day);
    if (hasTask || hasRoutine || hasFocus) consistencyDays++;
  }

  let bestTimeOfDay: TimeBucket | null = null;
  let bestMins = 0;
  for (const [b, mins] of Object.entries(bucketMinutes) as [TimeBucket, number][]) {
    if (mins > bestMins) {
      bestMins = mins;
      bestTimeOfDay = b;
    }
  }

  let softInsight = "Small, steady steps beat marathon cramming. Pick one priority tomorrow and protect your sleep.";
  if (bestTimeOfDay) {
    softInsight = `You focus best in the ${bestTimeOfDay}. Try scheduling your hardest topic there.`;
  } else if (routineConsistencyPercent >= 60) {
    softInsight = "Your daily routine anchors are holding steady — that keeps your energy reliable.";
  } else if (tasksCarriedForward > tasksCompleted && tasksCarriedForward > 0) {
    softInsight = "A few tasks needed extra room this week. Try setting your daily limit to 2 for a lighter pace.";
  }

  return {
    days,
    totalStudyMinutes,
    minutesBySubject,
    tasksCompleted,
    tasksCarriedForward,
    routineConsistencyPercent,
    consistencyDays,
    bestTimeOfDay,
    softInsight,
  };
}
