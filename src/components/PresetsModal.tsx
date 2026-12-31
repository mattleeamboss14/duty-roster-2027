import { useState } from 'react';
import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { DEFAULT_PRESETS, PRESET_COLORS, getColorById } from '../data/defaults';
import type { DutyPreset, ThemeMode } from '../types';

interface PresetsModalProps {
  presets: DutyPreset[];
  theme: ThemeMode;
  onChange: (next: DutyPreset[]) => void;
  onClose: () => void;
}

export function PresetsModal({ presets, theme, onChange, onClose }: PresetsModalProps) {
  const [code, setCode] = useState('');
  const [label, setLabel] = useState('');
  const [colorId, setColorId] = useState('blue');
  const [isFree, setIsFree] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().slice(0, 8);
    if (!cleanCode || !label.trim()) return;
    if (presets.some((p) => p.code.toUpperCase() === cleanCode)) return;
    onChange([
      ...presets,
      {
        id: `preset-${Date.now()}`,
        code: cleanCode,
        label: label.trim().slice(0, 24),
        colorId,
        isFree,
      },
    ]);
    setCode('');
    setLabel('');
    setIsFree(false);
  };

  const handleUpdate = (id: string, patch: Partial<DutyPreset>) => {
    onChange(presets.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleDelete = (id: string) => {
    onChange(presets.filter((p) => p.id !== id));
  };

  return (
    <div
      className="overlay center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Manage duty presets"
    >
      <div className="modal wide">
        <div className="panel-header">
          <div>
            <h3>Duty Code Presets</h3>
            <p>Customize color-coded quick chips for AM, PM, and N slots.</p>
          </div>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="panel-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {presets.map((preset) => {
              const c = getColorById(preset.colorId);
              return (
                <div key={preset.id} className="list-item-card" style={{ flexWrap: 'wrap' }}>
                  <span
                    className="slot-code-badge"
                    style={{
                      background: theme === 'dark' ? c.darkBg : c.bg,
                      color: theme === 'dark' ? c.darkFg : c.fg,
                      border: `1px solid ${theme === 'dark' ? c.darkBorder : c.border}`,
                      padding: '4px 8px',
                      fontSize: 12,
                      minWidth: 52,
                      textAlign: 'center',
                    }}
                  >
                    {preset.code}
                  </span>

                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 120, padding: '5px 8px' }}
                    value={preset.label}
                    maxLength={24}
                    onChange={(e) => handleUpdate(preset.id, { label: e.target.value })}
                    aria-label={`Label for ${preset.code}`}
                  />

                  <select
                    className="select"
                    style={{ width: 112, padding: '5px 8px' }}
                    value={preset.colorId}
                    onChange={(e) => handleUpdate(preset.id, { colorId: e.target.value })}
                    aria-label={`Color for ${preset.code}`}
                  >
                    {PRESET_COLORS.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.name}
                      </option>
                    ))}
                  </select>

                  <label className="toggle-row" style={{ fontSize: 11.5 }} title="Counts as Off / Free when comparing in groups">
                    <input
                      type="checkbox"
                      checked={Boolean(preset.isFree)}
                      onChange={(e) => handleUpdate(preset.id, { isFree: e.target.checked })}
                    />
                    Off/Free
                  </label>

                  <button
                    type="button"
                    className="btn btn-icon btn-ghost"
                    disabled={presets.length <= 1}
                    onClick={() => handleDelete(preset.id)}
                    title="Delete preset"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="divider" />

          <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <strong style={{ fontSize: 13 }}>Add a new preset</strong>
            <div className="row-inline">
              <input
                className="input"
                style={{ width: 96, fontFamily: 'var(--font-mono)' }}
                placeholder="Code"
                maxLength={8}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
              <input
                className="input"
                style={{ flex: 1, minWidth: 160 }}
                placeholder="Label (e.g. Training, OT, Clinic)"
                maxLength={24}
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
              <label className="toggle-row" style={{ fontSize: 12 }}>
                <input
                  type="checkbox"
                  checked={isFree}
                  onChange={(e) => setIsFree(e.target.checked)}
                />
                Off / Free
              </label>
            </div>
            <div className="row-inline" style={{ justifyContent: 'space-between' }}>
              <div className="color-swatches">
                {PRESET_COLORS.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    className={`color-swatch ${colorId === col.id ? 'selected' : ''}`}
                    style={{ background: col.fg }}
                    title={col.name}
                    onClick={() => setColorId(col.id)}
                  />
                ))}
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={14} />
                Add preset
              </button>
            </div>
          </form>
        </div>

        <div className="panel-footer">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onChange(DEFAULT_PRESETS)}
          >
            <RotateCcw size={13} />
            Reset defaults
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
