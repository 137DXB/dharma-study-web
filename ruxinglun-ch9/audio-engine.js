// Zen Audio Engine: Pure Web Audio Synthesizer + Smart Chinese SpeechSynthesis Narrator
window.ZenAudio = (function () {
  let ctx = null;
  let soundEnabled = true;
  let speechRate = 1.0;
  let preferredVoice = null;
  let activeUtterance = null;
  let isSpeaking = false;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Warm Tibetan singing bowl chime
  function playBowl(freq = 396, duration = 2.0) {
    if (!soundEnabled) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const harmonics = [
      { mult: 1, gain: 0.16 },
      { mult: 2.756, gain: 0.06 },
      { mult: 5.404, gain: 0.025 }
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
      osc.stop(now + duration + 0.05);
    });
  }

  // Gentle wooden-fish tap
  function playWoodfish(pitch = 520) {
    if (!soundEnabled) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.65, now + 0.09);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.14);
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
    const zhVoices = voices.filter((v) => /zh|cmn|chinese/i.test(v.lang || v.name));
    if (!zhVoices.length) return null;
    // Prefer high-quality natural Mainland/Taiwan voices
    const priority = ['Xiaoxiao', 'Yunxi', 'Tingting', 'Ting-Ting', 'Meijia', 'Google 普通话', 'Microsoft', 'zh-CN'];
    for (const p of priority) {
      const hit = zhVoices.find((v) => (v.name + ' ' + v.lang).includes(p));
      if (hit) return hit;
    }
    return zhVoices[0];
  }

  if ('speechSynthesis' in window) {
    preferredVoice = pickChineseVoice();
    window.speechSynthesis.onvoiceschanged = () => {
      preferredVoice = pickChineseVoice();
    };
  }

  function stopSpeak() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    activeUtterance = null;
    isSpeaking = false;
    document.querySelectorAll('.spoken-seg.speaking').forEach((el) => el.classList.remove('speaking'));
  }

  // Speak an array of sentences with optional highlight callback
  function speakSegments(segments, onSegment, onEnd) {
    if (!('speechSynthesis' in window)) {
      alert('当前浏览器暂不支持语音合成，建议使用 Chrome / Edge / Safari 打开。');
      return;
    }
    stopSpeak();
    if (!segments || !segments.length) return;
    isSpeaking = true;
    let idx = 0;

    function next() {
      if (!isSpeaking || idx >= segments.length) {
        isSpeaking = false;
        if (onEnd) onEnd();
        return;
      }
      const text = segments[idx];
      if (onSegment) onSegment(idx);
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = speechRate;
      if (!preferredVoice) preferredVoice = pickChineseVoice();
      if (preferredVoice) u.voice = preferredVoice;
      u.onend = () => {
        idx += 1;
        next();
      };
      u.onerror = () => {
        isSpeaking = false;
        if (onEnd) onEnd();
      };
      activeUtterance = u;
      window.speechSynthesis.speak(u);
    }
    next();
  }

  function speakText(text, onEnd) {
    const parts = String(text)
      .split(/(?<=[。！？；\n])/)
      .map((s) => s.trim())
      .filter(Boolean);
    speakSegments(parts.length ? parts : [text], null, onEnd);
  }

  return {
    playBowl,
    playWoodfish,
    playSuccess,
    playHint,
    speakSegments,
    speakText,
    stopSpeak,
    isSpeaking: () => isSpeaking,
    setSoundEnabled: (v) => { soundEnabled = !!v; },
    getSoundEnabled: () => soundEnabled,
    setRate: (r) => { speechRate = r; },
    getRate: () => speechRate
  };
})();
