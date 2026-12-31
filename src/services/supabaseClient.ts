import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  DayDuty,
  DutyGroup,
  DutyMap,
  DutyPreset,
  GroupMemberProfile,
  HolidayItem,
  SupabaseConfig,
} from '../types';
import { MEMBER_AVATAR_COLORS } from '../data/defaults';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseClient(config: SupabaseConfig | null): SupabaseClient | null {
  if (!config?.url || !config?.anonKey) {
    cachedClient = null;
    cachedKey = '';
    return null;
  }
  const key = `${config.url}|${config.anonKey}`;
  if (cachedClient && cachedKey === key) return cachedClient;
  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  cachedKey = key;
  return cachedClient;
}

interface DutyRow {
  user_id: string;
  date: string;
  am_code: string;
  am_text: string;
  pm_code: string;
  pm_text: string;
  n_code: string;
  n_text: string;
  remarks: string;
  updated_at?: string;
}

function rowToDayDuty(row: DutyRow): DayDuty {
  return {
    am: { code: row.am_code ?? '', text: row.am_text ?? '' },
    pm: { code: row.pm_code ?? '', text: row.pm_text ?? '' },
    n: { code: row.n_code ?? '', text: row.n_text ?? '' },
    remarks: row.remarks ?? '',
    updatedAt: row.updated_at,
  };
}

export async function fetchMyCloudState(client: SupabaseClient, userId: string): Promise<{
  displayName: string;
  avatarColor: string;
  duties: DutyMap;
  presets: DutyPreset[] | null;
  hiddenOfficialHolidays: string[] | null;
  customHolidays: HolidayItem[];
}> {
  const [profileRes, presetRes, holidayRes, dutyRes] = await Promise.all([
    client.from('profiles').select('display_name, color').eq('id', userId).maybeSingle(),
    client
      .from('user_presets')
      .select('presets, hidden_official_holidays')
      .eq('user_id', userId)
      .maybeSingle(),
    client
      .from('user_holidays')
      .select('id, date, name, note')
      .eq('user_id', userId)
      .order('date', { ascending: true }),
    client.from('duties').select('*').eq('user_id', userId),
  ]);

  const duties: DutyMap = {};
  for (const row of (dutyRes.data ?? []) as DutyRow[]) {
    duties[row.date] = rowToDayDuty(row);
  }

  const customHolidays: HolidayItem[] = (holidayRes.data ?? []).map((h) => ({
    id: h.id as string,
    date: h.date as string,
    name: h.name as string,
    note: (h.note as string) || undefined,
    isOfficial: false,
  }));

  return {
    displayName: (profileRes.data?.display_name as string) || 'Member',
    avatarColor: (profileRes.data?.color as string) || MEMBER_AVATAR_COLORS[0],
    duties,
    presets: Array.isArray(presetRes.data?.presets) && (presetRes.data.presets as DutyPreset[]).length > 0
      ? (presetRes.data.presets as DutyPreset[])
      : null,
    hiddenOfficialHolidays: Array.isArray(presetRes.data?.hidden_official_holidays)
      ? (presetRes.data.hidden_official_holidays as string[])
      : null,
    customHolidays,
  };
}

export async function upsertProfile(
  client: SupabaseClient,
  userId: string,
  displayName: string,
  color?: string
): Promise<void> {
  const payload: Record<string, string> = {
    id: userId,
    display_name: displayName.trim() || 'Member',
    updated_at: new Date().toISOString(),
  };
  if (color) payload.color = color;
  const { error } = await client.from('profiles').upsert(payload, { onConflict: 'id' });
  if (error) throw error;
}

export async function upsertDuty(
  client: SupabaseClient,
  userId: string,
  date: string,
  duty: DayDuty
): Promise<void> {
  const { error } = await client.from('duties').upsert(
    {
      user_id: userId,
      date,
      am_code: duty.am.code.slice(0, 12),
      am_text: duty.am.text.slice(0, 80),
      pm_code: duty.pm.code.slice(0, 12),
      pm_text: duty.pm.text.slice(0, 80),
      n_code: duty.n.code.slice(0, 12),
      n_text: duty.n.text.slice(0, 80),
      remarks: duty.remarks.slice(0, 500),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,date' }
  );
  if (error) throw error;
}

export async function deleteDuty(
  client: SupabaseClient,
  userId: string,
  date: string
): Promise<void> {
  const { error } = await client.from('duties').delete().eq('user_id', userId).eq('date', date);
  if (error) throw error;
}

export async function upsertPresetsAndHiddenHolidays(
  client: SupabaseClient,
  userId: string,
  presets: DutyPreset[],
  hiddenOfficialHolidays: string[]
): Promise<void> {
  const { error } = await client.from('user_presets').upsert(
    {
      user_id: userId,
      presets,
      hidden_official_holidays: hiddenOfficialHolidays,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) throw error;
}

export async function insertCustomHoliday(
  client: SupabaseClient,
  userId: string,
  date: string,
  name: string,
  note?: string
): Promise<HolidayItem> {
  const { data, error } = await client
    .from('user_holidays')
    .insert({ user_id: userId, date, name: name.trim(), note: (note ?? '').trim() })
    .select('id, date, name, note')
    .single();
  if (error) throw error;
  return {
    id: data.id as string,
    date: data.date as string,
    name: data.name as string,
    note: (data.note as string) || undefined,
    isOfficial: false,
  };
}

export async function deleteCustomHoliday(
  client: SupabaseClient,
  userId: string,
  holidayId: string
): Promise<void> {
  const { error } = await client
    .from('user_holidays')
    .delete()
    .eq('user_id', userId)
    .eq('id', holidayId);
  if (error) throw error;
}

export async function fetchCloudGroups(client: SupabaseClient, userId: string): Promise<DutyGroup[]> {
  const { data: myMemberships, error: mErr } = await client
    .from('group_members')
    .select('group_id, share_schedule')
    .eq('user_id', userId);
  if (mErr) throw mErr;
  if (!myMemberships || myMemberships.length === 0) return [];

  const groupIds = myMemberships.map((m) => m.group_id as string);
  const myShareByGroup = new Map<string, boolean>();
  for (const m of myMemberships) {
    myShareByGroup.set(m.group_id as string, Boolean(m.share_schedule));
  }

  const [groupsRes, allMembersRes] = await Promise.all([
    client.from('groups').select('*').in('id', groupIds).order('created_at', { ascending: true }),
    client.from('group_members').select('group_id, user_id, share_schedule').in('group_id', groupIds),
  ]);
  if (groupsRes.error) throw groupsRes.error;
  if (allMembersRes.error) throw allMembersRes.error;

  const memberUserIds = Array.from(
    new Set((allMembersRes.data ?? []).map((m) => m.user_id as string))
  );
  const sharedUserIds = Array.from(
    new Set(
      (allMembersRes.data ?? [])
        .filter((m) => Boolean(m.share_schedule) && m.user_id !== userId)
        .map((m) => m.user_id as string)
    )
  );

  const [profilesRes, sharedDutiesRes] = await Promise.all([
    memberUserIds.length > 0
      ? client.from('profiles').select('id, display_name, color').in('id', memberUserIds)
      : Promise.resolve({ data: [], error: null }),
    sharedUserIds.length > 0
      ? client.from('duties').select('*').in('user_id', sharedUserIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const profileMap = new Map<string, { displayName: string; color: string }>();
  for (const p of (profilesRes.data ?? []) as { id: string; display_name: string; color: string }[]) {
    profileMap.set(p.id, {
      displayName: p.display_name || 'Member',
      color: p.color || MEMBER_AVATAR_COLORS[0],
    });
  }

  const dutiesByUser = new Map<string, DutyMap>();
  for (const row of (sharedDutiesRes.data ?? []) as DutyRow[]) {
    let map = dutiesByUser.get(row.user_id);
    if (!map) {
      map = {};
      dutiesByUser.set(row.user_id, map);
    }
    map[row.date] = rowToDayDuty(row);
  }

  return (groupsRes.data ?? []).map((g) => {
    const members: GroupMemberProfile[] = (allMembersRes.data ?? [])
      .filter((m) => m.group_id === g.id && m.user_id !== userId)
      .map((m, idx) => {
        const uid = m.user_id as string;
        const prof = profileMap.get(uid);
        const shareSchedule = Boolean(m.share_schedule);
        return {
          userId: uid,
          displayName: prof?.displayName || 'Friend',
          color: prof?.color || MEMBER_AVATAR_COLORS[(idx + 1) % MEMBER_AVATAR_COLORS.length],
          shareSchedule,
          duties: shareSchedule ? dutiesByUser.get(uid) ?? {} : {},
        };
      });

    return {
      id: g.id as string,
      name: g.name as string,
      description: (g.description as string) || '',
      inviteCode: g.invite_code as string,
      ownerId: g.owner_id as string,
      createdAt: g.created_at as string,
      shareMySchedule: myShareByGroup.get(g.id as string) ?? true,
      members,
    };
  });
}

export async function createCloudGroup(
  client: SupabaseClient,
  name: string,
  description: string
): Promise<{ id: string; inviteCode: string }> {
  const { data, error } = await client.rpc('create_group_with_member', {
    p_name: name,
    p_description: description,
  });
  if (error) throw error;
  return { id: data.id as string, inviteCode: data.invite_code as string };
}

export async function previewGroupByInvite(
  client: SupabaseClient,
  inviteCode: string
): Promise<{ id: string; name: string; description: string; memberCount: number } | null> {
  const { data, error } = await client.rpc('preview_group_by_invite', {
    p_invite_code: inviteCode,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    id: row.id as string,
    name: row.name as string,
    description: (row.description as string) || '',
    memberCount: Number(row.member_count ?? 0),
  };
}

export async function joinGroupByInvite(
  client: SupabaseClient,
  inviteCode: string
): Promise<{ id: string; name: string }> {
  const { data, error } = await client.rpc('join_group_by_invite', {
    p_invite_code: inviteCode,
  });
  if (error) throw error;
  return { id: data.id as string, name: data.name as string };
}

export async function toggleGroupShare(
  client: SupabaseClient,
  groupId: string,
  userId: string,
  shareSchedule: boolean
): Promise<void> {
  const { error } = await client
    .from('group_members')
    .update({ share_schedule: shareSchedule })
    .eq('group_id', groupId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function regenerateCloudInvite(
  client: SupabaseClient,
  groupId: string
): Promise<string> {
  const { data, error } = await client.rpc('regenerate_group_invite', {
    p_group_id: groupId,
  });
  if (error) throw error;
  return data as string;
}

export async function leaveCloudGroup(
  client: SupabaseClient,
  groupId: string,
  userId: string
): Promise<void> {
  const { error } = await client
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function deleteCloudGroup(client: SupabaseClient, groupId: string): Promise<void> {
  const { error } = await client.from('groups').delete().eq('id', groupId);
  if (error) throw error;
}
