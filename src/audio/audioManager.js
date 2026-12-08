export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.isEnabled = true;
    this.isPlayingMusic = false;
    this.useCustomMp3 = false;
    this.mp3Audio = null;
    this.schedulerTimer = null;
    this.stepIndex = 0;
    this.isDucked = false;
    this.voFallbackTimer = null;
    this.preferredVoice = null;
    this.initSpeechVoices();

    this.N = {
      G3: 196.0, A3: 220.0,
      C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0,
      C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0
    };

    this.sulingMelody = [
      'E5', null, 'G5', 'E5', 'D5', null, 'C5', null,
      'D5', 'E5', 'G5', null, 'E5', 'D5', 'C5', null,
      'A4', null, 'C5', 'D5', 'E5', null, 'G5', 'E5',
      'D5', 'C5', 'A4', null, 'G4', null, 'C5', null,
      'G5', null, 'A5', 'G5', 'E5', null, 'D5', 'E5',
      'G5', 'E5', 'D5', 'C5', 'D5', null, null, null,
      'E5', 'D5', 'C5', 'A4', 'C5', 'D5', 'E5', null,
      'D5', 'C5', 'A4', 'G4', 'C5', null, null, null
    ];

    this.kecapiPattern = [
      'C4', 'G4', 'E4', 'G4', 'A3', 'E4', 'C4', 'E4',
      'D4', 'A4', 'G4', 'A4', 'C4', 'G4', 'E4', 'G4',
      'A3', 'E4', 'C4', 'E4', 'G3', 'D4', 'C4', 'D4',
      'A3', 'E4', 'G4', 'E4', 'C4', 'G4', 'E4', 'C4'
    ];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isEnabled ? 0.72 : 0.0;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.48;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.75;
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  async startBacksound() {
    this.ensureContext();
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;

    try {
      const res = await fetch('/audio/bugis_backsound.mp3', { method: 'HEAD' });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && (ct.includes('audio') || ct.includes('octet-stream'))) {
        this.useCustomMp3 = true;
        this.mp3Audio = new Audio('/audio/bugis_backsound.mp3');
        this.mp3Audio.loop = true;
        this.mp3Audio.volume = this.isEnabled ? 0.42 : 0.0;
        await this.mp3Audio.play();
        return;
      }
    } catch (_) {
    }

    this.startProceduralBugisMusic();
  }

  startProceduralBugisMusic() {
    if (this.schedulerTimer) return;
    const stepMs = 340;

    const tick = () => {
      if (!this.isPlayingMusic || !this.ctx || !this.isEnabled) return;
      const now = this.ctx.currentTime + 0.02;

      const idxM = this.stepIndex % this.sulingMelody.length;
      const idxK = this.stepIndex % this.kecapiPattern.length;

      const kNote = this.kecapiPattern[idxK];
      if (kNote && this.N[kNote]) {
        const accent = this.stepIndex % 4 === 0 ? 0.16 : 0.095;
        this.playKecapiPluck(this.N[kNote], now, accent, 1.35);
      }

      const sNote = this.sulingMelody[idxM];
      if (sNote && this.N[sNote]) {
        this.playSulingNote(this.N[sNote], now, 0.11, 0.62);
      }

      const beat = this.stepIndex % 8;
      if (beat === 0 || beat === 3) {
        this.playGendangHit(now, 96, 0.12);
      } else if (beat === 4 || beat === 6) {
        this.playGendangHit(now, 152, 0.075);
      }

      this.stepIndex++;
    };

    tick();
    this.schedulerTimer = setInterval(tick, stepMs);
  }

  playKecapiPluck(freq, startTime, volume = 0.14, duration = 1.2) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, startTime);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, startTime + duration * 0.8);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const hGain = this.ctx.createGain();
    hGain.gain.value = 0.25;

    osc.connect(filter);
    osc2.connect(hGain);
    hGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration + 0.05);
  }

  playSulingNote(freq, startTime, volume = 0.10, duration = 0.65) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const vibOsc = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    vibOsc.frequency.setValueAtTime(5.2, startTime);
    vibGain.gain.setValueAtTime(3.2, startTime);
    vibOsc.connect(vibGain);
    vibGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.09);
    gain.gain.setValueAtTime(volume * 0.85, startTime + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    vibOsc.start(startTime);
    osc.stop(startTime + duration + 0.05);
    vibOsc.stop(startTime + duration + 0.05);
  }

  playGendangHit(startTime, baseFreq = 100, volume = 0.10) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 1.35, startTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, startTime + 0.16);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.19);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + 0.22);
  }

  toggleAudio() {
    this.ensureContext();
    this.isEnabled = !this.isEnabled;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.isEnabled ? 0.72 : 0.0,
        this.ctx.currentTime,
        0.08
      );
    }
    if (this.mp3Audio) {
      this.mp3Audio.volume = this.isEnabled ? (this.isDucked ? 0.14 : 0.42) : 0.0;
    }
    if (!this.isEnabled) this.stopVoiceOver();
    if (this.isEnabled && !this.isPlayingMusic) {
      this.startBacksound();
    }
    return this.isEnabled;
  }

  playSfxTone(freq, delay, duration, type = 'triangle', volume = 0.20) {
    if (!this.isEnabled) return;
    this.ensureContext();
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.04);
  }

  playItemCollect() {
    this.playSfxTone(523.25, 0.0, 0.28, 'triangle', 0.22);
    this.playSfxTone(659.25, 0.08, 0.32, 'triangle', 0.20);
    this.playSfxTone(783.99, 0.16, 0.42, 'sine', 0.18);
  }

  playDoorUnlock() {
    this.playSfxTone(220.0, 0.0, 0.30, 'triangle', 0.22);
    this.playSfxTone(329.63, 0.10, 0.34, 'triangle', 0.22);
    this.playSfxTone(440.0, 0.20, 0.45, 'sine', 0.20);
  }

  playSideQuestComplete() {
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playSfxTone(f, idx * 0.09, 0.55, 'triangle', 0.22);
      this.playSfxTone(f * 0.5, idx * 0.09, 0.50, 'sine', 0.10);
    });
  }

  playMainQuestComplete() {
    const melody = [
      [523.25, 0.00, 0.35],
      [659.25, 0.14, 0.35],
      [783.99, 0.28, 0.40],
      [880.00, 0.42, 0.40],
      [1046.5, 0.58, 1.15]
    ];
    melody.forEach(([f, d, dur]) => {
      this.playSfxTone(f, d, dur, 'triangle', 0.26);
      this.playSfxTone(f * 0.5, d, dur, 'sine', 0.14);
    });
    this.playSfxTone(523.25, 0.58, 1.25, 'sine', 0.16);
    this.playSfxTone(659.25, 0.58, 1.25, 'sine', 0.14);
    this.playSfxTone(783.99, 0.58, 1.25, 'sine', 0.14);
  }

  initSpeechVoices() {
    this.voAudioEl = null;
    this.currentUtterance = null;
    this.hasIndonesianVoice = false;
    this.voCancelled = false;
    this.voActive = false;
    this.voWatchdog = null;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      const idVoices = voices.filter(
        (v) => /^id\b|id[-_]id/i.test(v.lang) || /indonesia/i.test(v.name)
      );

      this.preferredVoice =
        idVoices.find((v) => /gadis|ardi|natural|online|google/i.test(v.name)) ||
        idVoices.find((v) => /damayanti|andika/i.test(v.name)) ||
        idVoices[0] ||
        null;

      this.hasIndonesianVoice = Boolean(this.preferredVoice);
    };

    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  setMusicDucking(duck) {
    this.isDucked = duck;
    if (this.ctx && this.musicGain) {
      const target = duck ? 0.14 : 0.48;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
    if (this.mp3Audio && this.isEnabled) {
      this.mp3Audio.volume = duck ? 0.12 : 0.42;
    }
  }

  isVoiceOverPlaying() {
    if (this.voCancelled || !this.voActive) return false;
    if (this.voAudioEl) {
      return !this.voAudioEl.paused && !this.voAudioEl.ended;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      return window.speechSynthesis.speaking || window.speechSynthesis.pending;
    }
    return false;
  }

  async speakVoiceOver(sceneNumber, text, onComplete, onStatus = null) {
    this.stopVoiceOver();
    this.voCancelled = false;
    this.voActive = true;

    const words = text.trim().split(/\s+/).length;
    const estimatedMs = Math.max(5500, Math.round(words * 490 + 2000));
    let finished = false;
    const finishOnce = () => {
      if (finished || this.voCancelled) return;
      finished = true;
      this.voActive = false;
      clearTimeout(this.voFallbackTimer);
      clearInterval(this.voWatchdog);
      this.voWatchdog = null;
      this.currentUtterance = null;
      if (onComplete) onComplete();
    };

    if (!this.isEnabled) {
      this.voActive = false;
      this.voFallbackTimer = setTimeout(finishOnce, estimatedMs);
      return;
    }

    const mp3Url = `/audio/vo_babak_${sceneNumber}.mp3`;
    try {
      const res = await fetch(mp3Url, { method: 'HEAD' });
      const ct = res.headers.get('content-type') || '';
      if (!this.voCancelled && res.ok && (ct.includes('audio') || ct.includes('octet-stream'))) {
        const vo = new Audio(mp3Url);
        vo.volume = 1.0;
        this.voAudioEl = vo;
        if (onStatus) onStatus('Voice Over Neural Bahasa Indonesia (MP3)');

        vo.onended = () => {
          this.voActive = false;
          setTimeout(finishOnce, 750);
        };
        vo.onerror = () => {
          this.voActive = false;
          finishOnce();
        };
        await vo.play();
        return;
      }
    } catch (_) {
    }

    if (this.voCancelled) return;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!this.preferredVoice && voices.length) {
        const idVoices = voices.filter(
          (v) => /^id\b|id[-_]id/i.test(v.lang) || /indonesia/i.test(v.name)
        );
        this.preferredVoice =
          idVoices.find((v) => /gadis|ardi|natural|online|google/i.test(v.name)) ||
          idVoices[0] ||
          null;
        this.hasIndonesianVoice = Boolean(this.preferredVoice);
      }

      if (this.preferredVoice) {
        if (onStatus) onStatus(`Voice Over: ${this.preferredVoice.name}`);

        const sentences = text
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter(Boolean);

        let idx = 0;
        let everStarted = false;
        let silentTicks = 0;
        const startTimestamp = performance.now();

        const speakNext = () => {
          if (this.voCancelled || finished) return;
          if (idx >= sentences.length) {
            this.voActive = false;
            setTimeout(finishOnce, 750);
            return;
          }

          const utter = new SpeechSynthesisUtterance(sentences[idx]);
          utter.lang = 'id-ID';
          utter.voice = this.preferredVoice;
          utter.rate = 0.95;
          utter.pitch = 1.0;
          utter.volume = 1.0;
          this.currentUtterance = utter;

          utter.onstart = () => {
            everStarted = true;
            silentTicks = 0;
          };

          utter.onend = () => {
            if (this.voCancelled || finished) return;
            idx++;
            setTimeout(speakNext, 240);
          };

          utter.onerror = () => {
            if (this.voCancelled || finished) return;
            idx++;
            setTimeout(speakNext, 200);
          };

          window.speechSynthesis.speak(utter);
        };

        this.voWatchdog = setInterval(() => {
          if (this.voCancelled || finished) return;
          const elapsed = performance.now() - startTimestamp;
          const isSpeakingNow = window.speechSynthesis.speaking || window.speechSynthesis.pending;

          if (isSpeakingNow) {
            everStarted = true;
            silentTicks = 0;
            return;
          }

          if (!everStarted && elapsed > 4500) {
            clearInterval(this.voWatchdog);
            this.voActive = false;
            this.voFallbackTimer = setTimeout(finishOnce, Math.max(1500, estimatedMs - elapsed));
            return;
          }

          if (everStarted && idx >= sentences.length) {
            silentTicks++;
            if (silentTicks >= 3) {
              finishOnce();
            }
          }
        }, 450);

        speakNext();
        return;
      }
    }

    this.voActive = false;
    if (onStatus) {
      onStatus('Browser ini belum punya suara Indonesia — buka di Edge/Chrome atau jalankan scripts/BUAT_VO_INDONESIA.bat');
    }
    this.voFallbackTimer = setTimeout(finishOnce, estimatedMs);
  }

  stopVoiceOver() {
    this.voCancelled = true;
    this.voActive = false;
    clearTimeout(this.voFallbackTimer);
    clearInterval(this.voWatchdog);
    this.voWatchdog = null;
    this.currentUtterance = null;

    if (this.voAudioEl) {
      try {
        this.voAudioEl.pause();
        this.voAudioEl.currentTime = 0;
      } catch (_) {}
      this.voAudioEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }
}
