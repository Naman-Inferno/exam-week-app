import { routineOn } from "./data";
import { studyMinutesOn } from "./focus";
import { AppData } from "./types";

export interface GentleNudge {
  id: string;
  title: string;
  message: string;
  tone: "butter" | "mist" | "peach";
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function isWithinQuietHours(nowHHMM: string, start?: string, end?: string): boolean {
  if (!start || !end) return false;
  const now = toMinutes(nowHHMM);
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (s <= e) return now >= s && now < e;
  return now >= s || now < e; // crosses midnight (e.g. 23:00 -> 07:00)
}

export function evaluateNudges(
  d: AppData,
  today: string,
  nowHHMM: string,
  activeFocusMinutes = 0,
): GentleNudge[] {
  if (!d.settings.nudgesEnabled) return [];
  const nudges: GentleNudge[] = [];
  const routine = routineOn(d, today);

  if (isWithinQuietHours(nowHHMM, d.settings.quietHoursStart, d.settings.quietHoursEnd)) {
    nudges.push({
      id: "quiet-hours",
      title: "Late-night wind-down",
      message: `It's past ${d.settings.quietHoursStart}. Sleep helps memory stick better than one more hour of cramming.`,
      tone: "mist",
    });
  }

  const totalToday = studyMinutesOn(d, today) + activeFocusMinutes;
  if (totalToday >= 90 && !routine.breaks) {
    nudges.push({
      id: "break-90",
      title: "Time for a short breather",
      message: "You've logged 90+ minutes of focus today. Stand up, stretch, and rest your eyes for 5 minutes.",
      tone: "butter",
    });
  }

  const lunch = d.settings.mealTimes?.lunch;
  const dinner = d.settings.mealTimes?.dinner;
  const nowM = toMinutes(nowHHMM);
  if (!routine.meals) {
    if (dinner && nowM >= toMinutes(dinner) + 60 && !routine.mealsDetail?.dinner) {
      nudges.push({
        id: "missed-dinner",
        title: "Hostel mess check",
        message: "Dinner time has passed — grab a warm meal or a quick bite so your energy doesn't crash.",
        tone: "peach",
      });
    } else if (lunch && nowM >= toMinutes(lunch) + 60 && nowM < toMinutes(dinner ?? "20:00") && !routine.mealsDetail?.lunch) {
      nudges.push({
        id: "missed-lunch",
        title: "Fuel up",
        message: "Lunch time passed a little while ago. A proper meal beats running on empty.",
        tone: "peach",
      });
    }
  }

  return nudges.slice(0, 2);
}
