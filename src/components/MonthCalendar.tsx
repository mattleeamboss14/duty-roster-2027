import { StickyNote } from 'lucide-react';
import { getColorById } from '../data/defaults';
import {
  WEEKDAYS_MON_SUN,
  buildMonthGrid,
  getTodayISO,
} from '../utils/dates';
import type {
  DutyMap,
  DutyPreset,
  HolidayItem,
  SlotKey,
  ThemeMode,
} from '../types';

interface MonthCalendarProps {
  year: number;
  monthIndex: number;
  duties: DutyMap;
  presets: DutyPreset[];
  holidaysByDate: Map<string, HolidayItem[]>;
  selectedDate: string | null;
  activeBrush: string | null;
  theme: ThemeMode;
  onSelectDay: (iso: string) => void;
  onPaintSlot: (iso: string, slot: SlotKey) => void;
}

const SLOTS: { key: SlotKey; label: string }[] = [
  { key: 'am', label: 'AM' },
  { key: 'pm', label: 'PM' },
  { key: 'n', label: 'N' },
];

export function MonthCalendar({
  year,
  monthIndex,
  duties,
  presets,
  holidaysByDate,
  selectedDate,
  activeBrush,
  theme,
  onSelectDay,
  onPaintSlot,
}: MonthCalendarProps) {
  const cells = buildMonthGrid(year, monthIndex);
  const todayIso = getTodayISO();
  const presetMap = new Map(presets.map((p) => [p.code.toUpperCase(), p]));

  return (
    <div className={`calendar-card ${activeBrush ? 'paint-mode' : ''}`}>
      <div className="weekday-header" role="row">
        {WEEKDAYS_MON_SUN.map((wd, idx) => (
          <div
            key={wd}
            role="columnheader"
            className={`weekday-cell ${idx === 6 ? 'sun' : ''}`}
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="month-grid" role="grid" aria-label={`${year}-${monthIndex + 1} duty calendar`}>
        {cells.map((cell) => {
          const duty = duties[cell.iso];
          const holidays = holidaysByDate.get(cell.iso) ?? [];
          const hasOfficialHoliday = holidays.some((h) => h.isOfficial);
          const firstHoliday = holidays[0];
          const isToday = cell.iso === todayIso;
          const isSelected = cell.iso === selectedDate;
          const hasRemark = Boolean(duty?.remarks?.trim());

          return (
            <div
              key={cell.iso}
              id={`day-cell-${cell.iso}`}
              role="gridcell"
              className={[
                'day-cell',
                !cell.inCurrentMonth && 'outside',
                cell.isWeekend && 'weekend',
                cell.isSunday && 'sunday',
                hasOfficialHoliday && 'holiday',
                isToday && 'today',
                isSelected && 'selected',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onSelectDay(cell.iso)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDay(cell.iso);
                }
              }}
            >
              <div className="day-top">
                <span className="day-number tabular">{cell.day}</span>
                {firstHoliday && (
                  <span
                    className={`holiday-tag ${firstHoliday.isOfficial ? '' : 'custom'}`}
                    title={holidays.map((h) => h.name).join(' · ')}
                  >
                    {firstHoliday.name}
                  </span>
                )}
              </div>

              <div className="slot-list">
                {SLOTS.map(({ key, label }) => {
                  const entry = duty?.[key];
                  const code = entry?.code?.trim() ?? '';
                  const text = entry?.text?.trim() ?? '';
                  const preset = code ? presetMap.get(code.toUpperCase()) : undefined;
                  const c = preset ? getColorById(preset.colorId) : null;
                  const hasValue = Boolean(code || text);

                  return (
                    <button
                      key={key}
                      type="button"
                      className="slot-row"
                      style={
                        hasValue && c
                          ? {
                              background: theme === 'dark' ? c.darkBg : c.bg,
                              borderColor: theme === 'dark' ? c.darkBorder : c.border,
                            }
                          : undefined
                      }
                      onClick={(e) => {
                        if (activeBrush) {
                          e.stopPropagation();
                          onPaintSlot(cell.iso, key);
                        }
                      }}
                      title={
                        hasValue
                          ? `${label}: ${[code, text].filter(Boolean).join(' · ')}`
                          : activeBrush
                            ? `Stamp ${activeBrush === '__CLEAR__' ? 'clear' : activeBrush} on ${label}`
                            : `${label}: Empty`
                      }
                    >
                      <span className={`slot-key ${key}`}>{label}</span>
                      {code && (
                        <span
                          className="slot-code-badge"
                          style={
                            c
                              ? { color: theme === 'dark' ? c.darkFg : c.fg }
                              : {
                                  background: 'var(--surface-hover)',
                                  color: 'var(--text)',
                                }
                          }
                        >
                          {code}
                        </span>
                      )}
                      {text ? (
                        <span className="slot-text">{text}</span>
                      ) : !code ? (
                        <span className="slot-empty">—</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {hasRemark && (
                <div className="remark-line" title={duty?.remarks}>
                  <StickyNote size={10} style={{ flexShrink: 0, color: 'var(--accent)' }} />
                  <span>{duty?.remarks}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
