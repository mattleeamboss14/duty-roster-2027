import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flag,
  Moon,
  Palette,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { DayEditor } from './components/DayEditor';
import { GroupView } from './components/GroupView';
import { HolidaysModal } from './components/HolidaysModal';
import { MonthCalendar } from './components/MonthCalendar';
import { PresetsModal } from './components/PresetsModal';
import { QuickPaintBar } from './components/QuickPaintBar';
import { SettingsModal } from './components/SettingsModal';
import { WeekCalendar } from './components/WeekCalendar';
import {
  MEMBER_AVATAR_COLORS,
  emptyDayDuty,
  isDayEmpty,
} from './data/defaults';
import { HK_HOLIDAYS_2027 } from './data/hkHolidays2027';
import {
  buildExportBundle,
  loadCustomHolidays,
  loadDisplayName,
  loadDuties,
  loadHiddenOfficialHolidays,
  loadLocalGroups,
  loadPresets,
  loadTheme,
  resolveSupabaseConfig,
  saveCustomHolidays,
  saveDisplayName,
  saveDuties,
  saveHiddenOfficialHolidays,
  saveLocalGroups,
  saveLocalSupabaseConfig,
  savePresets,
  saveTheme,
} from './services/storage';
import {
  createCloudGroup,
  deleteCloudGroup,
  deleteCustomHoliday,
  deleteDuty,
  fetchCloudGroups,
  fetchMyCloudState,
  getSupabaseClient,
  insertCustomHoliday,
  joinGroupByInvite,
  leaveCloudGroup,
  previewGroupByInvite,
  regenerateCloudInvite,
  toggleGroupShare,
  upsertDuty,
  upsertPresetsAndHiddenHolidays,
  upsertProfile,
} from './services/supabaseClient';
import {
  MONTH_NAMES,
  addDays,
  downloadTextFile,
  exportDutiesToCsv,
  formatWeekRange,
  generateLocalInviteCode,
  getInitialAnchorDate,
  getWeekStartMonday,
  pad2,
  parseISODate,
} from './utils/dates';
import type {
  AppSection,
  CalendarViewMode,
  DayDuty,
  DutyGroup,
  DutyMap,
  DutyPreset,
  ExportBundle,
  HolidayItem,
  SlotKey,
  SupabaseConfig,
  ThemeMode,
} from './types';

function parseInviteHash(): string | null {
  const hash = window.location.hash;
  const match = hash.match(/^#\/group\/([a-zA-Z0-9_-]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export default function App() {
  const initialAnchor = useMemo(() => getInitialAnchorDate(), []);
  const initialDate = useMemo(() => parseISODate(initialAnchor), [initialAnchor]);

  const [section, setSection] = useState<AppSection>('personal');
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [groupViewMode, setGroupViewMode] = useState<CalendarViewMode>('week');
  const [year, setYear] = useState(Math.max(2027, initialDate.getFullYear()));
  const [monthIndex, setMonthIndex] = useState(
    initialDate.getFullYear() >= 2027 ? initialDate.getMonth() : 0
  );
  const [weekMondayIso, setWeekMondayIso] = useState(() =>
    getWeekStartMonday(initialAnchor)
  );

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [displayName, setDisplayName] = useState<string>(() => loadDisplayName());
  const [avatarColor, setAvatarColor] = useState<string>(MEMBER_AVATAR_COLORS[0]);
  const [duties, setDuties] = useState<DutyMap>(() => loadDuties());
  const [presets, setPresets] = useState<DutyPreset[]>(() => loadPresets());
  const [customHolidays, setCustomHolidays] = useState<HolidayItem[]>(() =>
    loadCustomHolidays()
  );
  const [hiddenOfficialIds, setHiddenOfficialIds] = useState<string[]>(() =>
    loadHiddenOfficialHolidays()
  );
  const [localGroups, setLocalGroups] = useState<DutyGroup[]>(() => loadLocalGroups());
  const [cloudGroups, setCloudGroups] = useState<DutyGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);

  const [selectedDay, setSelectedDay] = useState<{
    iso: string;
    focus?: SlotKey | 'remarks';
  } | null>(null);
  const [activeBrush, setActiveBrush] = useState<string | null>(null);

  const [showPresets, setShowPresets] = useState(false);
  const [showHolidays, setShowHolidays] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Supabase cloud state
  const [sbConfig, setSbConfig] = useState<SupabaseConfig | null>(null);
  const [configSource, setConfigSource] = useState<'env' | 'file' | 'local' | 'none'>('none');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [pendingInvite, setPendingInvite] = useState<{
    code: string;
    preview: { id: string; name: string; description: string; memberCount: number } | null;
  } | null>(null);

  const toastTimer = useRef<number | null>(null);
  const dutySaveTimers = useRef<Map<string, number>>(new Map());

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const sbClient = useMemo(() => getSupabaseClient(sbConfig), [sbConfig]);
  const isCloudMode = Boolean(sbClient);
  const isSignedIn = Boolean(sbClient && authUser);
  const groups = isSignedIn ? cloudGroups : localGroups;

  // Apply theme & sync iOS/browser status bar color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#151b23' : '#ffffff');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist local state when not signed into cloud (also keeps offline cache)
  useEffect(() => {
    saveDuties(duties);
  }, [duties]);

  useEffect(() => {
    savePresets(presets);
  }, [presets]);

  useEffect(() => {
    saveCustomHolidays(customHolidays);
  }, [customHolidays]);

  useEffect(() => {
    saveHiddenOfficialHolidays(hiddenOfficialIds);
  }, [hiddenOfficialIds]);

  useEffect(() => {
    saveLocalGroups(localGroups);
  }, [localGroups]);

  useEffect(() => {
    saveDisplayName(displayName);
  }, [displayName]);

  // Resolve Supabase config on boot
  useEffect(() => {
    let active = true;
    resolveSupabaseConfig().then((res) => {
      if (!active) return;
      setSbConfig(res.config);
      setConfigSource(res.source);
    });
    return () => {
      active = false;
    };
  }, []);

  // Listen to auth state changes
  useEffect(() => {
    if (!sbClient) {
      setAuthUser(null);
      return;
    }
    let mounted = true;
    sbClient.auth.getSession().then(({ data }) => {
      if (mounted) setAuthUser(data.session?.user ?? null);
    });
    const { data: sub } = sbClient.auth.onAuthStateChange((_event, session) => {
      if (mounted) setAuthUser(session?.user ?? null);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [sbClient]);

  // Refresh cloud data when signed in
  const refreshCloudGroups = useCallback(async () => {
    if (!sbClient || !authUser) return;
    try {
      const next = await fetchCloudGroups(sbClient, authUser.id);
      setCloudGroups(next);
      setActiveGroupId((prev) =>
        prev && next.some((g) => g.id === prev) ? prev : next[0]?.id ?? null
      );
    } catch (err) {
      console.error('Failed to load groups', err);
    }
  }, [sbClient, authUser]);

  useEffect(() => {
    if (!sbClient || !authUser) return;
    let active = true;
    fetchMyCloudState(sbClient, authUser.id)
      .then((state) => {
        if (!active) return;
        setDisplayName(state.displayName);
        setAvatarColor(state.avatarColor);
        setDuties(state.duties);
        if (state.presets) setPresets(state.presets);
        if (state.hiddenOfficialHolidays) setHiddenOfficialIds(state.hiddenOfficialHolidays);
        setCustomHolidays(state.customHolidays);
      })
      .catch((err) => console.error('Failed to load cloud state', err));
    refreshCloudGroups();
    return () => {
      active = false;
    };
  }, [sbClient, authUser, refreshCloudGroups]);

  // Live Realtime updates for shared group duties
  useEffect(() => {
    if (!sbClient || !authUser) return;
    const channel = sbClient
      .channel(`roster-live-${authUser.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'duties' },
        () => {
          refreshCloudGroups();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_members' },
        () => {
          refreshCloudGroups();
        }
      )
      .subscribe();
    return () => {
      sbClient.removeChannel(channel);
    };
  }, [sbClient, authUser, refreshCloudGroups]);

  // Handle unique invite link in URL hash (#/group/<code>) and preserve across magic-link auth
  useEffect(() => {
    const PENDING_KEY = 'duty_roster_pending_invite_v1';

    const checkHash = async () => {
      const hashCode = parseInviteHash();
      if (hashCode) {
        try {
          window.localStorage.setItem(PENDING_KEY, hashCode);
        } catch {
          // Ignore storage error
        }
      }
      const hasAuthCallback = window.location.hash.includes('access_token=');
      const savedCode = (() => {
        try {
          return window.localStorage.getItem(PENDING_KEY);
        } catch {
          return null;
        }
      })();
      const code = hashCode ?? (isSignedIn && !hasAuthCallback ? savedCode : null);
      if (!code) return;
      setSection('groups');

      const matchingLocal = localGroups.find((g) => g.inviteCode === code);
      const matchingCloud = cloudGroups.find((g) => g.inviteCode === code);
      if (isSignedIn && matchingCloud) {
        try {
          window.localStorage.removeItem(PENDING_KEY);
        } catch {
          // Ignore storage error
        }
        setActiveGroupId(matchingCloud.id);
        return;
      }
      if (!isSignedIn && matchingLocal) {
        setActiveGroupId(matchingLocal.id);
        return;
      }

      if (sbClient) {
        try {
          const preview = await previewGroupByInvite(sbClient, code);
          setPendingInvite({ code, preview });
        } catch {
          setPendingInvite({ code, preview: null });
        }
      } else {
        setPendingInvite({ code, preview: null });
      }
    };

    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [sbClient, isSignedIn, cloudGroups, localGroups]);

  // Holidays lookup map
  const holidaysByDate = useMemo(() => {
    const hiddenSet = new Set(hiddenOfficialIds);
    const map = new Map<string, HolidayItem[]>();
    const add = (h: HolidayItem) => {
      const list = map.get(h.date) ?? [];
      list.push(h);
      map.set(h.date, list);
    };
    for (const h of HK_HOLIDAYS_2027) {
      if (!hiddenSet.has(h.id)) add(h);
    }
    for (const h of customHolidays) {
      add(h);
    }
    return map;
  }, [customHolidays, hiddenOfficialIds]);

  // Visible month summary stats
  const monthStats = useMemo(() => {
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const freeSet = new Set<string>(['OFF', 'AL', 'MC', 'REST', 'LEAVE']);
    for (const p of presets) {
      if (p.isFree) freeSet.add(p.code.toUpperCase());
    }
    let am = 0;
    let pm = 0;
    let n = 0;
    let off = 0;
    let remarks = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
      const d = duties[iso];
      if (!d) continue;
      const isWork = (code: string, text: string) =>
        Boolean(code.trim() || text.trim()) && !freeSet.has(code.trim().toUpperCase());
      if (isWork(d.am.code, d.am.text)) am++;
      if (isWork(d.pm.code, d.pm.text)) pm++;
      if (isWork(d.n.code, d.n.text)) n++;
      if (
        (d.am.code && freeSet.has(d.am.code.toUpperCase())) ||
        (d.pm.code && freeSet.has(d.pm.code.toUpperCase())) ||
        (d.n.code && freeSet.has(d.n.code.toUpperCase()))
      ) {
        off++;
      }
      if (d.remarks.trim()) remarks++;
    }
    return { am, pm, n, off, remarks };
  }, [duties, year, monthIndex, presets]);

  // Persist duty change (debounced for cloud)
  const handleSaveDuty = useCallback(
    (iso: string, nextDuty: DayDuty) => {
      const empty = isDayEmpty(nextDuty);
      setDuties((prev) => {
        if (empty) {
          if (!(iso in prev)) return prev;
          const copy = { ...prev };
          delete copy[iso];
          return copy;
        }
        return { ...prev, [iso]: nextDuty };
      });

      if (sbClient && authUser) {
        const existing = dutySaveTimers.current.get(iso);
        if (existing) window.clearTimeout(existing);
        const timer = window.setTimeout(() => {
          dutySaveTimers.current.delete(iso);
          if (empty) {
            deleteDuty(sbClient, authUser.id, iso).catch((err) =>
              console.error('Delete duty failed', err)
            );
          } else {
            upsertDuty(sbClient, authUser.id, iso, nextDuty).catch((err) =>
              console.error('Upsert duty failed', err)
            );
          }
        }, 320);
        dutySaveTimers.current.set(iso, timer);
      }
    },
    [sbClient, authUser]
  );

  const handlePaintSlot = useCallback(
    (iso: string, slot: SlotKey) => {
      if (!activeBrush) return;
      const base = duties[iso] ?? emptyDayDuty();
      const next: DayDuty = {
        am: { ...base.am },
        pm: { ...base.pm },
        n: { ...base.n },
        remarks: base.remarks,
      };
      if (activeBrush === '__CLEAR__') {
        next[slot] = { code: '', text: '' };
      } else {
        const same = next[slot].code.toUpperCase() === activeBrush.toUpperCase();
        next[slot] = { ...next[slot], code: same ? '' : activeBrush };
      }
      handleSaveDuty(iso, next);
    },
    [activeBrush, duties, handleSaveDuty]
  );

  const handleCopyToNextDay = (fromIso: string, duty: DayDuty) => {
    const targetIso = addDays(fromIso, 1);
    handleSaveDuty(targetIso, {
      am: { ...duty.am },
      pm: { ...duty.pm },
      n: { ...duty.n },
      remarks: duty.remarks,
    });
    setSelectedDay({ iso: targetIso });
    notify(`Copied to ${targetIso}`);
  };

  // Period navigation (keeps year/month and weekMonday synchronized)
  const handlePrevPeriod = () => {
    if (viewMode === 'month') {
      if (year <= 2027 && monthIndex === 0) return;
      const nm = monthIndex === 0 ? 11 : monthIndex - 1;
      const ny = monthIndex === 0 ? year - 1 : year;
      setYear(ny);
      setMonthIndex(nm);
      setWeekMondayIso(getWeekStartMonday(`${ny}-${pad2(nm + 1)}-01`));
    } else {
      const prevMon = addDays(weekMondayIso, -7);
      if (addDays(prevMon, 6) < '2027-01-01') return;
      setWeekMondayIso(prevMon);
      const mid = parseISODate(addDays(prevMon, 3));
      setYear(Math.max(2027, mid.getFullYear()));
      setMonthIndex(mid.getFullYear() >= 2027 ? mid.getMonth() : 0);
    }
  };

  const handleNextPeriod = () => {
    if (viewMode === 'month') {
      const nm = monthIndex === 11 ? 0 : monthIndex + 1;
      const ny = monthIndex === 11 ? year + 1 : year;
      setYear(ny);
      setMonthIndex(nm);
      setWeekMondayIso(getWeekStartMonday(`${ny}-${pad2(nm + 1)}-01`));
    } else {
      const nextMon = addDays(weekMondayIso, 7);
      setWeekMondayIso(nextMon);
      const mid = parseISODate(addDays(nextMon, 3));
      setYear(mid.getFullYear());
      setMonthIndex(mid.getMonth());
    }
  };

  const handleJumpJan2027 = () => {
    setYear(2027);
    setMonthIndex(0);
    setWeekMondayIso(getWeekStartMonday('2027-01-01'));
  };

  const handlePrevGroupPeriod = () => {
    if (groupViewMode === 'month') {
      if (year <= 2027 && monthIndex === 0) return;
      const nm = monthIndex === 0 ? 11 : monthIndex - 1;
      const ny = monthIndex === 0 ? year - 1 : year;
      setYear(ny);
      setMonthIndex(nm);
      setWeekMondayIso(getWeekStartMonday(`${ny}-${pad2(nm + 1)}-01`));
    } else {
      const prevMon = addDays(weekMondayIso, -7);
      if (addDays(prevMon, 6) < '2027-01-01') return;
      setWeekMondayIso(prevMon);
      const mid = parseISODate(addDays(prevMon, 3));
      setYear(Math.max(2027, mid.getFullYear()));
      setMonthIndex(mid.getFullYear() >= 2027 ? mid.getMonth() : 0);
    }
  };

  const handleNextGroupPeriod = () => {
    if (groupViewMode === 'month') {
      const nm = monthIndex === 11 ? 0 : monthIndex + 1;
      const ny = monthIndex === 11 ? year + 1 : year;
      setYear(ny);
      setMonthIndex(nm);
      setWeekMondayIso(getWeekStartMonday(`${ny}-${pad2(nm + 1)}-01`));
    } else {
      const nextMon = addDays(weekMondayIso, 7);
      setWeekMondayIso(nextMon);
      const mid = parseISODate(addDays(nextMon, 3));
      setYear(mid.getFullYear());
      setMonthIndex(mid.getMonth());
    }
  };

  // Presets & holidays handlers
  const handleUpdatePresets = (next: DutyPreset[]) => {
    setPresets(next);
    if (sbClient && authUser) {
      upsertPresetsAndHiddenHolidays(sbClient, authUser.id, next, hiddenOfficialIds).catch(
        (err) => console.error('Save presets failed', err)
      );
    }
  };

  const handleToggleOfficialHoliday = (id: string) => {
    setHiddenOfficialIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (sbClient && authUser) {
        upsertPresetsAndHiddenHolidays(sbClient, authUser.id, presets, next).catch((err) =>
          console.error('Save hidden holidays failed', err)
        );
      }
      return next;
    });
  };

  const handleAddCustomHoliday = async (date: string, name: string, note: string) => {
    if (sbClient && authUser) {
      const created = await insertCustomHoliday(sbClient, authUser.id, date, name, note);
      setCustomHolidays((prev) => [...prev, created]);
    } else {
      setCustomHolidays((prev) => [
        ...prev,
        { id: `custom-${Date.now()}`, date, name, note: note || undefined, isOfficial: false },
      ]);
    }
    notify('Custom date added');
  };

  const handleDeleteCustomHoliday = async (id: string) => {
    setCustomHolidays((prev) => prev.filter((h) => h.id !== id));
    if (sbClient && authUser) {
      await deleteCustomHoliday(sbClient, authUser.id, id);
    }
    notify('Custom date removed');
  };

  // Groups handlers
  const handleCreateGroup = async (name: string, description: string) => {
    if (sbClient && authUser) {
      const created = await createCloudGroup(sbClient, name, description);
      await refreshCloudGroups();
      setActiveGroupId(created.id);
      notify('Group created with unique invite link');
      return;
    }
    if (sbClient && !authUser) {
      setShowSettings(true);
      notify('Sign in first to create a live group');
      return;
    }
    const local: DutyGroup = {
      id: `local-group-${Date.now()}`,
      name,
      description,
      inviteCode: generateLocalInviteCode(),
      ownerId: 'local-user',
      createdAt: new Date().toISOString(),
      shareMySchedule: true,
      members: [],
    };
    setLocalGroups((prev) => [...prev, local]);
    setActiveGroupId(local.id);
    notify('Group created (local preview)');
  };

  const handleJoinByCode = async (inviteCode: string) => {
    if (!sbClient) {
      setShowSettings(true);
      notify('Connect free cloud sync in Settings to join friends live');
      return;
    }
    if (!authUser) {
      setShowSettings(true);
      notify('Sign in first to join this group');
      return;
    }
    try {
      const joined = await joinGroupByInvite(sbClient, inviteCode);
      try {
        window.localStorage.removeItem('duty_roster_pending_invite_v1');
      } catch {
        // Ignore storage error
      }
      await refreshCloudGroups();
      setActiveGroupId(joined.id);
      setPendingInvite(null);
      window.location.hash = `#/group/${encodeURIComponent(inviteCode)}`;
      notify(`Joined "${joined.name}"`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not join group');
    }
  };

  const handleToggleShare = async (groupId: string, share: boolean) => {
    if (sbClient && authUser) {
      setCloudGroups((prev) =>
        prev.map((g) => (g.id === groupId ? { ...g, shareMySchedule: share } : g))
      );
      await toggleGroupShare(sbClient, groupId, authUser.id, share);
    } else {
      setLocalGroups((prev) =>
        prev.map((g) => (g.id === groupId ? { ...g, shareMySchedule: share } : g))
      );
    }
    notify(share ? 'Now sharing your roster in this group' : 'Your roster is hidden in this group');
  };

  const handleRegenerateLink = async (groupId: string) => {
    if (sbClient && authUser) {
      const code = await regenerateCloudInvite(sbClient, groupId);
      setCloudGroups((prev) =>
        prev.map((g) => (g.id === groupId ? { ...g, inviteCode: code } : g))
      );
      notify('New unique link generated');
    } else {
      const code = generateLocalInviteCode();
      setLocalGroups((prev) =>
        prev.map((g) => (g.id === groupId ? { ...g, inviteCode: code } : g))
      );
      notify('New invite link generated');
    }
  };

  const handleLeaveOrDeleteGroup = async (group: DutyGroup) => {
    const myId = authUser?.id ?? 'local-user';
    const isOwner = group.ownerId === myId;
    if (sbClient && authUser) {
      if (isOwner) {
        await deleteCloudGroup(sbClient, group.id);
      } else {
        await leaveCloudGroup(sbClient, group.id, authUser.id);
      }
      await refreshCloudGroups();
    } else {
      setLocalGroups((prev) => prev.filter((g) => g.id !== group.id));
    }
    setActiveGroupId(null);
    notify(isOwner ? 'Group deleted' : 'Left group');
  };

  // Profile & Supabase settings
  const handleUpdateProfile = async (name: string, color: string) => {
    setDisplayName(name);
    setAvatarColor(color);
    if (sbClient && authUser) {
      await upsertProfile(sbClient, authUser.id, name, color);
      await refreshCloudGroups();
    }
  };

  const handleSaveSupabaseConfig = (cfg: SupabaseConfig | null) => {
    saveLocalSupabaseConfig(cfg);
    setSbConfig(cfg);
    setConfigSource(cfg ? 'local' : 'none');
    setAuthUser(null);
  };

  const handleSignInEmail = async (
    email: string,
    password: string,
    mode: 'signin' | 'signup'
  ) => {
    if (!sbClient) return;
    if (mode === 'signup') {
      const { error } = await sbClient.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName || email.split('@')[0] } },
      });
      if (error) throw error;
    } else {
      const { error } = await sbClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
  };

  const handleSendMagicLink = async (email: string) => {
    if (!sbClient) return;
    const redirectTo = `${window.location.origin}${window.location.pathname}${window.location.hash}`;
    const { error } = await sbClient.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) throw error;
  };

  const handleSignOut = async () => {
    if (!sbClient) return;
    await sbClient.auth.signOut();
    setCloudGroups([]);
    notify('Signed out');
  };

  // Export / Import
  const handleExportJson = () => {
    const bundle = buildExportBundle({
      displayName,
      presets,
      customHolidays,
      hiddenOfficialHolidays: hiddenOfficialIds,
      duties,
    });
    downloadTextFile(
      `duty-roster-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
    notify('JSON backup downloaded');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<ExportBundle>;
      if (!parsed.duties || typeof parsed.duties !== 'object') {
        throw new Error('Invalid backup file format');
      }
      setDuties(parsed.duties);
      if (Array.isArray(parsed.presets) && parsed.presets.length > 0) {
        setPresets(parsed.presets);
      }
      if (Array.isArray(parsed.customHolidays)) {
        setCustomHolidays(parsed.customHolidays);
      }
      if (Array.isArray(parsed.hiddenOfficialHolidays)) {
        setHiddenOfficialIds(parsed.hiddenOfficialHolidays);
      }
      if (parsed.displayName) setDisplayName(parsed.displayName);
      if (sbClient && authUser) {
        for (const [iso, duty] of Object.entries(parsed.duties)) {
          await upsertDuty(sbClient, authUser.id, iso, duty);
        }
        await upsertPresetsAndHiddenHolidays(
          sbClient,
          authUser.id,
          parsed.presets ?? presets,
          parsed.hiddenOfficialHolidays ?? hiddenOfficialIds
        );
      }
      notify('Backup restored!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to import file');
    }
  };

  const handleExportCsvMonth = () => {
    const csv = exportDutiesToCsv(duties, year, monthIndex);
    downloadTextFile(`duty-roster-${year}-${pad2(monthIndex + 1)}.csv`, csv, 'text/csv');
    notify('Monthly CSV downloaded');
  };

  const handleExportCsvYear = () => {
    const csv = exportDutiesToCsv(duties, year);
    downloadTextFile(`duty-roster-${year}.csv`, csv, 'text/csv');
    notify(`Full ${year} CSV downloaded`);
  };

  const handleClearDemoData = () => {
    setDuties({});
    notify('Cleared entries — ready for your own schedule');
  };

  const canGoPrevPersonal =
    viewMode === 'month'
      ? year > 2027 || monthIndex > 0
      : addDays(weekMondayIso, 6) > '2027-01-03';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <CalendarDays size={18} />
          </div>
          <div className="brand-text">
            <h1>Duty Roster</h1>
            <span>AM · PM · N · From 2027</span>
          </div>
        </div>

        <nav className="section-tabs" aria-label="Main navigation">
          <button
            id="nav-personal"
            type="button"
            className={`section-tab ${section === 'personal' ? 'active' : ''}`}
            onClick={() => setSection('personal')}
          >
            <Calendar size={14} />
            My Duties
          </button>
          <button
            id="nav-groups"
            type="button"
            className={`section-tab ${section === 'groups' ? 'active' : ''}`}
            onClick={() => setSection('groups')}
          >
            <Users size={14} />
            Groups
            <span className="badge-subtle tabular">{groups.length}</span>
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            id="btn-sync-status"
            type="button"
            className={`status-chip ${isSignedIn ? 'live' : ''}`}
            onClick={() => setShowSettings(true)}
            title="Cloud sync and settings"
          >
            <span className="status-dot" />
            {isSignedIn ? 'Live Sync' : isCloudMode ? 'Sign In' : 'Local Mode'}
          </button>

          <button
            id="btn-open-presets"
            type="button"
            className="btn btn-icon btn-ghost"
            onClick={() => setShowPresets(true)}
            title="Duty presets & colors"
            aria-label="Duty presets"
          >
            <Palette size={17} />
          </button>
          <button
            id="btn-open-holidays"
            type="button"
            className="btn btn-icon btn-ghost"
            onClick={() => setShowHolidays(true)}
            title="2027 Hong Kong & custom holidays"
            aria-label="Holidays"
          >
            <Flag size={17} />
          </button>
          <button
            id="btn-toggle-theme"
            type="button"
            className="btn btn-icon btn-ghost"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title="Toggle light / dark mode"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            id="btn-open-settings"
            type="button"
            className="btn btn-icon btn-ghost"
            onClick={() => setShowSettings(true)}
            title="Settings & cloud sync"
            aria-label="Settings"
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      <main className="main-content">
        {section === 'personal' ? (
          <>
            {/* Navigation & View Toggle */}
            <div className="toolbar">
              <div className="toolbar-left">
                <div className="date-nav">
                  <button
                    id="btn-prev-period"
                    type="button"
                    className="btn btn-icon btn-ghost"
                    disabled={!canGoPrevPersonal}
                    onClick={handlePrevPeriod}
                    title="Previous"
                    aria-label="Previous period"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="date-nav-title tabular">
                    {viewMode === 'month'
                      ? `${MONTH_NAMES[monthIndex]} ${year}`
                      : formatWeekRange(weekMondayIso)}
                  </span>
                  <button
                    id="btn-next-period"
                    type="button"
                    className="btn btn-icon btn-ghost"
                    onClick={handleNextPeriod}
                    title="Next"
                    aria-label="Next period"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                <button
                  id="btn-jump-2027"
                  type="button"
                  className="btn btn-sm"
                  onClick={handleJumpJan2027}
                >
                  Jan 2027
                </button>
              </div>

              <div className="toolbar-right">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowHolidays(true)}
                >
                  <Flag size={13} />
                  HK Holidays
                </button>
                <div className="segmented" role="tablist" aria-label="Calendar view mode">
                  <button
                    id="btn-view-month"
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'month'}
                    className={viewMode === 'month' ? 'active' : ''}
                    onClick={() => setViewMode('month')}
                  >
                    Month
                  </button>
                  <button
                    id="btn-view-week"
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'week'}
                    className={viewMode === 'week' ? 'active' : ''}
                    onClick={() => setViewMode('week')}
                  >
                    Week
                  </button>
                </div>
              </div>
            </div>

            {/* Summary Strip */}
            <div className="summary-strip">
              <div className="summary-stats">
                <span className="stat-item">
                  <span className="stat-badge am">AM</span>
                  <strong className="tabular">{monthStats.am}</strong>
                  <span>duties</span>
                </span>
                <span className="stat-item">
                  <span className="stat-badge pm">PM</span>
                  <strong className="tabular">{monthStats.pm}</strong>
                  <span>duties</span>
                </span>
                <span className="stat-item">
                  <span className="stat-badge n">N</span>
                  <strong className="tabular">{monthStats.n}</strong>
                  <span>duties</span>
                </span>
                <span className="stat-item">
                  <strong className="tabular">{monthStats.off}</strong>
                  <span>off / leave days</span>
                </span>
                <span className="stat-item">
                  <strong className="tabular">{monthStats.remarks}</strong>
                  <span>remarks</span>
                </span>
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {MONTH_NAMES[monthIndex]} {year} · Monday – Sunday
              </span>
            </div>

            {/* Quick Paint Bar */}
            <QuickPaintBar
              presets={presets}
              activeBrush={activeBrush}
              theme={theme}
              onSelectBrush={setActiveBrush}
              onManagePresets={() => setShowPresets(true)}
            />

            {viewMode === 'month' ? (
              <MonthCalendar
                year={year}
                monthIndex={monthIndex}
                duties={duties}
                presets={presets}
                holidaysByDate={holidaysByDate}
                selectedDate={selectedDay?.iso ?? null}
                activeBrush={activeBrush}
                theme={theme}
                onSelectDay={(iso) => setSelectedDay({ iso })}
                onPaintSlot={handlePaintSlot}
              />
            ) : (
              <WeekCalendar
                mondayIso={weekMondayIso}
                duties={duties}
                presets={presets}
                holidaysByDate={holidaysByDate}
                activeBrush={activeBrush}
                theme={theme}
                onSelectDay={(iso, focus) => setSelectedDay({ iso, focus })}
                onPaintSlot={handlePaintSlot}
              />
            )}
          </>
        ) : (
          <GroupView
            groups={groups}
            activeGroupId={activeGroupId}
            myUserId={authUser?.id ?? 'local-user'}
            myDisplayName={displayName}
            myAvatarColor={avatarColor}
            myDuties={duties}
            presets={presets}
            holidaysByDate={holidaysByDate}
            viewMode={groupViewMode}
            year={year}
            monthIndex={monthIndex}
            weekMondayIso={weekMondayIso}
            isCloudMode={isCloudMode}
            isSignedIn={isSignedIn}
            theme={theme}
            onSelectGroup={(id) => setActiveGroupId(id)}
            onChangeViewMode={setGroupViewMode}
            onPrevPeriod={handlePrevGroupPeriod}
            onNextPeriod={handleNextGroupPeriod}
            onJump2027={handleJumpJan2027}
            onCreateGroup={handleCreateGroup}
            onJoinByCode={handleJoinByCode}
            onToggleShare={handleToggleShare}
            onRegenerateLink={handleRegenerateLink}
            onLeaveOrDeleteGroup={handleLeaveOrDeleteGroup}
            onEditMyDay={(iso) => setSelectedDay({ iso })}
            onOpenSettings={() => setShowSettings(true)}
            onNotify={notify}
          />
        )}
      </main>

      {/* Day Inspector Drawer */}
      {selectedDay && (
        <DayEditor
          iso={selectedDay.iso}
          initialDuty={duties[selectedDay.iso]}
          presets={presets}
          holidays={holidaysByDate.get(selectedDay.iso) ?? []}
          theme={theme}
          focusTarget={selectedDay.focus}
          onClose={() => setSelectedDay(null)}
          onSave={handleSaveDuty}
          onCopyToNextDay={handleCopyToNextDay}
          onNavigateDay={(nextIso) => setSelectedDay({ iso: nextIso })}
        />
      )}

      {/* Presets Modal */}
      {showPresets && (
        <PresetsModal
          presets={presets}
          theme={theme}
          onChange={handleUpdatePresets}
          onClose={() => setShowPresets(false)}
        />
      )}

      {/* Holidays Modal */}
      {showHolidays && (
        <HolidaysModal
          customHolidays={customHolidays}
          hiddenOfficialIds={hiddenOfficialIds}
          onToggleOfficial={handleToggleOfficialHoliday}
          onAddCustom={handleAddCustomHoliday}
          onDeleteCustom={handleDeleteCustomHoliday}
          onClose={() => setShowHolidays(false)}
        />
      )}

      {/* Settings & Cloud Sync Modal */}
      {showSettings && (
        <SettingsModal
          displayName={displayName}
          avatarColor={avatarColor}
          theme={theme}
          configSource={configSource}
          currentConfig={sbConfig}
          userEmail={authUser?.email ?? null}
          year={year}
          monthIndex={monthIndex}
          onUpdateProfile={handleUpdateProfile}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onSaveSupabaseConfig={handleSaveSupabaseConfig}
          onSignInEmail={handleSignInEmail}
          onSendMagicLink={handleSendMagicLink}
          onSignOut={handleSignOut}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onExportCsvMonth={handleExportCsvMonth}
          onExportCsvYear={handleExportCsvYear}
          onClearDemoData={handleClearDemoData}
          onClose={() => setShowSettings(false)}
          onNotify={notify}
        />
      )}

      {/* Invite Link Join Prompt */}
      {pendingInvite && (
        <div
          className="overlay center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingInvite(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal">
            <div className="panel-header">
              <div>
                <h3>
                  {pendingInvite.preview
                    ? `Join "${pendingInvite.preview.name}"`
                    : 'Group Invite Link'}
                </h3>
                <p>Invite code: {pendingInvite.code}</p>
              </div>
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                onClick={() => setPendingInvite(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="panel-body">
              {pendingInvite.preview ? (
                <p style={{ margin: 0 }}>
                  {pendingInvite.preview.description ||
                    'View everyone’s AM / PM / N schedule and edit only your own duty.'}{' '}
                  Currently <strong>{pendingInvite.preview.memberCount}</strong> member(s).
                </p>
              ) : (
                <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                  {isCloudMode
                    ? 'Could not find a group with this link. It may have been regenerated by the owner.'
                    : 'This app is running in Local Mode. Connect your friend’s free Supabase URL and key in Settings to join this live group.'}
                </p>
              )}
            </div>
            <div className="panel-footer">
              <button type="button" className="btn" onClick={() => setPendingInvite(null)}>
                Close
              </button>
              {isCloudMode ? (
                isSignedIn ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!pendingInvite.preview}
                    onClick={() => handleJoinByCode(pendingInvite.code)}
                  >
                    Join Group
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setPendingInvite(null);
                      setShowSettings(true);
                    }}
                  >
                    Sign in to Join
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setPendingInvite(null);
                    setShowSettings(true);
                  }}
                >
                  Open Cloud Setup
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
