'use client';

/**
 * Settings: four calm groups (Study, Display, Reminders and feedback, About).
 * Every control that used to live inline on Profile is here, nothing was dropped.
 */

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Capacitor } from '@capacitor/core';
import {
  CalendarDays, Layers, Moon, Type, Accessibility, Bell, BellOff, Mail, Volume2, Vibrate, Globe,
} from 'lucide-react';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useLexiAccessibility } from '@/hooks/useLexiAccessibility';
import { readReminderEnabled, writeReminderEnabled, rescheduleFromCache, cancelReminders } from '@/lib/vocab/local-reminders';
import LivingFlashcard, { type LivingCardWord } from '@/components/vocab/LivingFlashcard';
import { CardStyleChips } from '@/components/vocab/onboarding/ui';
import type { CardPrefs } from '@/lib/vocab/card-prefs';
import { lxFs } from '@/lib/vocab/ui';
import { riseIn, useLxReducedMotion } from '@/lib/vocab/motion';
import type { ProfileData } from '../profile-data';
import {
  SANS, SERIF, pageFrame, fmtDeadline, daysUntil,
  SubHeader, RowGroup, NavRow, ControlRow, Switch, BottomSheet, sheetButton,
} from '../me-ui';

async function patchProfile(body: Record<string, unknown>): Promise<boolean> {
  const res = await fetch('/api/vocab/profile', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return res.ok;
}

export default function SettingsScreen({ data }: { data: ProfileData }) {
  const reduced = useLxReducedMotion();
  const fb = useVocabFeedback();
  const accessibility = useLexiAccessibility();

  // ── Study deadline ──────────────────────────────────────────────────────────
  const [deadline, setDeadline]       = useState<string | null>(data.deadline);
  const [, setDailyTarget] = useState<number>(data.dailyTarget);
  const [sheetOpen, setSheetOpen]     = useState(false);
  const [saving, setSaving]           = useState(false);
  const [pickerDate, setPickerDate]   = useState<string>(() => {
    if (data.deadline) return new Date(data.deadline).toISOString().split('T')[0]!;
    const d = new Date();
    d.setDate(d.getDate() + 60);
    return d.toISOString().split('T')[0]!;
  });

  const remaining = Math.max(0, data.levelStats.total - data.levelStats.mastered);
  const targetFor = (iso: string) => Math.max(1, Math.ceil(remaining / Math.max(1, daysUntil(iso))));

  const saveDeadline = async () => {
    if (!pickerDate) return;
    setSaving(true);
    try {
      const iso = new Date(pickerDate + 'T00:00:00.000Z').toISOString();
      if (await patchProfile({ deadline: iso, recalculateDailyTarget: true })) {
        setDeadline(iso);
        setDailyTarget(targetFor(iso));
        setSheetOpen(false);
      }
    } finally { setSaving(false); }
  };

  const clearDeadline = async () => {
    setSaving(true);
    try {
      if (await patchProfile({ deadline: null })) {
        setDeadline(null);
        setDailyTarget(data.dailyTarget);
        setSheetOpen(false);
      }
    } finally { setSaving(false); }
  };

  const deadlineSub = deadline
    ? (() => {
        const d = daysUntil(deadline);
        const when = d > 0 ? `${d} days left` : d === 0 ? 'Due today' : `${Math.abs(d)} days past`;
        return `${fmtDeadline(deadline)} · ${when}`;
      })()
    : 'Not set';

  // ── Card style ──────────────────────────────────────────────────────────────
  const [cardOpen, setCardOpen] = useState(false);

  // ── Theme ───────────────────────────────────────────────────────────────────
  // Server and first client render agree (dark); the stored choice is read after mount.
  const [isDark, setIsDark] = useState(true);
  useEffect(() => { setIsDark(localStorage.getItem('lx-theme') !== 'light'); }, []);
  const toggleTheme = useCallback((dark: boolean) => {
    setIsDark(dark);
    localStorage.setItem('lx-theme', dark ? 'dark' : 'light');
    document.documentElement.classList.toggle('lx-light', !dark);
  }, []);

  // ── Push, local reminder, email ─────────────────────────────────────────────
  const {
    isSupported: notifSupported, isSubscribed: pushOn, permission: notifPermission,
    isLoading: notifLoading, subscribe, unsubscribe,
  } = usePushNotifications(data.notificationsEnabled);
  const pushBlocked = !notifSupported || notifPermission === 'unsupported' || notifPermission === 'denied';

  const isNative = Capacitor.isNativePlatform();
  const [dailyReminder, setDailyReminder] = useState(() => readReminderEnabled());
  const toggleDailyReminder = useCallback((next: boolean) => {
    setDailyReminder(next);
    writeReminderEnabled(next);
    if (next) void rescheduleFromCache(); else void cancelReminders();
  }, []);

  const [emailOn, setEmailOn] = useState(data.emailSummaryEnabled);
  const toggleEmail = useCallback(async (next: boolean) => {
    setEmailOn(next);
    await patchProfile({ emailSummaryEnabled: next });
  }, []);

  return (
    <div className={pageFrame}>
      <SubHeader title="Settings" />

      <motion.div {...riseIn(reduced)}>
        {/* ══ Study ═══════════════════════════════════════════════════════ */}
        <RowGroup label="Study">
          <NavRow first icon={CalendarDays} label="Study deadline" sub={deadlineSub} onClick={() => { fb.play('tap'); setSheetOpen(true); }} />
          {data.cardPreviewWord && (
            <NavRow
              icon={Layers} label="Card style" sub="Choose what each flashcard shows"
              onClick={() => { fb.play('tap'); setCardOpen(o => !o); }}
            />
          )}
        </RowGroup>

        {data.cardPreviewWord && cardOpen && (
          <motion.div {...riseIn(reduced)} style={{ margin: '-12px 0 28px' }}>
            <CardStylePanel word={data.cardPreviewWord} initial={data.cardPrefs} />
          </motion.div>
        )}

        {/* ══ Display ═════════════════════════════════════════════════════ */}
        <RowGroup label="Display">
          <ControlRow first icon={Moon} label="Dark mode">
            <Switch on={isDark} onChange={toggleTheme} label="Dark mode" />
          </ControlRow>
          <ControlRow icon={Type} label="Larger text" sub="Bigger interface text, layouts adapt">
            <Switch on={accessibility.largeText} onChange={accessibility.setLargeText} label="Larger text" />
          </ControlRow>
          <ControlRow icon={Accessibility} label="Reduce motion" sub="Calm fades instead of flips and sweeps">
            <Switch on={accessibility.reduceMotion} onChange={accessibility.setReduceMotion} label="Reduce motion" />
          </ControlRow>
        </RowGroup>

        {/* ══ Reminders and feedback ══════════════════════════════════════ */}
        <RowGroup label="Reminders and feedback">
          <ControlRow
            first icon={pushOn ? Bell : BellOff} label="Push notifications"
            sub={
              !notifSupported || notifPermission === 'unsupported' ? 'Not supported on this device'
              : notifPermission === 'denied' ? 'Blocked. Allow notifications in your browser settings.'
              : notifLoading ? 'Updating…'
              : 'Study reminders and streak alerts'
            }
          >
            <Switch
              on={pushOn && !pushBlocked}
              onChange={next => { void (next ? subscribe() : unsubscribe()); }}
              disabled={pushBlocked || notifLoading}
              label="Push notifications"
            />
          </ControlRow>
          {isNative && (
            <ControlRow icon={Bell} label="Daily reminder" sub="A nudge at 19:30 to keep your streak">
              <Switch on={dailyReminder} onChange={toggleDailyReminder} label="Daily reminder" />
            </ControlRow>
          )}
          <ControlRow icon={Mail} label="Weekly summary email" sub="Progress, streaks and badges">
            <Switch on={emailOn} onChange={toggleEmail} label="Weekly summary email" />
          </ControlRow>
          <ControlRow icon={Volume2} label="Sound effects">
            <Switch on={fb.soundEnabled} onChange={next => { fb.setSoundEnabled(next); if (next) fb.play('tap'); }} label="Sound effects" />
          </ControlRow>
          <ControlRow icon={Vibrate} label="Haptic feedback">
            <Switch on={fb.hapticsEnabled} onChange={next => { fb.setHapticsEnabled(next); fb.play('tap'); }} label="Haptic feedback" />
          </ControlRow>
        </RowGroup>

        {/* ══ About ═══════════════════════════════════════════════════════ */}
        <RowGroup label="About">
          <NavRow first icon={Globe} label="VH Website" sub="Back to the main site" onClick={() => { window.location.href = '/'; }} />
        </RowGroup>
      </motion.div>

      {/* ══ Deadline sheet ══════════════════════════════════════════════════ */}
      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} label="Study deadline">
        <h2 style={{ margin: '0 0 4px', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: lxFs('var(--lx-fs-heading)'), color: 'var(--color-lx-text-primary)' }}>
          Study deadline
        </h2>
        <p style={{ margin: '0 0 18px', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), lineHeight: 1.5, color: 'var(--color-lx-text-muted)' }}>
          We set your daily word target from this date.
        </p>
        <label htmlFor="lx-deadline" style={{ display: 'block', marginBottom: 8, fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-lx-text-muted)' }}>
          Date
        </label>
        <input
          id="lx-deadline" type="date" value={pickerDate}
          min={new Date().toISOString().split('T')[0]}
          onChange={e => setPickerDate(e.target.value)}
          style={{
            width: '100%', boxSizing: 'border-box', minHeight: 48, padding: '0 14px', borderRadius: 12, outline: 'none',
            fontFamily: SANS, fontSize: 16, color: 'var(--form-input-text)', background: 'var(--form-field-bg)',
            border: '1px solid var(--form-border)',
          }}
        />
        {pickerDate && (
          <p style={{ margin: '12px 0 0', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-secondary)' }}>
            About <strong style={{ color: 'var(--color-lx-text-primary)' }}>{targetFor(pickerDate + 'T00:00:00.000Z')}</strong> words a day.
          </p>
        )}
        <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
          <button type="button" className="lx-press" onClick={() => setSheetOpen(false)}
            style={{ ...sheetButton, background: 'var(--color-lx-elevated)', color: 'var(--color-lx-text-primary)', border: '1px solid var(--color-lx-border)' }}>
            Cancel
          </button>
          <button type="button" className="lx-press" onClick={saveDeadline} disabled={!pickerDate || saving}
            style={{ ...sheetButton, background: 'var(--color-lx-action)', color: 'var(--color-lx-on-action)', border: 'none', opacity: saving ? 0.6 : 1 }}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
        {deadline && (
          <button type="button" className="lx-press" onClick={clearDeadline} disabled={saving}
            style={{ display: 'block', width: '100%', minHeight: 44, marginTop: 8, background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 600, color: 'var(--color-lx-text-muted)' }}>
            Remove deadline
          </button>
        )}
      </BottomSheet>
    </div>
  );
}

/* ─── Card style: edited on the card itself, never as a list of switches ─── */

function CardStylePanel({ word, initial }: { word: LivingCardWord; initial: CardPrefs }) {
  const reduce = useLxReducedMotion();
  const [prefs, setPrefs]     = useState(initial);
  const [flipped, setFlipped] = useState(true);
  const [error, setError]     = useState('');

  async function apply(next: CardPrefs) {
    setPrefs(next);
    setError('');
    try {
      if (!(await patchProfile({ cardPrefs: next }))) throw new Error();
    } catch {
      setPrefs(prefs);
      setError('That change did not save. Try again.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ position: 'relative', width: '100%', minHeight: 'min(52vh, 380px)', display: 'flex' }}>
        <LivingFlashcard
          word={word} prefs={prefs} isFlipped={flipped}
          onFlip={() => setFlipped(true)} onFlipBack={() => setFlipped(false)} reduce={reduce}
        />
      </div>
      <CardStyleChips prefs={prefs} setPrefs={apply} />
      {error && (
        <p role="alert" style={{ margin: 0, fontFamily: SANS, fontSize: lxFs('var(--lx-fs-caption)'), color: 'var(--color-lx-danger)' }}>
          {error}
        </p>
      )}
    </div>
  );
}
