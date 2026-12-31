import type { HolidayItem } from '../types';

/**
 * Official Hong Kong General Holidays for 2027 (excluding Sundays, which are
 * already highlighted by the Mon–Sun calendar). Source: GovHK 2027 gazette.
 * Note: Because the 2nd day of Lunar New Year falls on Sunday (7 Feb 2027),
 * the 4th day (Tuesday 9 Feb 2027) is designated in substitution.
 */
export const HK_HOLIDAYS_2027: HolidayItem[] = [
  { id: 'hk-2027-01-01', date: '2027-01-01', name: "New Year's Day", isOfficial: true },
  { id: 'hk-2027-02-06', date: '2027-02-06', name: 'Lunar New Year', isOfficial: true },
  { id: 'hk-2027-02-08', date: '2027-02-08', name: 'LNY Day 3', isOfficial: true },
  { id: 'hk-2027-02-09', date: '2027-02-09', name: 'LNY Day 4 (Sub.)', isOfficial: true },
  { id: 'hk-2027-03-26', date: '2027-03-26', name: 'Good Friday', isOfficial: true },
  { id: 'hk-2027-03-27', date: '2027-03-27', name: 'Day after Good Fri', isOfficial: true },
  { id: 'hk-2027-03-29', date: '2027-03-29', name: 'Easter Monday', isOfficial: true },
  { id: 'hk-2027-04-05', date: '2027-04-05', name: 'Ching Ming', isOfficial: true },
  { id: 'hk-2027-05-01', date: '2027-05-01', name: 'Labour Day', isOfficial: true },
  { id: 'hk-2027-05-13', date: '2027-05-13', name: "Buddha's Birthday", isOfficial: true },
  { id: 'hk-2027-06-09', date: '2027-06-09', name: 'Tuen Ng Festival', isOfficial: true },
  { id: 'hk-2027-07-01', date: '2027-07-01', name: 'HKSAR Est. Day', isOfficial: true },
  { id: 'hk-2027-09-16', date: '2027-09-16', name: 'Day after Mid-Autumn', isOfficial: true },
  { id: 'hk-2027-10-01', date: '2027-10-01', name: 'National Day', isOfficial: true },
  { id: 'hk-2027-10-08', date: '2027-10-08', name: 'Chung Yeung', isOfficial: true },
  { id: 'hk-2027-12-25', date: '2027-12-25', name: 'Christmas Day', isOfficial: true },
  { id: 'hk-2027-12-27', date: '2027-12-27', name: 'Boxing Day (Sub.)', isOfficial: true },
];
