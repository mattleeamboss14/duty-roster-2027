export type SlotKey = 'am' | 'pm' | 'n';

export interface SlotEntry {
  code: string;
  text: string;
}

export interface DayDuty {
  am: SlotEntry;
  pm: SlotEntry;
  n: SlotEntry;
  remarks: string;
  updatedAt?: string;
}

export type DutyMap = Record<string, DayDuty>;

export interface PresetColor {
  id: string;
  name: string;
  bg: string;
  fg: string;
  border: string;
  darkBg: string;
  darkFg: string;
  darkBorder: string;
}

export interface DutyPreset {
  id: string;
  code: string;
  label: string;
  colorId: string;
  isFree?: boolean;
}

export interface HolidayItem {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  note?: string;
  isOfficial: boolean;
}

export interface GroupMemberProfile {
  userId: string;
  displayName: string;
  color: string;
  shareSchedule: boolean;
  isDemo?: boolean;
  duties?: DutyMap;
}

export interface DutyGroup {
  id: string;
  name: string;
  description: string;
  inviteCode: string;
  ownerId: string;
  createdAt: string;
  shareMySchedule: boolean;
  members: GroupMemberProfile[];
  isDemo?: boolean;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export type CalendarViewMode = 'month' | 'week';
export type AppSection = 'personal' | 'groups';
export type ThemeMode = 'light' | 'dark';

export interface ExportBundle {
  version: number;
  exportedAt: string;
  displayName: string;
  presets: DutyPreset[];
  customHolidays: HolidayItem[];
  hiddenOfficialHolidays: string[];
  duties: DutyMap;
}
