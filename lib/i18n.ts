export type Locale = "en";

export const STRINGS = {
  en: {
    appName: "Exam Week, Without the Crash",
    tagline: "A calm exam companion for hostel students",
    nav: {
      today: "Today",
      tasks: "Tasks",
      exams: "Exams",
      routine: "Routine",
      catchUp: "Catch-up",
      review: "Review",
    },
    overwhelmedBtn: "I'm overwhelmed",
    suggestBtn: "Suggest my priorities",
    rebalanceBtn: "Rebalance my week",
    privacyNote: "INT335 Design Thinking · Project P13 · Your data stays on this device.",
  },
} as const;

export function t(locale: Locale = "en") {
  return STRINGS[locale] ?? STRINGS.en;
}
