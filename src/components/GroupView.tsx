import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Link2,
  LogOut,
  Plus,
  RefreshCw,
  StickyNote,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { getColorById } from '../data/defaults';
import {
  MONTH_NAMES,
  SHORT_MONTH_NAMES,
  WEEKDAYS_MON_SUN,
  addDays,
  buildGroupShareUrl,
  buildMonthGrid,
  formatLongDate,
  formatWeekRange,
  getWeekDates,
  parseISODate,
} from '../utils/dates';
import type {
  CalendarViewMode,
  DayDuty,
  DutyGroup,
  DutyMap,
  DutyPreset,
  GroupMemberProfile,
  HolidayItem,
  SlotKey,
  ThemeMode,
} from '../types';

interface GroupViewProps {
  groups: DutyGroup[];
  activeGroupId: string | null;
  myUserId: string;
  myDisplayName: string;
  myAvatarColor: string;
  myDuties: DutyMap;
  presets: DutyPreset[];
  holidaysByDate: Map<string, HolidayItem[]>;
  viewMode: CalendarViewMode;
  year: number;
  monthIndex: number;
  weekMondayIso: string;
  isCloudMode: boolean;
  isSignedIn: boolean;
  theme: ThemeMode;
  onSelectGroup: (groupId: string) => void;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  onJump2027: () => void;
  onCreateGroup: (name: string, description: string) => Promise<void> | void;
  onJoinByCode: (inviteCode: string) => Promise<void> | void;
  onToggleShare: (groupId: string, share: boolean) => Promise<void> | void;
  onRegenerateLink: (groupId: string) => Promise<void> | void;
  onLeaveOrDeleteGroup: (group: DutyGroup) => Promise<void> | void;
  onEditMyDay: (iso: string) => void;
  onOpenSettings: () => void;
  onNotify: (msg: string) => void;
}

const SLOTS: { key: SlotKey; label: string }[] = [
  { key: 'am', label: 'AM' },
  { key: 'pm', label: 'PM' },
  { key: 'n', label: 'N' },
];

function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'U'
  );
}

export function GroupView({
  groups,
  activeGroupId,
  myUserId,
  myDisplayName,
  myAvatarColor,
  myDuties,
  presets,
  holidaysByDate,
  viewMode,
  year,
  monthIndex,
  weekMondayIso,
  isCloudMode,
  isSignedIn,
  theme,
  onSelectGroup,
  onChangeViewMode,
  onPrevPeriod,
  onNextPeriod,
  onJump2027,
  onCreateGroup,
  onJoinByCode,
  onToggleShare,
  onRegenerateLink,
  onLeaveOrDeleteGroup,
  onEditMyDay,
  onOpenSettings,
  onNotify,
}: GroupViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [joinInput, setJoinInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [freeFilter, setFreeFilter] = useState<'none' | SlotKey>('none');
  const [inspectCell, setInspectCell] = useState<{
    memberName: string;
    iso: string;
    duty?: DayDuty;
  } | null>(null);

  const activeGroup = groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null;
  const presetMap = useMemo(
    () => new Map(presets.map((p) => [p.code.toUpperCase(), p])),
    [presets]
  );

  const freeCodes = useMemo(() => {
    const s = new Set<string>(['OFF', 'AL', 'MC', 'REST', 'LEAVE']);
    for (const p of presets) {
      if (p.isFree) s.add(p.code.toUpperCase());
    }
    return s;
  }, [presets]);

  const isSlotFree = (duty: DayDuty | undefined, slot: SlotKey): boolean => {
    const code = duty?.[slot]?.code?.trim().toUpperCase() ?? '';
    const text = duty?.[slot]?.text?.trim() ?? '';
    if (!code && !text) return false;
    return freeCodes.has(code);
  };

  const rows: (GroupMemberProfile & { isMe: boolean })[] = useMemo(() => {
    if (!activeGroup) return [];
    return [
      {
        userId: myUserId,
        displayName: myDisplayName || 'Me',
        color: myAvatarColor,
        shareSchedule: activeGroup.shareMySchedule,
        duties: myDuties,
        isMe: true,
      },
      ...activeGroup.members.map((m) => ({ ...m, isMe: false })),
    ];
  }, [activeGroup, myUserId, myDisplayName, myAvatarColor, myDuties]);

  const weekDates = getWeekDates(weekMondayIso);
  const monthCells = buildMonthGrid(year, monthIndex);

  const handleCopyShareLink = async (group: DutyGroup) => {
    const url = buildGroupShareUrl(group.inviteCode);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(group.id);
      onNotify('Unique group link copied!');
      setTimeout(() => setCopiedId((prev) => (prev === group.id ? null : prev)), 2000);
    } catch {
      onNotify('Copy failed — select the link manually');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreateGroup(newName.trim(), newDesc.trim());
    setNewName('');
    setNewDesc('');
    setShowCreate(false);
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let code = joinInput.trim();
    const match = code.match(/group\/([a-zA-Z0-9_-]+)/);
    if (match) code = match[1];
    if (!code) return;
    await onJoinByCode(code);
    setJoinInput('');
    setShowJoin(false);
  };

  const canGoPrevPeriod =
    viewMode === 'month'
      ? year > 2027 || monthIndex > 0
      : addDays(weekMondayIso, 6) > '2027-01-03';

  return (
    <div className="groups-layout">
      {/* Sidebar */}
      <aside className="groups-sidebar" aria-label="Your duty groups">
        <div className="groups-sidebar-header">
          <h2>Groups</h2>
          <div className="row-inline" style={{ gap: 4 }}>
            <button
              id="btn-open-join-group"
              type="button"
              className="btn btn-sm"
              onClick={() => setShowJoin(true)}
              title="Join via unique invite link or code"
            >
              <Link2 size={13} />
              Join
            </button>
            <button
              id="btn-open-create-group"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowCreate(true)}
            >
              <Plus size={13} />
              New
            </button>
          </div>
        </div>

        {groups.length === 0 ? (
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '4px 2px' }}>
            No groups yet. Create one to get a unique shareable link for your friends.
          </p>
        ) : (
          <div className="group-list">
            {groups.map((g) => (
              <button
                key={g.id}
                id={`group-nav-${g.id}`}
                type="button"
                className={`group-item ${activeGroup?.id === g.id ? 'active' : ''}`}
                onClick={() => onSelectGroup(g.id)}
              >
                <div className="group-item-name">
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {g.name}
                  </span>
                  <span className="badge-subtle tabular">{g.members.length + 1}</span>
                </div>
                <span className="group-item-meta">
                  {g.shareMySchedule ? 'Sharing your roster' : 'Hidden (not sharing)'}
                </span>
              </button>
            ))}
          </div>
        )}

        {!isCloudMode && (
          <div className="callout info" style={{ marginTop: 4 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span>
                <strong>Local Preview Mode:</strong> Sample friends are shown so you can test the
                group roster. Connect free cloud sync to share live links with real friends.
              </span>
              <button
                type="button"
                className="btn btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={onOpenSettings}
              >
                Set up live sync
              </button>
            </div>
          </div>
        )}

        {isCloudMode && !isSignedIn && (
          <div className="callout info" style={{ marginTop: 4 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span>Sign in to view your synced friend groups and share your roster.</span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={onOpenSettings}
              >
                Sign in
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Active group content */}
      <div>
        {!activeGroup ? (
          <div className="empty-state">
            <Users size={34} style={{ color: 'var(--text-muted)' }} />
            <h3>Create your first duty group</h3>
            <p>
              Each group gets its own unique shareable link. Friends sign in via the link, view
              everyone's AM / PM / N duties side by side, and edit only their own schedule.
            </p>
            <div className="row-inline">
              <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
                <Plus size={15} />
                Create Group
              </button>
              <button type="button" className="btn" onClick={() => setShowJoin(true)}>
                <Link2 size={15} />
                Join with Link
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="group-banner">
              <div className="group-banner-top">
                <div>
                  <h2>{activeGroup.name}</h2>
                  <p>
                    {activeGroup.description || 'Shared Monday–Sunday AM / PM / N roster'} ·{' '}
                    {rows.length} {rows.length === 1 ? 'member' : 'members'}
                  </p>
                </div>

                <div className="row-inline" style={{ gap: 12 }}>
                  <label className="toggle-row" title="Share your single personal duty list inside this group">
                    <button
                      type="button"
                      id="toggle-share-schedule"
                      role="switch"
                      aria-checked={activeGroup.shareMySchedule}
                      className={`switch ${activeGroup.shareMySchedule ? 'on' : ''}`}
                      onClick={() => onToggleShare(activeGroup.id, !activeGroup.shareMySchedule)}
                    />
                    <span>Share my roster</span>
                  </label>

                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onLeaveOrDeleteGroup(activeGroup)}
                    title={activeGroup.ownerId === myUserId ? 'Delete group' : 'Leave group'}
                  >
                    {activeGroup.ownerId === myUserId ? <Trash2 size={13} /> : <LogOut size={13} />}
                    {activeGroup.ownerId === myUserId ? 'Delete' : 'Leave'}
                  </button>
                </div>
              </div>

              <div className="share-link-row">
                <Link2 size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input
                  id="group-share-url"
                  readOnly
                  className="share-url-input"
                  value={buildGroupShareUrl(activeGroup.inviteCode)}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="Unique group invite link"
                />
                <button
                  id="btn-copy-group-link"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleCopyShareLink(activeGroup)}
                >
                  {copiedId === activeGroup.id ? <Check size={13} /> : <Copy size={13} />}
                  {copiedId === activeGroup.id ? 'Copied' : 'Copy link'}
                </button>
                {activeGroup.ownerId === myUserId && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onRegenerateLink(activeGroup.id)}
                    title="Generate a brand new unique link (invalidates old link)"
                  >
                    <RefreshCw size={13} />
                    New link
                  </button>
                )}
              </div>
            </div>

            {/* Group Calendar Toolbar */}
            <div className="toolbar">
              <div className="toolbar-left">
                <div className="date-nav">
                  <button
                    type="button"
                    className="btn btn-icon btn-ghost"
                    disabled={!canGoPrevPeriod}
                    onClick={onPrevPeriod}
                    title="Previous"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="date-nav-title tabular">
                    {viewMode === 'month'
                      ? `${MONTH_NAMES[monthIndex]} ${year}`
                      : formatWeekRange(weekMondayIso)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-icon btn-ghost"
                    onClick={onNextPeriod}
                    title="Next"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                <button type="button" className="btn btn-sm" onClick={onJump2027}>
                  Jan 2027
                </button>
              </div>

              <div className="toolbar-right">
                {viewMode === 'week' && (
                  <div className="row-inline" style={{ gap: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                      Highlight off:
                    </span>
                    <div className="segmented" role="group" aria-label="Highlight members off">
                      {(['none', 'am', 'pm', 'n'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={freeFilter === opt ? 'active' : ''}
                          onClick={() => setFreeFilter(opt)}
                        >
                          {opt === 'none' ? 'All' : opt.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="segmented" role="tablist" aria-label="Group view mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'week'}
                    className={viewMode === 'week' ? 'active' : ''}
                    onClick={() => onChangeViewMode('week')}
                  >
                    Week Matrix
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'month'}
                    className={viewMode === 'month' ? 'active' : ''}
                    onClick={() => onChangeViewMode('month')}
                  >
                    Month Grid
                  </button>
                </div>
              </div>
            </div>

            {viewMode === 'week' ? (
              <div className="roster-table-wrap">
                <table className="roster-table">
                  <thead>
                    <tr>
                      <th className="member-col">Member</th>
                      {weekDates.map((iso, idx) => {
                        const d = parseISODate(iso);
                        const hols = holidaysByDate.get(iso) ?? [];
                        const hasOfficial = hols.some((h) => h.isOfficial);
                        return (
                          <th
                            key={iso}
                            className={[
                              idx === 6 && 'sunday',
                              hasOfficial && 'holiday',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
                            <div className="th-wd">{WEEKDAYS_MON_SUN[idx]}</div>
                            <div className="th-dt tabular">
                              {d.getDate()} {SHORT_MONTH_NAMES[d.getMonth()]}
                            </div>
                            {hols[0] && (
                              <span
                                className={`holiday-tag ${hols[0].isOfficial ? '' : 'custom'}`}
                                style={{ marginTop: 3, display: 'inline-block' }}
                              >
                                {hols[0].name}
                              </span>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((member) => (
                      <tr key={member.userId}>
                        <td className="member-cell">
                          <div className="member-identity">
                            <span
                              className="avatar"
                              style={{ background: member.color }}
                            >
                              {initials(member.displayName)}
                            </span>
                            <div style={{ minWidth: 0 }}>
                              <div className="row-inline" style={{ gap: 4, flexWrap: 'nowrap' }}>
                                <span className="member-name">{member.displayName}</span>
                                {member.isMe && <span className="member-tag">You</span>}
                              </div>
                              <div className="member-sub">
                                {member.isMe
                                  ? member.shareSchedule
                                    ? 'Click cell to edit'
                                    : 'Hidden from friends'
                                  : member.shareSchedule
                                    ? 'View only'
                                    : 'Not sharing yet'}
                              </div>
                            </div>
                          </div>
                        </td>

                        {weekDates.map((iso, idx) => {
                          const hols = holidaysByDate.get(iso) ?? [];
                          const hasOfficial = hols.some((h) => h.isOfficial);
                          const duty = member.shareSchedule || member.isMe
                            ? member.duties?.[iso]
                            : undefined;
                          const matchedFree =
                            freeFilter !== 'none' && isSlotFree(duty, freeFilter);

                          return (
                            <td
                              key={iso}
                              className={[
                                'matrix-cell',
                                idx >= 5 && 'weekend',
                                hasOfficial && 'holiday',
                                matchedFree && 'free-match',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                              onClick={() => {
                                if (member.isMe) {
                                  onEditMyDay(iso);
                                } else {
                                  setInspectCell({
                                    memberName: member.displayName,
                                    iso,
                                    duty,
                                  });
                                }
                              }}
                              title={
                                member.isMe
                                  ? 'Click to edit your duties'
                                  : 'Click to view full details & remarks'
                              }
                            >
                              {!member.isMe && !member.shareSchedule ? (
                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                  Hidden
                                </span>
                              ) : (
                                <div className="mini-slots">
                                  {SLOTS.map(({ key, label }) => {
                                    const entry = duty?.[key];
                                    const code = entry?.code?.trim() ?? '';
                                    const text = entry?.text?.trim() ?? '';
                                    const preset = code
                                      ? presetMap.get(code.toUpperCase())
                                      : undefined;
                                    const c = preset ? getColorById(preset.colorId) : null;

                                    return (
                                      <div key={key} className="mini-slot">
                                        <span className="mini-slot-key">{label}</span>
                                        {code ? (
                                          <span
                                            className="slot-code-badge"
                                            style={
                                              c
                                                ? {
                                                    background: theme === 'dark' ? c.darkBg : c.bg,
                                                    color: theme === 'dark' ? c.darkFg : c.fg,
                                                  }
                                                : {
                                                    background: 'var(--surface-hover)',
                                                    color: 'var(--text)',
                                                  }
                                            }
                                          >
                                            {code}
                                          </span>
                                        ) : null}
                                        {text ? (
                                          <span className="slot-text" style={{ fontSize: 10.5 }}>
                                            {text}
                                          </span>
                                        ) : !code ? (
                                          <span className="slot-empty">—</span>
                                        ) : null}
                                      </div>
                                    );
                                  })}
                                  {duty?.remarks?.trim() && (
                                    <div className="remark-line" style={{ padding: 0 }}>
                                      <StickyNote
                                        size={10}
                                        style={{ color: 'var(--accent)', flexShrink: 0 }}
                                      />
                                      <span style={{ fontSize: 10 }}>{duty.remarks}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="calendar-card">
                <div className="weekday-header">
                  {WEEKDAYS_MON_SUN.map((wd, idx) => (
                    <div
                      key={wd}
                      className={`weekday-cell ${idx === 6 ? 'sun' : ''}`}
                    >
                      {wd}
                    </div>
                  ))}
                </div>
                <div className="month-grid">
                  {monthCells.map((cell) => {
                    const hols = holidaysByDate.get(cell.iso) ?? [];
                    const hasOfficial = hols.some((h) => h.isOfficial);

                    return (
                      <div
                        key={cell.iso}
                        className={[
                          'day-cell',
                          !cell.inCurrentMonth && 'outside',
                          cell.isWeekend && 'weekend',
                          cell.isSunday && 'sunday',
                          hasOfficial && 'holiday',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => onEditMyDay(cell.iso)}
                      >
                        <div className="day-top">
                          <span className="day-number tabular">{cell.day}</span>
                          {hols[0] && (
                            <span
                              className={`holiday-tag ${hols[0].isOfficial ? '' : 'custom'}`}
                            >
                              {hols[0].name}
                            </span>
                          )}
                        </div>

                        <div className="group-month-cell-members">
                          {rows.map((member) => {
                            const duty =
                              member.shareSchedule || member.isMe
                                ? member.duties?.[cell.iso]
                                : undefined;
                            return (
                              <div
                                key={member.userId}
                                className="gm-row"
                                onClick={(e) => {
                                  if (!member.isMe) {
                                    e.stopPropagation();
                                    setInspectCell({
                                      memberName: member.displayName,
                                      iso: cell.iso,
                                      duty,
                                    });
                                  }
                                }}
                                title={`${member.displayName} — AM: ${duty?.am.code || duty?.am.text || '—'} · PM: ${duty?.pm.code || duty?.pm.text || '—'} · N: ${duty?.n.code || duty?.n.text || '—'}`}
                              >
                                <span
                                  className="gm-dot"
                                  style={{ background: member.color }}
                                />
                                <span className="gm-name">
                                  {member.isMe ? 'You' : member.displayName.split(' ')[0]}
                                </span>
                                <span className="gm-codes">
                                  {SLOTS.map(({ key }) => {
                                    const code = duty?.[key]?.code?.trim() || '';
                                    const p = code
                                      ? presetMap.get(code.toUpperCase())
                                      : undefined;
                                    const c = p ? getColorById(p.colorId) : null;
                                    return (
                                      <span
                                        key={key}
                                        className="gm-pill"
                                        style={
                                          code && c
                                            ? {
                                                background: theme === 'dark' ? c.darkBg : c.bg,
                                                color: theme === 'dark' ? c.darkFg : c.fg,
                                              }
                                            : undefined
                                        }
                                      >
                                        {code || '·'}
                                      </span>
                                    );
                                  })}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Group Modal */}
      {showCreate && (
        <div
          className="overlay center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <form className="modal" onSubmit={handleCreateSubmit}>
            <div className="panel-header">
              <div>
                <h3>Create a New Group</h3>
                <p>A unique shareable link will be generated automatically.</p>
              </div>
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                onClick={() => setShowCreate(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="panel-body">
              <div className="field">
                <label htmlFor="new-group-name">Group name</label>
                <input
                  id="new-group-name"
                  className="input"
                  required
                  maxLength={60}
                  placeholder="e.g. Ward 4A Colleagues, Close Friends..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="field">
                <label htmlFor="new-group-desc">Description (optional)</label>
                <input
                  id="new-group-desc"
                  className="input"
                  maxLength={200}
                  placeholder="What is this group for?"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
            </div>
            <div className="panel-footer">
              <button type="button" className="btn" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button id="btn-submit-create-group" type="submit" className="btn btn-primary">
                Create & Get Link
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Join Group Modal */}
      {showJoin && (
        <div
          className="overlay center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowJoin(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <form className="modal" onSubmit={handleJoinSubmit}>
            <div className="panel-header">
              <div>
                <h3>Join a Group</h3>
                <p>Paste the unique invite link or code shared by your friend.</p>
              </div>
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                onClick={() => setShowJoin(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="panel-body">
              <div className="field">
                <label htmlFor="join-group-input">Invite link or code</label>
                <input
                  id="join-group-input"
                  className="input"
                  required
                  placeholder="https://.../#/group/abc123def0 or abc123def0"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  autoFocus
                />
              </div>
              {!isCloudMode && (
                <div className="callout info">
                  Joining friends' live groups requires Cloud Sync to be enabled in Settings.
                </div>
              )}
            </div>
            <div className="panel-footer">
              <button type="button" className="btn" onClick={() => setShowJoin(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Join Group
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Read-only Friend Duty Inspector */}
      {inspectCell && (
        <div
          className="overlay center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectCell(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal">
            <div className="panel-header">
              <div>
                <h3>{inspectCell.memberName}</h3>
                <p>{formatLongDate(inspectCell.iso)} · View only</p>
              </div>
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                onClick={() => setInspectCell(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="panel-body">
              {SLOTS.map(({ key, label }) => {
                const entry = inspectCell.duty?.[key];
                const code = entry?.code?.trim() ?? '';
                const text = entry?.text?.trim() ?? '';
                const p = code ? presetMap.get(code.toUpperCase()) : undefined;
                const c = p ? getColorById(p.colorId) : null;
                return (
                  <div key={key} className="list-item-card">
                    <span className={`week-slot-label ${key}`}>{label}</span>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
                      {code && (
                        <span
                          className="slot-code-badge"
                          style={
                            c
                              ? {
                                  background: theme === 'dark' ? c.darkBg : c.bg,
                                  color: theme === 'dark' ? c.darkFg : c.fg,
                                }
                              : undefined
                          }
                        >
                          {code}
                        </span>
                      )}
                      <span style={{ color: text || code ? 'var(--text)' : 'var(--text-muted)' }}>
                        {text || (code ? p?.label || '' : 'Empty')}
                      </span>
                    </div>
                  </div>
                );
              })}

              <div className="slot-editor-card">
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  Remarks
                </span>
                <p style={{ margin: 0, whiteSpace: 'pre-wrap', color: 'var(--text)' }}>
                  {inspectCell.duty?.remarks?.trim() || 'No remarks added.'}
                </p>
              </div>
            </div>
            <div className="panel-footer" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setInspectCell(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
