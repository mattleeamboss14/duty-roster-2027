import { useState } from 'react';
import { Eye, EyeOff, Plus, Trash2, X } from 'lucide-react';
import { HK_HOLIDAYS_2027 } from '../data/hkHolidays2027';
import { formatLongDate } from '../utils/dates';
import type { HolidayItem } from '../types';

interface HolidaysModalProps {
  customHolidays: HolidayItem[];
  hiddenOfficialIds: string[];
  onToggleOfficial: (id: string) => void;
  onAddCustom: (date: string, name: string, note: string) => Promise<void> | void;
  onDeleteCustom: (id: string) => Promise<void> | void;
  onClose: () => void;
}

export function HolidaysModal({
  customHolidays,
  hiddenOfficialIds,
  onToggleOfficial,
  onAddCustom,
  onDeleteCustom,
  onClose,
}: HolidaysModalProps) {
  const [date, setDate] = useState('2027-01-15');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');

  const hiddenSet = new Set(hiddenOfficialIds);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !name.trim()) return;
    await onAddCustom(date, name.trim(), note.trim());
    setName('');
    setNote('');
  };

  return (
    <div
      className="overlay center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Manage 2027 Hong Kong and custom holidays"
    >
      <div className="modal wide">
        <div className="panel-header">
          <div>
            <h3>Holidays & Special Dates</h3>
            <p>2027 Hong Kong general holidays (GovHK) plus your own custom dates.</p>
          </div>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="panel-body">
          <form onSubmit={handleAdd} className="slot-editor-card">
            <strong style={{ fontSize: 13 }}>Add a custom holiday or special day</strong>
            <div className="row-inline">
              <input
                type="date"
                className="input"
                style={{ width: 158 }}
                min="2027-01-01"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <input
                className="input"
                style={{ flex: 1, minWidth: 160 }}
                placeholder="Name (e.g. Anniversary, Conference)"
                maxLength={80}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={14} />
                Add
              </button>
            </div>
            <input
              className="input"
              placeholder="Optional note"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </form>

          {customHolidays.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <strong style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Your Custom Dates ({customHolidays.length})
              </strong>
              {customHolidays
                .slice()
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((h) => (
                  <div key={h.id} className="list-item-card">
                    <div>
                      <div className="row-inline" style={{ gap: 8 }}>
                        <span className="holiday-tag custom">{h.name}</span>
                        <span className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {formatLongDate(h.date)}
                        </span>
                      </div>
                      {h.note && (
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                          {h.note}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-icon btn-ghost"
                      onClick={() => onDeleteCustom(h.id)}
                      title="Delete custom holiday"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <strong style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              2027 Hong Kong General Holidays (17 days)
            </strong>
            {HK_HOLIDAYS_2027.map((h) => {
              const hidden = hiddenSet.has(h.id);
              return (
                <div
                  key={h.id}
                  className="list-item-card"
                  style={{ opacity: hidden ? 0.55 : 1 }}
                >
                  <div className="row-inline" style={{ gap: 8 }}>
                    <span className="holiday-tag">{h.name}</span>
                    <span className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {formatLongDate(h.date)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => onToggleOfficial(h.id)}
                  >
                    {hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                    {hidden ? 'Show' : 'Hide'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel-footer" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
