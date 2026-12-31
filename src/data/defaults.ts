import type { DayDuty, DutyGroup, DutyMap, DutyPreset, PresetColor } from '../types';

export const PRESET_COLORS: PresetColor[] = [
  {
    id: 'blue',
    name: 'Cobalt',
    bg: '#EFF6FF',
    fg: '#1D4ED8',
    border: '#BFDBFE',
    darkBg: 'rgba(37, 99, 235, 0.22)',
    darkFg: '#93C5FD',
    darkBorder: 'rgba(96, 165, 250, 0.35)',
  },
  {
    id: 'emerald',
    name: 'Sage',
    bg: '#ECFDF5',
    fg: '#047857',
    border: '#A7F3D0',
    darkBg: 'rgba(5, 150, 105, 0.22)',
    darkFg: '#6EE7B7',
    darkBorder: 'rgba(52, 211, 153, 0.35)',
  },
  {
    id: 'amber',
    name: 'Amber',
    bg: '#FFFBEB',
    fg: '#B45309',
    border: '#FDE68A',
    darkBg: 'rgba(217, 119, 6, 0.22)',
    darkFg: '#FCD34D',
    darkBorder: 'rgba(251, 191, 36, 0.35)',
  },
  {
    id: 'rose',
    name: 'Rose',
    bg: '#FFF1F2',
    fg: '#BE123C',
    border: '#FECDD3',
    darkBg: 'rgba(225, 29, 72, 0.22)',
    darkFg: '#FDA4AF',
    darkBorder: 'rgba(251, 113, 133, 0.35)',
  },
  {
    id: 'teal',
    name: 'Teal',
    bg: '#F0FDFA',
    fg: '#0F766E',
    border: '#99F6E4',
    darkBg: 'rgba(13, 148, 136, 0.22)',
    darkFg: '#5EEAD4',
    darkBorder: 'rgba(45, 212, 191, 0.35)',
  },
  {
    id: 'orange',
    name: 'Terracotta',
    bg: '#FFF7ED',
    fg: '#C2410C',
    border: '#FED7AA',
    darkBg: 'rgba(234, 88, 12, 0.22)',
    darkFg: '#FDBA74',
    darkBorder: 'rgba(251, 146, 60, 0.35)',
  },
  {
    id: 'indigo',
    name: 'Indigo',
    bg: '#EEF2FF',
    fg: '#4338CA',
    border: '#C7D2FE',
    darkBg: 'rgba(79, 70, 229, 0.24)',
    darkFg: '#A5B4FC',
    darkBorder: 'rgba(129, 140, 248, 0.35)',
  },
  {
    id: 'slate',
    name: 'Graphite',
    bg: '#F1F5F9',
    fg: '#334155',
    border: '#CBD5E1',
    darkBg: 'rgba(100, 116, 139, 0.26)',
    darkFg: '#CBD5E1',
    darkBorder: 'rgba(148, 163, 184, 0.35)',
  },
  {
    id: 'sky',
    name: 'Sky',
    bg: '#F0F9FF',
    fg: '#0369A1',
    border: '#BAE6FD',
    darkBg: 'rgba(2, 132, 199, 0.22)',
    darkFg: '#7DD3FC',
    darkBorder: 'rgba(56, 189, 248, 0.35)',
  },
  {
    id: 'lime',
    name: 'Olive',
    bg: '#F7FEE7',
    fg: '#4D7C0F',
    border: '#D9F99D',
    darkBg: 'rgba(101, 163, 13, 0.22)',
    darkFg: '#BEF264',
    darkBorder: 'rgba(163, 230, 53, 0.35)',
  },
];

export const DEFAULT_PRESETS: DutyPreset[] = [
  { id: 'preset-d', code: 'D', label: 'Duty', colorId: 'blue' },
  { id: 'preset-on', code: 'ON', label: 'On Call', colorId: 'amber' },
  { id: 'preset-sb', code: 'SB', label: 'Standby', colorId: 'orange' },
  { id: 'preset-wfh', code: 'WFH', label: 'Remote', colorId: 'indigo' },
  { id: 'preset-off', code: 'OFF', label: 'Off Day', colorId: 'emerald', isFree: true },
  { id: 'preset-al', code: 'AL', label: 'Annual Leave', colorId: 'teal', isFree: true },
  { id: 'preset-mc', code: 'MC', label: 'Sick Leave', colorId: 'rose', isFree: true },
];

export const MEMBER_AVATAR_COLORS = [
  '#1D4ED8',
  '#0F766E',
  '#B45309',
  '#BE123C',
  '#4338CA',
  '#0369A1',
  '#C2410C',
  '#047857',
];

export function emptyDayDuty(): DayDuty {
  return {
    am: { code: '', text: '' },
    pm: { code: '', text: '' },
    n: { code: '', text: '' },
    remarks: '',
  };
}

export function isDayEmpty(duty?: DayDuty): boolean {
  if (!duty) return true;
  return (
    !duty.am.code &&
    !duty.am.text &&
    !duty.pm.code &&
    !duty.pm.text &&
    !duty.n.code &&
    !duty.n.text &&
    !duty.remarks.trim()
  );
}

export function getColorById(colorId?: string): PresetColor {
  return PRESET_COLORS.find((c) => c.id === colorId) ?? PRESET_COLORS[7];
}

export const INITIAL_DEMO_DUTIES: DutyMap = {
  '2027-01-01': {
    am: { code: 'OFF', text: "New Year's Day" },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: 'Public holiday — dinner with family',
  },
  '2027-01-04': {
    am: { code: 'D', text: 'Ward 4A' },
    pm: { code: 'D', text: 'Ward 4A' },
    n: { code: 'OFF', text: '' },
    remarks: 'Morning handover at 07:45',
  },
  '2027-01-05': {
    am: { code: 'D', text: 'Clinic' },
    pm: { code: 'ON', text: 'Team B' },
    n: { code: 'ON', text: 'Team B' },
    remarks: 'Carry pager overnight',
  },
  '2027-01-06': {
    am: { code: 'OFF', text: 'Post-call' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: 'Rest day after call',
  },
  '2027-01-07': {
    am: { code: 'D', text: 'Ward 4A' },
    pm: { code: 'D', text: 'Teaching' },
    n: { code: 'OFF', text: '' },
    remarks: 'Case presentation 14:30',
  },
  '2027-01-08': {
    am: { code: 'WFH', text: 'Admin' },
    pm: { code: 'WFH', text: 'Audit' },
    n: { code: 'OFF', text: '' },
    remarks: 'Submit quarterly report',
  },
  '2027-01-09': {
    am: { code: 'OFF', text: '' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
  '2027-01-10': {
    am: { code: 'OFF', text: '' },
    pm: { code: 'SB', text: 'Backup' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
};

const DEMO_ALEX_DUTIES: DutyMap = {
  '2027-01-01': {
    am: { code: 'ON', text: 'ER' },
    pm: { code: 'ON', text: 'ER' },
    n: { code: 'OFF', text: '' },
    remarks: 'Holiday shift',
  },
  '2027-01-04': {
    am: { code: 'OFF', text: '' },
    pm: { code: 'D', text: 'Ward 2B' },
    n: { code: 'D', text: 'Ward 2B' },
    remarks: 'Late + Night block',
  },
  '2027-01-05': {
    am: { code: 'OFF', text: 'Recovery' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
  '2027-01-06': {
    am: { code: 'D', text: 'ICU' },
    pm: { code: 'D', text: 'ICU' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
  '2027-01-07': {
    am: { code: 'D', text: 'ICU' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: 'Free for dinner after 18:00',
  },
  '2027-01-08': {
    am: { code: 'AL', text: 'Leave' },
    pm: { code: 'AL', text: 'Leave' },
    n: { code: 'AL', text: 'Leave' },
    remarks: 'Short trip to Shenzhen',
  },
  '2027-01-09': {
    am: { code: 'OFF', text: '' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
  '2027-01-10': {
    am: { code: 'OFF', text: '' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
};

const DEMO_CHLOE_DUTIES: DutyMap = {
  '2027-01-01': {
    am: { code: 'OFF', text: '' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
  '2027-01-04': {
    am: { code: 'D', text: 'OPD' },
    pm: { code: 'D', text: 'OPD' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
  '2027-01-05': {
    am: { code: 'D', text: 'OPD' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: 'Dentist at 16:00',
  },
  '2027-01-06': {
    am: { code: 'ON', text: 'Main' },
    pm: { code: 'ON', text: 'Main' },
    n: { code: 'ON', text: 'Main' },
    remarks: 'Full 24h call',
  },
  '2027-01-07': {
    am: { code: 'OFF', text: 'Post-call' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: 'Free for dinner!',
  },
  '2027-01-08': {
    am: { code: 'D', text: 'Ward 5C' },
    pm: { code: 'D', text: 'Ward 5C' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
  '2027-01-09': {
    am: { code: 'SB', text: 'AM cover' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: '',
  },
  '2027-01-10': {
    am: { code: 'OFF', text: '' },
    pm: { code: 'OFF', text: '' },
    n: { code: 'OFF', text: '' },
    remarks: 'Hiking Sai Kung',
  },
};

export const INITIAL_DEMO_GROUPS: DutyGroup[] = [
  {
    id: 'demo-group-team',
    name: 'Duty Squad (Sample)',
    description: 'Example friend group showing side-by-side AM / PM / N schedules',
    inviteCode: 'squad2027a',
    ownerId: 'local-user',
    createdAt: '2027-01-01T00:00:00.000Z',
    shareMySchedule: true,
    isDemo: true,
    members: [
      {
        userId: 'demo-alex',
        displayName: 'Alex Chan',
        color: '#0F766E',
        shareSchedule: true,
        isDemo: true,
        duties: DEMO_ALEX_DUTIES,
      },
      {
        userId: 'demo-chloe',
        displayName: 'Chloe Lam',
        color: '#C2410C',
        shareSchedule: true,
        isDemo: true,
        duties: DEMO_CHLOE_DUTIES,
      },
    ],
  },
  {
    id: 'demo-group-weekend',
    name: 'Dinner Crew (Sample)',
    description: 'Check who is off for dinner and hangouts',
    inviteCode: 'dinner2027',
    ownerId: 'local-user',
    createdAt: '2027-01-01T00:00:00.000Z',
    shareMySchedule: true,
    isDemo: true,
    members: [
      {
        userId: 'demo-alex',
        displayName: 'Alex Chan',
        color: '#0F766E',
        shareSchedule: true,
        isDemo: true,
        duties: DEMO_ALEX_DUTIES,
      },
    ],
  },
];
