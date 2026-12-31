import { Eraser, Paintbrush, X } from 'lucide-react';
import { getColorById } from '../data/defaults';
import type { DutyPreset, ThemeMode } from '../types';

interface QuickPaintBarProps {
  presets: DutyPreset[];
  activeBrush: string | null; // preset code, '__CLEAR__', or null
  theme: ThemeMode;
  onSelectBrush: (brush: string | null) => void;
  onManagePresets: () => void;
}

export function QuickPaintBar({
  presets,
  activeBrush,
  theme,
  onSelectBrush,
  onManagePresets,
}: QuickPaintBarProps) {
  const isPainting = activeBrush !== null;

  return (
    <div className={`paint-bar ${isPainting ? 'active' : ''}`} role="toolbar" aria-label="Quick paint duty codes">
      <span className="paint-label">
        <Paintbrush size={14} />
        {isPainting ? 'Quick Fill Active — click any AM / PM / N slot:' : 'Quick Fill:'}
      </span>

      {presets.map((preset) => {
        const c = getColorById(preset.colorId);
        const selected = activeBrush === preset.code;
        return (
          <button
            key={preset.id}
            id={`paint-${preset.code.toLowerCase()}`}
            type="button"
            className={`paint-chip ${selected ? 'selected' : ''}`}
            style={{
              background: theme === 'dark' ? c.darkBg : c.bg,
              color: theme === 'dark' ? c.darkFg : c.fg,
              borderColor: theme === 'dark' ? c.darkBorder : c.border,
            }}
            onClick={() => onSelectBrush(selected ? null : preset.code)}
            title={`Click to stamp "${preset.code} (${preset.label})" onto AM / PM / N slots`}
          >
            <span
              className="code-dot"
              style={{ background: theme === 'dark' ? c.darkFg : c.fg }}
            />
            <span style={{ fontFamily: 'var(--font-mono)' }}>{preset.code}</span>
            <span style={{ fontWeight: 500, opacity: 0.85 }}>{preset.label}</span>
          </button>
        );
      })}

      <button
        id="paint-clear"
        type="button"
        className={`paint-chip ${activeBrush === '__CLEAR__' ? 'selected' : ''}`}
        onClick={() => onSelectBrush(activeBrush === '__CLEAR__' ? null : '__CLEAR__')}
        title="Click slots to clear them"
      >
        <Eraser size={13} />
        Clear
      </button>

      {isPainting ? (
        <button
          id="paint-done"
          type="button"
          className="btn btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={() => onSelectBrush(null)}
        >
          <X size={13} />
          Done
        </button>
      ) : (
        <button
          id="btn-edit-presets-inline"
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={onManagePresets}
        >
          Edit presets
        </button>
      )}
    </div>
  );
}
