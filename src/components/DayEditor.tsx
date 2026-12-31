import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { emptyDayDuty, getColorById, isDayEmpty } from '../data/defaults';
import { addDays, formatLongDate } from '../utils/dates';
import type {
  DayDuty,
  DutyPreset,
  HolidayItem,
  SlotKey,
  ThemeMode,
} from '../types';

interface DayEditorProps {
  iso: string;
  initialDuty?: DayDuty;
  presets: DutyPreset[];
  holidays: HolidayItem[];
  theme: ThemeMode;
  focusTarget?: SlotKey | 'remarks';
  onClose: () => void;
  onSave: (iso: string, duty: DayDuty) => void;
  onCopyToNextDay: (fromIso: string, duty: DayDuty) => void;
  onNavigateDay: (nextIso: string) => void;
}

const SLOTS: { key: SlotKey; label: string; subtitle: string }[] = [
  { key: 'am', label: 'AM', subtitle: 'Morning slot' },
  { key: 'pm', label: 'PM', subtitle: 'Afternoon slot' },
  { key: 'n', label: 'N', subtitle: 'Night slot' },
];

function cloneDuty(d?: DayDuty): DayDuty {
  const base = d ?? emptyDayDuty();
  return {
    am: { code: base.am.code, text: base.am.text },
    pm: { code: base.pm.code, text: base.pm.text },
    n: { code: base.n.code, text: base.n.text },
    remarks: base.remarks,
  };
}

export function DayEditor({
  iso,
  initialDuty,
  presets,
  holidays,
  theme,
  focusTarget,
  onClose,
  onSave,
  onCopyToNextDay,
  onNavigateDay,
}: DayEditorProps) {
  const [draft, setDraft] = useState<DayDuty>(() => cloneDuty(initialDuty));

  useEffect(() => {
    setDraft(cloneDuty(initialDuty));
  }, [iso, initialDuty]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!focusTarget) return;
    const el = document.getElementById(`editor-input-${focusTarget}`);
    el?.focus();
  }, [focusTarget, iso]);

  const updateSlot = (slot: SlotKey, patch: Partial<DayDuty[SlotKey]>) => {
    setDraft((prev) => {
      const next: DayDuty = {
        ...prev,
        [slot]: { ...prev[slot], ...patch },
      };
      onSave(iso, next);
      return next;
    });
  };

  const updateRemarks = (remarks: string) => {
    setDraft((prev) => {
      const next = { ...prev, remarks };
      onSave(iso, next);
      return next;
    });
  };

  const handleClearDay = () => {
    const cleared = emptyDayDuty();
    setDraft(cleared);
    onSave(iso, cleared);
  };

  const canGoPrev = iso > '2027-01-01';

  return (
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Edit duties for ${formatLongDate(iso)}`}
    >
      <div className="drawer">
        <div className="panel-header">
          <div>
            <h3>{formatLongDate(iso)}</h3>
            <div className="row-inline" style={{ marginTop: 4, gap: 6 }}>
              {holidays.length > 0 ? (
                holidays.map((h) => (
                  <span
                    key={h.id}
                    className={`holiday-tag ${h.isOfficial ? '' : 'custom'}`}
                  >
                    {h.name}
                  </span>
                ))
              ) : (
                <p style={{ margin: 0 }}>Enter AM, PM, N duties and daily remarks</p>
              )}
            </div>
          </div>

          <div className="row-inline" style={{ gap: 4 }}>
            <button
              type="button"
              className="btn btn-icon btn-ghost"
              disabled={!canGoPrev}
              onClick={() => onNavigateDay(addDays(iso, -1))}
              title="Previous day"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="btn btn-icon btn-ghost"
              onClick={() => onNavigateDay(addDays(iso, 1))}
              title="Next day"
            >
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              className="btn btn-icon btn-ghost"
              onClick={onClose}
              title="Close (Esc)"
              id="btn-close-day-editor"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="panel-body">
          {SLOTS.map(({ key, label, subtitle }) => {
            const slotVal = draft[key];
            return (
              <div key={key} className="slot-editor-card">
                <div className="slot-editor-head">
                  <div className="slot-editor-title">
                    <span className={`week-slot-label ${key}`}>{label}</span>
                    <span>{subtitle}</span>
                  </div>
                  {(slotVal.code || slotVal.text) && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => updateSlot(key, { code: '', text: '' })}
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="chip-grid" aria-label={`${label} quick presets`}>
                  {presets.map((preset) => {
                    const c = getColorById(preset.colorId);
                    const isSelected =
                      slotVal.code.toUpperCase() === preset.code.toUpperCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className={`preset-pick-chip ${isSelected ? 'selected' : ''}`}
                        style={{
                          background: theme === 'dark' ? c.darkBg : c.bg,
                          color: theme === 'dark' ? c.darkFg : c.fg,
                          borderColor: theme === 'dark' ? c.darkBorder : c.border,
                        }}
                        onClick={() =>
                          updateSlot(key, {
                            code: isSelected ? '' : preset.code,
                          })
                        }
                      >
                        <span style={{ fontFamily: 'var(--font-mono)' }}>{preset.code}</span>
                        <span style={{ fontWeight: 500, opacity: 0.85 }}>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="row-inline" style={{ flexWrap: 'nowrap' }}>
                  <input
                    id={`editor-code-${key}`}
                    className="input"
                    style={{ width: 88, flexShrink: 0, fontFamily: 'var(--font-mono)' }}
                    placeholder="Code"
                    maxLength={12}
                    value={slotVal.code}
                    onChange={(e) => updateSlot(key, { code: e.target.value })}
                  />
                  <input
                    id={`editor-input-${key}`}
                    className="input"
                    placeholder="Duty details (e.g. Ward 4A, Clinic, Swap...)"
                    maxLength={80}
                    value={slotVal.text}
                    onChange={(e) => updateSlot(key, { text: e.target.value })}
                  />
                </div>
              </div>
            );
          })}

          <div className="field">
            <label htmlFor="editor-input-remarks" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <StickyNote size={13} />
              Remarks & Additional Duties
            </label>
            <textarea
              id="editor-input-remarks"
              className="textarea"
              maxLength={500}
              placeholder="Meetings, handovers, extra tasks, shift swaps, reminders..."
              value={draft.remarks}
              onChange={(e) => updateRemarks(e.target.value)}
            />
          </div>

          <div className="row-inline" style={{ justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)' }}>
            <span>Changes save automatically</span>
            <span>Press <span className="kbd">Esc</span> to close</span>
          </div>
        </div>

        <div className="panel-footer">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={isDayEmpty(draft)}
            onClick={handleClearDay}
          >
            <Trash2 size={13} />
            Clear day
          </button>

          <div className="row-inline">
            <button
              type="button"
              className="btn btn-sm"
              disabled={isDayEmpty(draft)}
              onClick={() => onCopyToNextDay(iso, draft)}
              title="Copy this day's AM/PM/N & remarks to the next day"
            >
              <Copy size={13} />
              Copy to next day
            </button>
            <button
              id="btn-done-day-editor"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onClose}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
