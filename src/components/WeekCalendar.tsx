import { StickyNote } from 'lucide-react';
import { getColorById } from '../data/defaults';
import {
  SHORT_MONTH_NAMES,
  WEEKDAYS_MON_SUN,
  getTodayISO,
  getWeekDates,
  parseISODate,
} from '../utils/dates';
import type {
  DutyMap,
  DutyPreset,
  HolidayItem,
  SlotKey,
  ThemeMode,
} from '../types';

interface WeekCalendarProps {
  mondayIso: string;
  duties: DutyMap;
  presets: DutyPreset[];
  holidaysByDate: Map<string, HolidayItem[]>;
  activeBrush: string | null;
  theme: ThemeMode;
  onSelectDay: (iso: string, focusSlot?: SlotKey | 'remarks') => void;
  onPaintSlot: (iso: string, slot: SlotKey) => void;
}

const SLOTS: { key: SlotKey; label: string; desc: string }[] = [
  { key: 'am', label: 'AM', desc: 'Morning' },
  { key: 'pm', label: 'PM', desc: 'Afternoon' },
  { key: 'n', label: 'N', desc: 'Night' },
];

export function WeekCalendar({
  mondayIso,
  duties,
  presets,
  holidaysByDate,
  activeBrush,
  theme,
  onSelectDay,
  onPaintSlot,
}: WeekCalendarProps) {
  const dates = getWeekDates(mondayIso);
  const todayIso = getTodayISO();
  const presetMap = new Map(presets.map((p) => [p.code.toUpperCase(), p]));

  return (
    <div className="week-grid" role="grid" aria-label="Weekly Monday to Sunday duty schedule">
      {dates.map((iso, idx) => {
        const d = parseISODate(iso);
        const duty = duties[iso];
        const holidays = holidaysByDate.get(iso) ?? [];
        const hasOfficial = holidays.some((h) => h.isOfficial);
        const isToday = iso === todayIso;
        const isSunday = idx === 6;
        const isWeekend = idx >= 5;

        return (
          <div
            key={iso}
            id={`week-col-${iso}`}
            className={[
              'week-col',
              isWeekend && 'weekend',
              isSunday && 'sunday',
              hasOfficial && 'holiday',
              isToday && 'today',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div className="week-col-header">
              <div className="week-day-top">
                <span className="week-weekday">{WEEKDAYS_MON_SUN[idx]}</span>
                <span className="badge-subtle tabular">{SHORT_MONTH_NAMES[d.getMonth()]}</span>
              </div>
              <div className="week-date-num tabular">{d.getDate()}</div>
              {holidays.length > 0 && (
                <div className="row-inline" style={{ gap: 4 }}>
                  {holidays.map((h) => (
                    <span
                      key={h.id}
                      className={`holiday-tag ${h.isOfficial ? '' : 'custom'}`}
                    >
                      {h.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="week-body">
              {SLOTS.map(({ key, label }) => {
                const entry = duty?.[key];
                const code = entry?.code?.trim() ?? '';
                const text = entry?.text?.trim() ?? '';
                const preset = code ? presetMap.get(code.toUpperCase()) : undefined;
                const c = preset ? getColorById(preset.colorId) : null;

                return (
                  <button
                    key={key}
                    type="button"
                    className="week-slot-card"
                    style={
                      (code || text) && c
                        ? {
                            background: theme === 'dark' ? c.darkBg : c.bg,
                            borderColor: theme === 'dark' ? c.darkBorder : c.border,
                          }
                        : undefined
                    }
                    onClick={() => {
                      if (activeBrush) {
                        onPaintSlot(iso, key);
                      } else {
                        onSelectDay(iso, key);
                      }
                    }}
                  >
                    <div className="week-slot-top">
                      <span className={`week-slot-label ${key}`}>{label}</span>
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
                    </div>
                    {text ? (
                      <span className="week-slot-value">{text}</span>
                    ) : code ? (
                      <span className="week-slot-value muted">
                        {preset?.label ?? code}
                      </span>
                    ) : (
                      <span className="week-slot-value muted">Tap to add duty</span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                className="week-remarks-box"
                onClick={() => onSelectDay(iso, 'remarks')}
              >
                <span className="label">
                  <StickyNote size={11} />
                  Remarks
                </span>
                {duty?.remarks?.trim() ? (
                  <p>{duty.remarks}</p>
                ) : (
                  <p style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
                    Additional duties / notes...
                  </p>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
