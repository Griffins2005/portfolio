type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

export type RoomSound = {
  ctx: AudioContext;
  setRain: (on: boolean, level: number) => void;
  wind: (level: number) => void;
  ring: () => void;
  stopRing: () => void;
  blip: () => void;
  intro: () => void;
  /** Fade the intro music out over this many seconds (default 2.5). */
  stopIntro: (seconds?: number) => void;
};

export function createSound(): RoomSound | null {
  const AudioCtx = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 680;
  const rain = ctx.createGain();
  rain.gain.value = 0;
  source.connect(filter).connect(rain).connect(ctx.destination);
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 380;
  windFilter.Q.value = 0.45;
  const wind = ctx.createGain();
  wind.gain.value = 0;
  source.connect(windFilter).connect(wind).connect(ctx.destination);
  source.start();

  // "Numinous Shine", Kevin MacLeod (incompetech.com), CC BY 4.0: the opening 20 s, faded at the end.
  const music = new Audio("/room/audio/numinous-shine.mp3");
  music.preload = "auto";
  let fade = 0;
  let ringOn = false;
  let ringTimer = 0;

  function ringPulse() {
    if (!ringOn) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(466, now);
    osc.frequency.setValueAtTime(587, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.02, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
    ringTimer = window.setTimeout(ringPulse, 1400);
  }

  return {
    ctx,
    setRain(on, level) {
      const next = on ? Math.max(0, Math.min(0.06, level * 0.05)) : 0;
      rain.gain.setTargetAtTime(next, ctx.currentTime, 0.12);
    },
    wind(level) {
      const next = Math.max(0, Math.min(0.04, level));
      wind.gain.setTargetAtTime(next, ctx.currentTime, 0.4);
    },
    ring() {
      if (ringOn) return;
      if (ctx.state === "suspended") void ctx.resume();
      ringOn = true;
      ringPulse();
    },
    stopRing() {
      ringOn = false;
      window.clearTimeout(ringTimer);
    },
    blip() {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 490;
      gain.gain.setValueAtTime(0.012, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    },
    intro() {
      window.clearInterval(fade);
      music.currentTime = 0;
      music.volume = 0.5;
      void music.play().catch(() => {
        /* no audio without a gesture; the film runs silent */
      });
    },
    stopIntro(seconds = 2.5) {
      window.clearInterval(fade);
      if (music.paused) return;
      const from = music.volume;
      const start = performance.now();
      fade = window.setInterval(() => {
        const t = Math.min(1, (performance.now() - start) / (seconds * 1000));
        music.volume = from * (1 - t);
        if (t >= 1) {
          window.clearInterval(fade);
          music.pause();
        }
      }, 50);
    },
  };
}
