import { describe, it, expect } from 'vitest';
import {
  normalizeTimeZone, isValidTimeZone, userDayString, userDayStart, userYesterdayStart, userWeekStart, userHour, userOffsetSeconds,
} from '../../time/user-time';
import { dhakaDayString, dhakaDayStart, dhakaWeekStart, dhakaHour, dhakaYesterdayStart } from '../dhaka-time';

describe('user-time defaults to Asia/Dhaka (behaviour unchanged for NULL)', () => {
  const samples = ['2026-04-22T12:00:00Z', '2026-04-22T18:30:00Z', '2026-12-31T23:59:59Z', '2027-01-01T00:00:00Z', '2026-03-01T05:59:00Z'];
  it('matches dhaka-time for every helper', () => {
    for (const s of samples) {
      const d = new Date(s);
      expect(userDayString(d, null)).toBe(dhakaDayString(d));
      expect(userDayStart(d, undefined).getTime()).toBe(dhakaDayStart(d).getTime());
      expect(userYesterdayStart(d, null).getTime()).toBe(dhakaYesterdayStart(d).getTime());
      expect(userWeekStart(d, null).getTime()).toBe(dhakaWeekStart(d).getTime());
      expect(userHour(d, null)).toBe(dhakaHour(d));
    }
  });
});

describe('other zones', () => {
  it('validates and normalises zones', () => {
    expect(normalizeTimeZone('Not/AZone')).toBe('Asia/Dhaka');
    expect(normalizeTimeZone('Europe/London')).toBe('Europe/London');
    expect(isValidTimeZone('America/New_York')).toBe(true);
    expect(isValidTimeZone('nope')).toBe(false);
    expect(isValidTimeZone(5)).toBe(false);
  });
  it('flips the calendar day at local midnight', () => {
    // 2026-12-09T04:30Z is 23:30 in New York (UTC-5) on the 8th, and 10:30 on the 9th in Dhaka.
    const d = new Date('2026-12-09T04:30:00Z');
    expect(userDayString(d, 'America/New_York')).toBe('2026-12-08');
    expect(userDayString(d, 'Asia/Dhaka')).toBe('2026-12-09');
    expect(userDayStart(d, 'America/New_York').toISOString()).toBe('2026-12-08T05:00:00.000Z');
  });
  it('handles DST (London summer = UTC+1)', () => {
    const d = new Date('2026-07-15T12:00:00Z');
    expect(userDayStart(d, 'Europe/London').toISOString()).toBe('2026-07-14T23:00:00.000Z');
    expect(userHour(d, 'Europe/London')).toBe(13);
  });
  it('week starts on Monday in local time', () => {
    // Wed 2026-12-09 in London -> Mon 2026-12-07 00:00 GMT
    expect(userWeekStart(new Date('2026-12-09T10:00:00Z'), 'Europe/London').toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });
});

describe("userOffsetSeconds", () => {
  it("Dhaka is +6h, New York follows DST, null means Dhaka", () => {
    expect(userOffsetSeconds(new Date("2026-06-01T00:00:00Z"), null)).toBe(6 * 3600);
    expect(userOffsetSeconds(new Date("2026-06-01T00:00:00Z"), "America/New_York")).toBe(-4 * 3600);
    expect(userOffsetSeconds(new Date("2026-12-01T00:00:00Z"), "America/New_York")).toBe(-5 * 3600);
  });
});
