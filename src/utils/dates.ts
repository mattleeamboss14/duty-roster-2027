import type { DutyMap } from '../types';

export const MIN_YEAR = 2027;
export const WEEKDAYS_MON_SUN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, delta: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + delta);
  return toISODate(d);
}

/** Monday = 0, Tuesday = 1, ..., Sunday = 6 */
export function getMondayBasedDay(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/** Returns Monday ISO date for the week containing `iso`. */
export function getWeekStartMonday(iso: string): string {
  const d = parseISODate(iso);
  const diff = getMondayBasedDay(d);
  d.setDate(d.getDate() - diff);
  return toISODate(d);
}

/** Returns the 7 ISO dates (Mon–Sun) starting on Monday `mondayIso`. */
export function getWeekDates(mondayIso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(mondayIso, i));
}

export interface MonthCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
  isSunday: boolean;
  dayOfWeekMon: number;
}

/** Builds a Monday–Sunday calendar grid (35 or 42 cells) for year/monthIndex (0–11). */
export function buildMonthGrid(year: number, monthIndex: number): MonthCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = getMondayBasedDay(firstOfMonth);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: MonthCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(year, monthIndex, 1 - startOffset + i);
    const monIdx = getMondayBasedDay(d);
    cells.push({
      iso: toISODate(d),
      day: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex && d.getFullYear() === year,
      isWeekend: monIdx >= 5,
      isSunday: monIdx === 6,
      dayOfWeekMon: monIdx,
    });
  }
  return cells;
}

export function formatLongDate(iso: string): string {
  const d = parseISODate(iso);
  const weekday = WEEKDAYS_MON_SUN[getMondayBasedDay(d)];
  return `${weekday}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatWeekRange(mondayIso: string): string {
  const start = parseISODate(mondayIso);
  const end = parseISODate(addDays(mondayIso, 6));
  if (start.getFullYear() !== end.getFullYear()) {
    return `${start.getDate()} ${SHORT_MONTH_NAMES[start.getMonth()]} ${start.getFullYear()} – ${end.getDate()} ${SHORT_MONTH_NAMES[end.getMonth()]} ${end.getFullYear()}`;
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${start.getDate()} ${SHORT_MONTH_NAMES[start.getMonth()]} – ${end.getDate()} ${SHORT_MONTH_NAMES[end.getMonth()]} ${start.getFullYear()}`;
  }
  return `${start.getDate()}–${end.getDate()} ${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`;
}

export function getInitialAnchorDate(): string {
  const today = new Date();
  if (today.getFullYear() >= MIN_YEAR) {
    return toISODate(today);
  }
  return '2027-01-01';
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function getISOWeekNumber(iso: string): number {
  const d = parseISODate(iso);
  const target = new Date(d.valueOf());
  const dayNr = (d.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const firstDayNr = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDayNr + 3);
  const diff = (target.getTime() - firstThursday.getTime()) / 86400000;
  return 1 + Math.round(diff / 7);
}

export function generateLocalInviteCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  const buf = new Uint8Array(10);
  crypto.getRandomValues(buf);
  for (let i = 0; i < buf.length; i++) {
    out += chars[buf[i] % chars.length];
  }
  return out;
}

export function buildGroupShareUrl(inviteCode: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/group/${encodeURIComponent(inviteCode)}`;
}

export function exportDutiesToCsv(duties: DutyMap, year: number, monthIndex?: number): string {
  const escape = (val: string) => {
    const safe = val.replace(/"/g, '""');
    return /[",\n]/.test(safe) ? `"${safe}"` : safe;
  };
  const header = ['Date', 'Weekday', 'AM Code', 'AM Detail', 'PM Code', 'PM Detail', 'N Code', 'N Detail', 'Remarks'];
  const rows: string[] = [header.join(',')];

  const startMonth = monthIndex ?? 0;
  const endMonth = monthIndex ?? 11;

  for (let m = startMonth; m <= endMonth; m++) {
    const days = new Date(year, m + 1, 0).getDate();
    for (let day = 1; day <= days; day++) {
      const iso = `${year}-${pad2(m + 1)}-${pad2(day)}`;
      const wd = WEEKDAYS_MON_SUN[getMondayBasedDay(parseISODate(iso))];
      const entry = duties[iso];
      rows.push(
        [
          iso,
          wd,
          entry?.am.code ?? '',
          entry?.am.text ?? '',
          entry?.pm.code ?? '',
          entry?.pm.text ?? '',
          entry?.n.code ?? '',
          entry?.n.text ?? '',
          entry?.remarks ?? '',
        ]
          .map(escape)
          .join(',')
      );
    }
  }
  return rows.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
