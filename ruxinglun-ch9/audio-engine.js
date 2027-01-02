// Zen Audio Engine v3: Studio Gemini MP3 Player (100% iPad/iOS/PC compatible) + Web Audio Zen Chimes
window.ZenAudio = (function () {
  let ctx = null;
  let audioUnlocked = false;
  let soundEnabled = true;
  let speechRate = 1.0;
  let isPlayingVoice = false;

  // Single persistent HTML5 Audio element — rock-solid on iPadOS/iOS Safari
  const player = new Audio();
  player.preload = 'auto';
  player.setAttribute('playsinline', '');

  let onSegCallback = null;
  let onEndCallback = null;
  let segCumRatios = [];

  function configureAudioSession() {
    if ('audioSession' in navigator) {
      try { navigator.audioSession.type = 'playback'; } catch (e) {}
    }
  }

  function ensureCtx() {
    configureAudioSession();
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    configureAudioSession();
    const c = ensureCtx();
    if (c) {
      try {
        const buf = c.createBuffer(1, 1, 22050);
        const src = c.createBufferSource();
        src.buffer = buf;
        src.connect(c.destination);
        src.start(0);
      } catch (e) {}
    }
    audioUnlocked = true;
  }

  ['touchstart', 'pointerdown', 'click'].forEach((evt) => {
    window.addEventListener(evt, unlockAudio, { passive: true, once: true });
  });

  function withRunningCtx(fn) {
    if (!soundEnabled) return;
    unlockAudio();
    const c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().then(() => fn(c)).catch(() => {});
    } else {
      fn(c);
    }
  }

  function playBowl(freq = 396, duration = 1.8) {
    withRunningCtx((c) => {
      const now = c.currentTime;
      const harmonics = [
        { mult: 1, gain: 0.22 },
        { mult: 2.756, gain: 0.08 },
        { mult: 5.404, gain: 0.03 }
      ];
      harmonics.forEach((h) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * h.mult, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(h.gain, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + duration + 0.06);
      });
    });
  }

  function playWoodfish(pitch = 520) {
    withRunningCtx((c) => {
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.65, now + 0.09);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.24, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  function playSuccess() {
    if (!soundEnabled) return;
    [523.25, 659.25, 783.99].forEach((n, i) => {
      setTimeout(() => playBowl(n, 1.1), i * 110);
    });
  }

  function playHint() {
    playWoodfish(310);
    setTimeout(() => playWoodfish(260), 110);
  }

  // Sync highlighted transcript sentence with MP3 playback progress
  player.addEventListener('timeupdate', () => {
    if (!isPlayingVoice || !onSegCallback || !segCumRatios.length || !player.duration) return;
    const ratio = player.currentTime / player.duration;
    let idx = segCumRatios.findIndex((r) => ratio < r);
    if (idx < 0) idx = segCumRatios.length - 1;
    onSegCallback(idx);
  });

  player.addEventListener('ended', () => {
    isPlayingVoice = false;
    document.querySelectorAll('.spoken-seg.speaking').forEach((el) => el.classList.remove('speaking'));
    if (onEndCallback) onEndCallback();
  });

  function stopSpeak() {
    isPlayingVoice = false;
    onSegCallback = null;
    onEndCallback = null;
    segCumRatios = [];
    try {
      player.pause();
      player.currentTime = 0;
    } catch (e) {}
    if ('speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch (e) {}
    }
    document.querySelectorAll('.spoken-seg.speaking').forEach((el) => el.classList.remove('speaking'));
  }

  // Primary method: Play pre-generated studio-quality Gemini MP3 clip
  function playClip(clipId, segments, onSegment, onEnd) {
    unlockAudio();
    stopSpeak();
    isPlayingVoice = true;
    onSegCallback = onSegment || null;
    onEndCallback = onEnd || null;

    if (segments && segments.length) {
      const total = segments.reduce((s, x) => s + x.length, 0) || 1;
      let acc = 0;
      segCumRatios = segments.map((x) => {
        acc += x.length;
        return acc / total;
      });
      if (onSegCallback) onSegCallback(0);
    } else {
      segCumRatios = [];
    }

    player.src = `./audio/${clipId}.mp3?v=3`;
    player.playbackRate = speechRate;
    const p = player.play();
    if (p && p.catch) {
      p.catch(() => {
        // Fallback to browser TTS if MP3 fails
        if (segments && segments.length) fallbackSpeak(segments.join(' '));
      });
    }
  }

  function fallbackSpeak(text) {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = 'zh-CN';
    u.rate = speechRate;
    window.speechSynthesis.speak(u);
  }

  function testAudio() {
    playBowl(432, 1.3);
    playClip('test');
  }

  return {
    playBowl,
    playWoodfish,
    playSuccess,
    playHint,
    playClip,
    speakText: (text) => fallbackSpeak(text),
    stopSpeak,
    testAudio,
    isSpeaking: () => isPlayingVoice,
    setSoundEnabled: (v) => { soundEnabled = !!v; },
    getSoundEnabled: () => soundEnabled,
    setRate: (r) => {
      speechRate = r;
      try { player.playbackRate = r; } catch (e) {}
    },
    getRate: () => speechRate
  };
})();
