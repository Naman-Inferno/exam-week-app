import { ResolvedTheme, ThemeMode } from "./types";

export const THEME_PREF_KEY = "examweek.theme";

export interface ResolveThemeInput {
  theme: ThemeMode | undefined;
  prefersDark: boolean;
  autoNightEnabled?: boolean;
  autoNightHour?: number;
  currentHour?: number;
}

/** Returns true when `currentHour` falls in the auto-night window [startHour .. 06:00). */
export function isAutoNightHour(currentHour: number, startHour = 22): boolean {
  const h = ((Math.floor(currentHour) % 24) + 24) % 24;
  const start = ((Math.floor(startHour) % 24) + 24) % 24;
  if (start === 6) return false;
  if (start > 6) {
    return h >= start || h < 6;
  }
  return h >= start && h < 6;
}

/** Pure theme resolver: resolves manual, system, and auto-night settings to a concrete data-theme. */
export function resolveTheme(input: ResolveThemeInput): ResolvedTheme {
  const mode = input.theme ?? "system";
  if (mode === "high-contrast") return "high-contrast";
  if (mode === "night") return "night";

  if (input.autoNightEnabled && typeof input.currentHour === "number") {
    if (isAutoNightHour(input.currentHour, input.autoNightHour ?? 22)) {
      return "night";
    }
  }

  if (mode === "light") return "light";
  return input.prefersDark ? "night" : "light";
}

/**
 * Tiny pre-hydration script executed in <head> before first paint to prevent
 * any flash of the wrong theme. Mirrors `resolveTheme` logic.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var m='system',an=false,ah=22;var c=localStorage.getItem('${THEME_PREF_KEY}');if(c){var p=JSON.parse(c);m=p.theme||'system';an=!!p.autoNightEnabled;if(typeof p.autoNightHour==='number')ah=p.autoNightHour;}else{var raw=localStorage.getItem('examweek.v3')||localStorage.getItem('examweek.v2');if(raw){var d=JSON.parse(raw);if(d&&d.settings){m=d.settings.theme||'system';an=!!d.settings.autoNightEnabled;if(typeof d.settings.autoNightHour==='number')ah=d.settings.autoNightHour;}}}var r=m;if(m!=='high-contrast'&&m!=='night'){var h=new Date().getHours();var nightByAuto=an&&(ah>6?(h>=ah||h<6):(ah<6&&h>=ah&&h<6));if(nightByAuto){r='night';}else if(m==='light'){r='light';}else{r=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'night':'light';}}document.documentElement.dataset.theme=r;}catch(e){}})();`;
