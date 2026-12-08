# Design Rationale — INT335 Design Thinking (Project P13)

## 1. User Personas
1. **Aarav (2nd-year B.Tech, hostel resident):** Sleeps at 2 a.m., skips mess lunch when anxious, has 4 exams in 8 days, and abandons planners the moment he misses one day and sees red "OVERDUE" badges.
2. **Meera (3rd-year B.Sc., night-owl studier):** Studies in a shared room with frequent Wi-Fi drops. Needs a low-glare dark mode, quick offline access, and help deciding *which* topic to tackle next without decision fatigue.

## 2. Empathy Insights & Pain Points
- **All-or-nothing guilt:** Traditional to-do apps punish missed days with red alarms and broken streaks, triggering avoidance spirals.
- **Decision paralysis at 1 a.m.:** Staring at a 20-item syllabus list wastes energy; students need 2–3 clear priorities.
- **Wellbeing is treated as separate:** Skipping water, meals, and sleep causes mid-week crashes, yet planners ignore body basics.

## 3. "How Might We..." Statements
- *How might we* help a hostel student pick 3 realistic priorities in under 60 seconds?
- *How might we* make rescheduling unfinished work feel like a normal adjustment rather than failure?
- *How might we* weave hydration, mess meals, and sleep into the same calm space as exam revision?
- *How might we* de-escalate panic when a student feels overwhelmed?

## 4. Feature-to-Need Mapping
| Student Need | Feature | Design Principle |
|---|---|---|
| Decide what to study without overwhelm | **Suggest my priorities** + Exam Timeline | Suggestions, not commands; few choices |
| Recover from a missed day without shame | **Catch-up** + **Rebalance my week** | Calm over pressure; preserves `originalDate` |
| Panic / brain-freeze at 1 a.m. | **"I'm overwhelmed" mode** (60s breathing + 1 task) | Few choices, clear next step |
| Remember water, mess meals, sleep | **Routine anchors** + **Hostel nudges** | Wellbeing is part of the plan |
| Shared dark room / spotty Wi-Fi | **Night Study theme**, **Low-power mode**, **PWA offline** | Accessible at 1 a.m. on any phone |
| See progress without streak anxiety | **Weekly review** + **Consistency (14d)** | Progress, not perfection |

## 5. What We Would Test in User Research
1. **60-second first-run test:** Can a new student add an exam, accept a suggested priority, and start a focus block within 60 seconds?
2. **Overwhelmed mode usability:** Does the 60-second breathing + 1-task collapse measurably reduce self-reported stress on a 1–5 check-in?
3. **Nudge tolerance:** Are quiet-hour and missed-meal nudges perceived as supportive rather than nagging?
