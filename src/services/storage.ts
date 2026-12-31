import {
  DEFAULT_PRESETS,
  INITIAL_DEMO_DUTIES,
  INITIAL_DEMO_GROUPS,
} from '../data/defaults';
import type {
  DutyGroup,
  DutyMap,
  DutyPreset,
  ExportBundle,
  HolidayItem,
  SupabaseConfig,
  ThemeMode,
} from '../types';

const KEYS = {
  duties: 'duty_roster_2027_duties_v1',
  presets: 'duty_roster_2027_presets_v1',
  customHolidays: 'duty_roster_2027_custom_holidays_v1',
  hiddenOfficialHolidays: 'duty_roster_2027_hidden_holidays_v1',
  localGroups: 'duty_roster_2027_local_groups_v1',
  displayName: 'duty_roster_2027_display_name_v1',
  theme: 'duty_roster_2027_theme_v1',
  supabaseConfig: 'duty_roster_2027_supabase_cfg_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function loadDuties(): DutyMap {
  return readJson<DutyMap>(KEYS.duties, INITIAL_DEMO_DUTIES);
}

export function saveDuties(duties: DutyMap): void {
  writeJson(KEYS.duties, duties);
}

export function loadPresets(): DutyPreset[] {
  const loaded = readJson<DutyPreset[]>(KEYS.presets, DEFAULT_PRESETS);
  return Array.isArray(loaded) && loaded.length > 0 ? loaded : DEFAULT_PRESETS;
}

export function savePresets(presets: DutyPreset[]): void {
  writeJson(KEYS.presets, presets);
}

export function loadCustomHolidays(): HolidayItem[] {
  const loaded = readJson<HolidayItem[]>(KEYS.customHolidays, []);
  return Array.isArray(loaded) ? loaded : [];
}

export function saveCustomHolidays(holidays: HolidayItem[]): void {
  writeJson(KEYS.customHolidays, holidays);
}

export function loadHiddenOfficialHolidays(): string[] {
  const loaded = readJson<string[]>(KEYS.hiddenOfficialHolidays, []);
  return Array.isArray(loaded) ? loaded : [];
}

export function saveHiddenOfficialHolidays(ids: string[]): void {
  writeJson(KEYS.hiddenOfficialHolidays, ids);
}

export function loadLocalGroups(): DutyGroup[] {
  return readJson<DutyGroup[]>(KEYS.localGroups, INITIAL_DEMO_GROUPS);
}

export function saveLocalGroups(groups: DutyGroup[]): void {
  writeJson(KEYS.localGroups, groups);
}

export function loadDisplayName(): string {
  return readJson<string>(KEYS.displayName, 'Me');
}

export function saveDisplayName(name: string): void {
  writeJson(KEYS.displayName, name);
}

export function loadTheme(): ThemeMode {
  const stored = readJson<ThemeMode | null>(KEYS.theme, null);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function saveTheme(theme: ThemeMode): void {
  writeJson(KEYS.theme, theme);
}

export function loadLocalSupabaseConfig(): SupabaseConfig | null {
  const cfg = readJson<SupabaseConfig | null>(KEYS.supabaseConfig, null);
  if (cfg && cfg.url?.trim() && cfg.anonKey?.trim()) {
    return { url: cfg.url.trim(), anonKey: cfg.anonKey.trim() };
  }
  return null;
}

function normalizeSupabaseUrl(raw: string): string {
  return raw
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

export function saveLocalSupabaseConfig(cfg: SupabaseConfig | null): void {
  if (!cfg || !cfg.url.trim() || !cfg.anonKey.trim()) {
    window.localStorage.removeItem(KEYS.supabaseConfig);
    return;
  }
  writeJson(KEYS.supabaseConfig, {
    url: normalizeSupabaseUrl(cfg.url),
    anonKey: cfg.anonKey.trim(),
  });
}

export async function resolveSupabaseConfig(): Promise<{
  config: SupabaseConfig | null;
  source: 'env' | 'file' | 'local' | 'none';
}> {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (envUrl && envKey) {
    return {
      config: { url: normalizeSupabaseUrl(envUrl), anonKey: envKey },
      source: 'env',
    };
  }

  try {
    const res = await fetch('./supabase-config.json', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as Partial<SupabaseConfig>;
      if (data.url?.trim() && data.anonKey?.trim()) {
        return {
          config: { url: normalizeSupabaseUrl(data.url), anonKey: data.anonKey.trim() },
          source: 'file',
        };
      }
    }
  } catch {
    // No hosted config file found
  }

  const localCfg = loadLocalSupabaseConfig();
  if (localCfg) {
    return { config: localCfg, source: 'local' };
  }

  return { config: null, source: 'none' };
}

export function buildExportBundle(params: {
  displayName: string;
  presets: DutyPreset[];
  customHolidays: HolidayItem[];
  hiddenOfficialHolidays: string[];
  duties: DutyMap;
}): ExportBundle {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...params,
  };
}
