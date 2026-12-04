import { useEffect, useRef, useState } from 'react';
import { Pad, Icon, RecKey, Counter, SegMeter, Slide, HoldButton, Wear, PriorityKnob } from '../hw';
import { SummarySheet } from './SummarySheet';
import { PhotoTray } from './PhotoTray';
import { Markup } from './Markup';
import { openIdeas, useIdeas } from '../core/ideas';
import { useSettings } from '../core/settings';
import { useToast } from '../core/toast';
import { go } from '../core/route';
import { minutesOf, priorityOf, type Photo } from '../core/idea';
import { startRecognizer } from '../core/speech';
import { startLevel } from '../core/level';
import { createTalkClock, createPauseGate } from '../core/talkClock';
import { tidyIdea } from '../core/tidy';
import { sendIdea } from '../core/ideasRepo';
import { fitImage } from '../core/image';
import { buzz } from '../core/haptics';
import { hashOf } from './Tape';

const SPEECH_ERR: Record<string, string> = {
  'not-allowed': 'Microphone is blocked. In Chrome tap the lock icon → Permissions → Microphone → Allow.',
  'service-not-allowed': 'Chrome’s speech service is turned off. Check Google voice typing is enabled on the phone.',
  'audio-capture': 'Another app is using the microphone. Close it and press REC again.',
  'network': 'Speech-to-text needs a connection. Still listening; it picks up when you’re back online.',
  'language-not-supported': 'English (US) speech isn’t available on this phone.',
};

type Live = { stopRec(): void; stopLevel(): void; clock: ReturnType<typeof createTalkClock>; tick: ReturnType<typeof setInterval> };

/** The recorder: speaker, meter, minute counter, and a red REC key that latches down while it listens. */
export function Recorder({ id }: { id?: string }) {
  const ideas = useIdeas((s) => s.ideas);
  const store = useIdeas.getState;
  const toast = useToast((s) => s.show);
  const idea = id ? ideas.find((i) => i.id === id) : undefined;
  const openCount = openIdeas(ideas).length;

  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [level, setLevel] = useState(0);
  const [interim, setInterim] = useState('');
  const [summary, setSummary] = useState(false);
  const [nudge, setNudge] = useState(false);
  const nudgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [markup, setMarkup] = useState<{ src: string; orig: string; replace?: string } | null>(null);
  const live = useRef<Live | null>(null);
  const idRef = useRef(id);
  const file = useRef<HTMLInputElement>(null);

  /** The idea this screen writes to; a new one is made on first use so empty ideas never pile up. */
  const ensure = (): string => {
    if (idRef.current && store().ideas.some((i) => i.id === idRef.current)) return idRef.current;
    const i = store().create();
    idRef.current = i.id;
    go(`#rec/${i.id}`, true);
    return i.id;
  };

  const tidy = async (iid: string) => {
    const cur = store().ideas.find((i) => i.id === iid);
    if (!cur || !cur.transcript.trim()) return;
    const key = useSettings.getState().claudeKey;
    if (!key) { toast({ msg: 'Add a Claude key in Settings to tidy ideas', tone: 'bad' }); return; }
    store().update(iid, { tidy: 'pending' });
    const patch = await tidyIdea(cur, key);
    store().update(iid, patch);
  };

  const stop = (andTidy = true) => {
    const l = live.current; if (!l) return;
    live.current = null;
    clearInterval(l.tick); l.stopRec(); l.stopLevel();
    const iid = idRef.current;
    if (iid) store().addTalk(iid, l.clock.tick());
    setRecording(false); setPaused(false); setLevel(0); setInterim('');
    if (andTidy && iid) void tidy(iid);
  };

  const start = async () => {
    const iid = ensure();
    const clock = createTalkClock();
    const gate = createPauseGate();
    let pulse = 0; // used when the mic can't be shared with speech recognition
    let meter: { stop(): void } | null = null;
    // Only voice counts: recognised words, or the voice detector. Room noise never wakes the recorder.
    let voiceHeard = () => {};
    const voice = () => { voiceHeard(); clock.activity(); gate.wake(); setPaused(false); };
    const rec = startRecognizer({
      onFinal: (t) => { if (t) voice(); store().appendTranscript(iid, t); },
      onInterim: (t) => { if (t) { voice(); pulse = 1; } setInterim(t); },
      onActivity: () => { pulse = Math.max(pulse, 0.4); },
      onError: (r, fatal) => {
        if (fatal) { stop(); toast({ msg: SPEECH_ERR[r] ?? `Speech stopped (${r})`, tone: 'bad' }, 8000); }
        else toast({ msg: SPEECH_ERR[r] ?? `Speech hiccup (${r}), still listening`, tone: 'bad' }, 6000);
      },
    });
    if (!rec.ok) { toast({ msg: 'Speech needs Chrome on Android. You can still type in the summary.', tone: 'bad' }, 6000); return; }
    setRecording(true); buzz(20);
    let heard = false;
    const hear = voice;
    voiceHeard = () => { heard = true; };
    const startedAt = Date.now();
    const tick = setInterval(() => {
      if (!heard && Date.now() - startedAt > 8000) { heard = true; toast({ msg: 'Not hearing any words yet. Check that Chrome may use the microphone for this site (lock icon → Permissions), then try again.', tone: 'bad' }, 9000); }
      const ms = clock.tick(); if (ms) store().addTalk(iid, ms);
      if (gate.paused()) setPaused(true);
      if (!meter) { pulse *= 0.7; setLevel(pulse * (0.55 + Math.random() * 0.35)); }
    }, 120);
    live.current = { stopRec: rec.stop, stopLevel: () => meter?.stop(), clock, tick };
    // Android Chrome can't share the mic between speech recognition and a second stream: recognition goes deaf.
    // There the meter follows recognised speech instead, and only words count as voice.
    if (!/Android/i.test(navigator.userAgent)) meter = await startLevel((v) => setLevel(v), (on) => { if (on) hear(); });
    if (!live.current) meter?.stop(); // stopped while the mic was opening
  };

  useEffect(() => () => stop(false), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (id !== idRef.current) { stop(); idRef.current = id; } }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickPhoto = async (f: File | undefined) => {
    if (!f) return;
    try { const orig = await fitImage(f); setMarkup({ src: orig, orig }); }
    catch { toast({ msg: 'Couldn’t read that image', tone: 'bad' }); }
  };
  const keepPhoto = (marked: string) => {
    const m = markup!; setMarkup(null);
    const iid = ensure();
    const cur = store().ideas.find((i) => i.id === iid)!;
    const photos: Photo[] = m.replace ? cur.photos.map((p) => (p.id === m.replace ? { ...p, marked } : p)) : [...cur.photos, { id: `ph${Date.now().toString(36)}`, marked, orig: m.orig }];
    store().update(iid, { photos });
  };

  const send = async () => {
    if (live.current) stop(false);
    const settingsNow = useSettings.getState();
    if (!settingsNow.ghToken) { toast({ msg: 'Add a GitHub token in Settings first', tone: 'bad' }, 5000); return; }
    const iid = idRef.current; if (!iid) return;
    let cur = store().ideas.find((i) => i.id === iid); if (!cur) return;
    // Never turned the knob? Wiggle it first. Turn it, or hold Send again to keep where it is.
    if (!cur.prioritySet && !nudge) {
      setNudge(true); buzz(60);
      if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
      nudgeTimer.current = setTimeout(() => setNudge(false), 8000);
      return;
    }
    setNudge(false);
    store().update(iid, { prioritySet: true, send: { state: 'sending' } });
    cur = store().ideas.find((i) => i.id === iid)!;
    try {
      const { folder } = await sendIdea(cur, settingsNow.ideasRepo, settingsNow.ghToken);
      store().markSent(iid, folder);
      buzz(40);
      toast({ msg: `Sent “${cur.title || 'Untitled idea'}” to ${settingsNow.ideasRepo}`, tone: 'good' });
      go(openIdeas(store().ideas).length ? '#deck' : '#rec');
    } catch (e) {
      store().update(iid, { send: { state: 'failed', error: String((e as Error)?.message ?? e) } });
      toast({ msg: 'Couldn’t send. Check your signal and token, then hold Send again.', tone: 'bad' }, 6000);
    }
  };

  const hasWords = !!idea && (!!idea.transcript.trim() || !!idea.sections.summary.trim() || !!idea.title);
  const sending = idea?.send?.state === 'sending';
  const status = recording ? (paused ? 'paused · listening' : 'recording') : idea?.send?.state === 'failed' ? 'send failed' : sending ? 'sending…' : idea ? (idea.talkMs ? 'paused' : 'ready') : 'new idea · ready';

  return (
    <div className="screen rec">
      <div className="bar">
        <Pad label={`Deck, ${openCount} open`} onPress={() => go('#deck')}><Icon name="tape" />{openCount > 0 && <span className="badge">{openCount}</span>}</Pad>
        <div className="title">{idea?.title || 'New idea'}<small>{status}</small></div>
        <Pad label="Settings" onPress={() => go('#settings')}><Icon name="gear" /></Pad>
      </div>
      <div className="dev body-graphite">
        <Wear seed={idea ? hashOf(idea.id) % 97 : 3} />
        {summary
          ? <div className="face">{idea ? <SummarySheet idea={idea} onRetryTidy={() => void tidy(idea.id)} /> : <div className="paper"><p className="hint-hand">Press REC and talk it out.<br />The summary writes itself here.</p></div>}
              {idea && <PhotoTray photos={idea.photos} onOpen={(p) => setMarkup({ src: p.marked, orig: p.orig, replace: p.id })} onRemove={(p) => store().update(idea.id, { photos: idea.photos.filter((x) => x.id !== p.id) })} />}
            </div>
          : <div className="spk body-taupe"><div className="grille">{interim && <span className="interim">{interim}</span>}</div></div>}
        <div className="panel body-taupe">
          <PriorityKnob value={idea ? priorityOf(idea) : 'secondary'} onChange={(p) => { setNudge(false); store().update(ensure(), { priority: p, prioritySet: true }); }} nudge={nudge} />
          <SegMeter level={level} />
          <span className="ctl"><Counter value={minutesOf(idea ?? { talkMs: 0 })} label={`${minutesOf(idea ?? { talkMs: 0 })} minutes talked`} /><span className="cap dark">min</span></span>
        </div>
        {!summary && (
          <div className="recwrap">
            <div className="tallywrap">
              <span className={`tally ${recording ? (paused ? 'paused' : 'on') : ''}`}><span className={`lamp ${recording ? (paused ? 'amber pulse' : 'red') : ''}`} />{recording ? (paused ? 'PAUSED · SPEAK TO RESUME' : 'REC · LATCHED') : 'REC'}</span>
              <RecKey down={recording} paused={paused} onToggle={() => (live.current ? stop() : void start())} label={recording ? 'Record (on, press to stop)' : 'Record'} />
            </div>
          </div>
        )}
        <div className="bot">
          <Slide on={summary} onToggle={setSummary} label="Show summary" caption="summary" />
          <span className="ctl">
            <Pad label="Add photo" onPress={() => file.current?.click()}><Icon name="camera" />{idea && idea.photos.length > 0 && <span className="badge">{idea.photos.length}</span>}</Pad>
            <span className="cap">photo</span>
          </span>
          <span className={`sendwrap ${nudge ? 'ask' : ''}`}>
            {idea?.send?.state === 'failed' && <span className="lamp red" aria-label="Last send failed" />}
            <HoldButton label="Send to GitHub" disabled={!hasWords || sending || idea?.tidy === 'pending'} onConfirm={() => void send()}
              caption={sending ? 'sending' : idea?.tidy === 'pending' ? 'tidying' : 'hold · send'}><Icon name="send" /></HoldButton>
          </span>
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {markup && <Markup src={markup.src} onCancel={() => setMarkup(null)} onDone={keepPhoto} />}
    </div>
  );
}
