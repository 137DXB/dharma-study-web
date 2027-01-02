// Zen Audio Engine v2: iPadOS/iOS Safari Bulletproof Web Audio + Smart Chinese SpeechSynthesis
window.ZenAudio = (function () {
  let ctx = null;
  let audioUnlocked = false;
  let soundEnabled = true;
  let speechRate = 1.0;
  let preferredVoice = null;
  let activeUtterance = null;
  let isSpeaking = false;
  let highlightTimer = null;

  // Detect iPadOS (including desktop-UA iPadOS reporting MacIntel) & iOS
  const isAppleTouch =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // Tiny silent WAV data URI to shift iPadOS Safari into Media Playback audio session
  const SILENT_WAV =
    'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  let silentEl = null;

  function configureAudioSession() {
    if ('audioSession' in navigator) {
      try {
        navigator.audioSession.type = 'playback';
      } catch (e) {}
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

  // Unlock iPadOS/iOS Web Audio synchronously on first touch/click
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
    if (isAppleTouch) {
      try {
        if (!silentEl) {
          silentEl = document.createElement('audio');
          silentEl.setAttribute('playsinline', '');
          silentEl.src = SILENT_WAV;
        }
        const p = silentEl.play();
        if (p && p.catch) p.catch(() => {});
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

  // Warm Tibetan singing bowl chime
  function playBowl(freq = 396, duration = 2.0) {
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

  // Gentle wooden-fish tap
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

  // Ascending pentatonic success chime
  function playSuccess() {
    if (!soundEnabled) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => playBowl(n, 1.1), i * 110);
    });
  }

  // Soft low wood knock for gentle hint
  function playHint() {
    playWoodfish(310);
    setTimeout(() => playWoodfish(260), 110);
  }

  function pickChineseVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const zhVoices = voices.filter((v) => /zh|cmn|chinese|普通话/i.test((v.lang || '') + ' ' + (v.name || '')));
    if (!zhVoices.length) return null;

    // On iPadOS/iOS, strongly prefer locally installed voices so Safari never falls silent
    const pool = isAppleTouch
      ? (zhVoices.filter((v) => v.localService).length ? zhVoices.filter((v) => v.localService) : zhVoices)
      : zhVoices;

    const priority = isAppleTouch
      ? ['Tingting', 'Ting-Ting', 'Li-mu', 'Yu-shu', 'Meijia', 'zh-CN', 'zh_CN', 'zh-TW']
      : ['Xiaoxiao', 'Yunxi', 'Google 普通话', 'Tingting', 'Microsoft', 'zh-CN'];

    for (const p of priority) {
      const hit = pool.find((v) => ((v.name || '') + ' ' + (v.lang || '')).includes(p));
      if (hit) return hit;
    }
    return pool[0];
  }

  if ('speechSynthesis' in window) {
    preferredVoice = pickChineseVoice();
    window.speechSynthesis.onvoiceschanged = () => {
      preferredVoice = pickChineseVoice();
    };
  }

  function clearHighlightTimer() {
    if (highlightTimer) {
      clearInterval(highlightTimer);
      highlightTimer = null;
    }
  }

  function stopSpeak() {
    clearHighlightTimer();
    if ('speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch (e) {}
    }
    activeUtterance = null;
    isSpeaking = false;
    document.querySelectorAll('.spoken-seg.speaking').forEach((el) => el.classList.remove('speaking'));
  }

  function createUtterance(text) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = speechRate;
    u.volume = 1.0;
    if (!preferredVoice) preferredVoice = pickChineseVoice();
    if (preferredVoice) u.voice = preferredVoice;
    return u;
  }

  // Speak an array of sentences with highlight callback; iPadOS-safe single-utterance mode
  function speakSegments(segments, onSegment, onEnd) {
    if (!('speechSynthesis' in window)) {
      alert('当前浏览器暂不支持语音合成，建议使用 Safari / Edge / Chrome 打开。');
      return;
    }
    unlockAudio();
    const wasActive = window.speechSynthesis.speaking || window.speechSynthesis.pending;
    stopSpeak();
    if (!segments || !segments.length) return;
    isSpeaking = true;

    function launch() {
      if (!isSpeaking) return;
      // On iPadOS/iOS, speak ONE combined utterance so Safari never drops segment 2+
      if (isAppleTouch) {
        const fullText = segments.join(' ');
        const u = createUtterance(fullText);
        activeUtterance = u;
        let segIdx = 0;
        if (onSegment) onSegment(0);

        // Estimate highlight pacing smoothly across segments on iPadOS
        const totalChars = Math.max(1, fullText.length);
        const approxTotalMs = (totalChars / (4.3 * speechRate)) * 1000;
        const startTime = Date.now();
        const cumLengths = [];
        let acc = 0;
        segments.forEach((s) => { acc += s.length + 1; cumLengths.push(acc); });

        clearHighlightTimer();
        highlightTimer = setInterval(() => {
          if (!isSpeaking) { clearHighlightTimer(); return; }
          const elapsed = Date.now() - startTime;
          const estChar = (elapsed / approxTotalMs) * totalChars;
          const nextIdx = cumLengths.findIndex((c) => estChar < c);
          if (nextIdx >= 0 && nextIdx !== segIdx) {
            segIdx = nextIdx;
            if (onSegment) onSegment(segIdx);
          }
        }, 250);

        u.onend = () => {
          clearHighlightTimer();
          isSpeaking = false;
          if (onEnd) onEnd();
        };
        u.onerror = () => {
          clearHighlightTimer();
          isSpeaking = false;
          if (onEnd) onEnd();
        };
        window.speechSynthesis.speak(u);
        try { window.speechSynthesis.resume(); } catch (e) {}
        return;
      }

      // Desktop browsers: precise per-segment chaining
      let idx = 0;
      function next() {
        if (!isSpeaking || idx >= segments.length) {
          isSpeaking = false;
          if (onEnd) onEnd();
          return;
        }
        if (onSegment) onSegment(idx);
        const u = createUtterance(segments[idx]);
        activeUtterance = u;
        u.onend = () => { idx += 1; next(); };
        u.onerror = () => { isSpeaking = false; if (onEnd) onEnd(); };
        window.speechSynthesis.speak(u);
      }
      next();
    }

    // Crucial iPadOS fix: if cancel() just ran, give Safari 60ms before speaking again;
    // if nothing was playing, call speak() synchronously inside the tap gesture!
    if (wasActive) {
      setTimeout(launch, 60);
    } else {
      launch();
    }
  }

  function speakText(text, onEnd) {
    if (isAppleTouch) {
      speakSegments([String(text)], null, onEnd);
      return;
    }
    const parts = String(text)
      .split(/(?<=[。！？；\n])/)
      .map((s) => s.trim())
      .filter(Boolean);
    speakSegments(parts.length ? parts : [text], null, onEnd);
  }

  function testAudio() {
    unlockAudio();
    playBowl(432, 1.5);
    speakText('声音正常，欢迎轻松学习入行论第九品智慧品！');
  }

  return {
    playBowl,
    playWoodfish,
    playSuccess,
    playHint,
    speakSegments,
    speakText,
    stopSpeak,
    testAudio,
    isAppleTouch: () => isAppleTouch,
    isSpeaking: () => isSpeaking,
    setSoundEnabled: (v) => { soundEnabled = !!v; },
    getSoundEnabled: () => soundEnabled,
    setRate: (r) => { speechRate = r; },
    getRate: () => speechRate
  };
})();
