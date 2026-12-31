import { useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Download,
  LogOut,
  Moon,
  Smartphone,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import schemaSql from '../../supabase/schema.sql?raw';
import { MEMBER_AVATAR_COLORS } from '../data/defaults';
import type { SupabaseConfig, ThemeMode } from '../types';

interface SettingsModalProps {
  displayName: string;
  avatarColor: string;
  theme: ThemeMode;
  configSource: 'env' | 'file' | 'local' | 'none';
  currentConfig: SupabaseConfig | null;
  userEmail: string | null;
  year: number;
  monthIndex: number;
  onUpdateProfile: (name: string, color: string) => Promise<void> | void;
  onToggleTheme: () => void;
  onSaveSupabaseConfig: (cfg: SupabaseConfig | null) => void;
  onSignInEmail: (email: string, password: string, mode: 'signin' | 'signup') => Promise<void>;
  onSendMagicLink: (email: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportCsvMonth: () => void;
  onExportCsvYear: () => void;
  onClearDemoData: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsModal({
  displayName,
  avatarColor,
  theme,
  configSource,
  currentConfig,
  userEmail,
  year,
  monthIndex,
  onUpdateProfile,
  onToggleTheme,
  onSaveSupabaseConfig,
  onSignInEmail,
  onSendMagicLink,
  onSignOut,
  onExportJson,
  onImportJson,
  onExportCsvMonth,
  onExportCsvYear,
  onClearDemoData,
  onClose,
  onNotify,
}: SettingsModalProps) {
  const [nameInput, setNameInput] = useState(displayName);
  const [colorInput, setColorInput] = useState(avatarColor);
  const [sbUrl, setSbUrl] = useState(currentConfig?.url ?? '');
  const [sbKey, setSbKey] = useState(currentConfig?.anonKey ?? '');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [sqlCopied, setSqlCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = async () => {
    await onUpdateProfile(nameInput.trim() || 'Me', colorInput);
    onNotify('Profile saved');
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sbUrl.trim() || !sbKey.trim()) return;
    onSaveSupabaseConfig({ url: sbUrl.trim(), anonKey: sbKey.trim() });
    onNotify('Cloud sync settings saved');
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSql);
      setSqlCopied(true);
      onNotify('SQL schema copied to clipboard');
      setTimeout(() => setSqlCopied(false), 2000);
    } catch {
      onNotify('Select the SQL text below to copy');
    }
  };

  const runAuthAction = async (fn: () => Promise<void>, successMsg?: string) => {
    setAuthBusy(true);
    setAuthMessage(null);
    try {
      await fn();
      if (successMsg) setAuthMessage({ kind: 'success', text: successMsg });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setAuthMessage({ kind: 'error', text: msg });
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div
      className="overlay center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Settings, backup, and live cloud sync"
    >
      <div className="modal wide">
        <div className="panel-header">
          <div>
            <h3>Settings & Cloud Sync</h3>
            <p>Profile, appearance, free cloud group sync, and backups.</p>
          </div>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="panel-body">
          {/* Profile & Theme */}
          <div className="slot-editor-card">
            <div className="slot-editor-head">
              <strong style={{ fontSize: 13 }}>Your Profile</strong>
              <button type="button" className="btn btn-sm" onClick={onToggleTheme}>
                {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
                {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
            </div>
            <div className="row-inline">
              <input
                className="input"
                style={{ flex: 1, minWidth: 160 }}
                maxLength={40}
                placeholder="Your name shown to friends"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
              />
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveProfile}>
                Save
              </button>
            </div>
            <div className="color-swatches">
              {MEMBER_AVATAR_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`color-swatch ${colorInput === hex ? 'selected' : ''}`}
                  style={{ background: hex }}
                  onClick={() => setColorInput(hex)}
                  aria-label={`Choose avatar color ${hex}`}
                />
              ))}
            </div>
          </div>

          {/* Cloud Sync (Supabase Free Tier) */}
          <div className="slot-editor-card">
            <div className="slot-editor-head">
              <strong style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Cloud size={15} />
                Live Group Sync (Free Supabase Tier)
              </strong>
              <span className={`badge-subtle`}>
                {currentConfig ? `Connected (${configSource})` : 'Local mode'}
              </span>
            </div>

            {currentConfig ? (
              userEmail ? (
                <div className="callout success" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>
                    Signed in as <strong>{userEmail}</strong>. Your schedule & groups sync live.
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => runAuthAction(onSignOut)}
                    disabled={authBusy}
                  >
                    <LogOut size={13} />
                    Sign out
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    Sign in to sync your 2027 duties across devices and share live group links with friends.
                  </p>
                  <div className="row-inline">
                    <input
                      type="email"
                      className="input"
                      style={{ flex: 1, minWidth: 180 }}
                      placeholder="you@example.com"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                    />
                    <input
                      type="password"
                      className="input"
                      style={{ flex: 1, minWidth: 150 }}
                      placeholder="Password (optional for magic link)"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                    />
                  </div>
                  <div className="row-inline">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={authBusy || !authEmail.trim()}
                      onClick={() =>
                        runAuthAction(
                          () => onSendMagicLink(authEmail.trim()),
                          'Check your email for the sign-in link!'
                        )
                      }
                    >
                      Send Magic Link
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={authBusy || !authEmail.trim() || authPassword.length < 6}
                      onClick={() =>
                        runAuthAction(
                          () => onSignInEmail(authEmail.trim(), authPassword, 'signin'),
                          'Signed in!'
                        )
                      }
                    >
                      Sign in with Password
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={authBusy || !authEmail.trim() || authPassword.length < 6}
                      onClick={() =>
                        runAuthAction(
                          () => onSignInEmail(authEmail.trim(), authPassword, 'signup'),
                          'Account created! Check your email if confirmation is enabled.'
                        )
                      }
                    >
                      Create Account
                    </button>
                  </div>
                  {authMessage && (
                    <div className={`callout ${authMessage.kind}`}>{authMessage.text}</div>
                  )}
                </div>
              )
            ) : (
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                No credit card required. Create a free project at{' '}
                <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">
                  supabase.com
                </a>
                , run the SQL schema below in <strong>SQL Editor</strong>, and paste your Project
                URL and anon public key. To share automatically with every friend opening your link,
                paste them into <code>public/supabase-config.json</code> in your GitHub repo.
              </p>
            )}

            {configSource !== 'env' && configSource !== 'file' && (
              <>
                <form onSubmit={handleConnect} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="field">
                    <label htmlFor="sb-url-input">Project URL</label>
                    <input
                      id="sb-url-input"
                      className="input"
                      placeholder="https://your-project.supabase.co"
                      value={sbUrl}
                      onChange={(e) => setSbUrl(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="sb-key-input">Anon / Publishable Key</label>
                    <input
                      id="sb-key-input"
                      className="input"
                      placeholder="sb_publishable_... or eyJhbGciOi..."
                      value={sbKey}
                      onChange={(e) => setSbKey(e.target.value)}
                    />
                  </div>
                  <div className="row-inline">
                    <button type="submit" className="btn btn-primary btn-sm">
                      Save & Connect
                    </button>
                    {configSource === 'local' && currentConfig && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setSbUrl('');
                          setSbKey('');
                          onSaveSupabaseConfig(null);
                        }}
                      >
                        Disconnect
                      </button>
                    )}
                  </div>
                </form>

                <details style={{ marginTop: 4 }}>
                  <summary style={{ cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Show ready-to-paste SQL Schema (tables + RLS permissions)
                  </summary>
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <button type="button" className="btn btn-sm" style={{ alignSelf: 'flex-start' }} onClick={handleCopySql}>
                      {sqlCopied ? <Check size={13} /> : <Copy size={13} />}
                      {sqlCopied ? 'Copied SQL' : 'Copy SQL Schema'}
                    </button>
                    <div className="code-block">{schemaSql}</div>
                  </div>
                </details>
              </>
            )}

            {configSource === 'file' && (
              <details style={{ marginTop: 2 }}>
                <summary style={{ cursor: 'pointer', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)' }}>
                  Advanced: change cloud project or view SQL schema
                </summary>
                <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <form onSubmit={handleConnect} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="field">
                      <label htmlFor="sb-url-input">Project URL</label>
                      <input
                        id="sb-url-input"
                        className="input"
                        placeholder="https://your-project.supabase.co"
                        value={sbUrl}
                        onChange={(e) => setSbUrl(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="sb-key-input">Anon / Publishable Key</label>
                      <input
                        id="sb-key-input"
                        className="input"
                        placeholder="sb_publishable_... or eyJhbGciOi..."
                        value={sbKey}
                        onChange={(e) => setSbKey(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-sm" style={{ alignSelf: 'flex-start' }}>
                      Override connection
                    </button>
                  </form>
                  <button type="button" className="btn btn-sm" style={{ alignSelf: 'flex-start' }} onClick={handleCopySql}>
                    {sqlCopied ? <Check size={13} /> : <Copy size={13} />}
                    {sqlCopied ? 'Copied SQL' : 'Copy SQL Schema'}
                  </button>
                  <div className="code-block">{schemaSql}</div>
                </div>
              </details>
            )}
          </div>

          {/* Backup & Export */}
          <div className="slot-editor-card">
            <strong style={{ fontSize: 13 }}>Export & Backup</strong>
            <div className="row-inline">
              <button type="button" className="btn btn-sm" onClick={onExportJson}>
                <Download size={13} />
                Backup JSON
              </button>
              <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
                <Upload size={13} />
                Import JSON
              </button>
              <button type="button" className="btn btn-sm" onClick={onExportCsvMonth}>
                <Download size={13} />
                CSV ({year}-{String(monthIndex + 1).padStart(2, '0')})
              </button>
              <button type="button" className="btn btn-sm" onClick={onExportCsvYear}>
                <Download size={13} />
                CSV (Full {year})
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportJson(file);
                  e.currentTarget.value = '';
                }}
              />
            </div>
            {!currentConfig && (
              <div className="row-inline" style={{ marginTop: 4 }}>
                <button type="button" className="btn btn-danger btn-sm" onClick={onClearDemoData}>
                  Clear sample entries & start blank
                </button>
              </div>
            )}
          </div>

          {/* Install on iPhone Home Screen */}
          <div className="slot-editor-card">
            <strong style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Smartphone size={14} />
              Add to iPhone Home Screen
            </strong>
            {window.matchMedia?.('(display-mode: standalone)').matches ||
            (navigator as Navigator & { standalone?: boolean }).standalone ? (
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--success)' }}>
                Installed! You're already running Duty Roster as a full-screen app.
              </p>
            ) : (
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                Open this page in <strong>Safari</strong> on iPhone → tap the{' '}
                <strong>Share</strong> button (square with arrow pointing up) → tap{' '}
                <strong>Add to Home Screen</strong> → tap <strong>Add</strong>. It launches
                full-screen like a native app with its own icon and offline caching.
              </p>
            )}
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
