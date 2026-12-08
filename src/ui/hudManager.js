export class HUDManager {
  constructor() {
    this.overlay = document.getElementById('start-overlay');
    this.modal = document.getElementById('info-modal');
    this.modalCategory = document.getElementById('modal-category');
    this.modalTitle = document.getElementById('modal-title');
    this.modalDesc = document.getElementById('modal-desc');
    this.modalFact = document.getElementById('modal-fact');
    this.promptEl = document.getElementById('interact-prompt');
    this.toastEl = document.getElementById('toast-message');
    this.invEl = document.getElementById('inventory-list');
    this.questEl = document.getElementById('quest-tracker');
    this.scoreEl = document.getElementById('score-value');
    this.zoneEl = document.getElementById('zone-label');
    this.perfEl = document.getElementById('perf-stats');
    this.camModeEl = document.getElementById('camera-mode');
    this.audioBtn = document.getElementById('btn-audio');

    this.bannerEl = document.getElementById('quest-celebration-banner');
    this.bannerBadge = document.getElementById('celebration-badge');
    this.bannerTitle = document.getElementById('celebration-title');
    this.bannerSub = document.getElementById('celebration-subtitle');
    this.confettiLayer = document.getElementById('confetti-layer');

    this.cutsceneOverlay = document.getElementById('cutscene-overlay');
    this.cutsceneBadge = document.getElementById('cutscene-badge');
    this.cutsceneTitle = document.getElementById('cutscene-title');
    this.cutsceneSubtitle = document.getElementById('cutscene-subtitle');
    this.cutsceneProgress = document.getElementById('cutscene-progress-fill');
    this.cutsceneVoStatus = document.getElementById('cutscene-vo-status');
    this.replayCutsceneBtn = document.getElementById('btn-replay-cutscene');
    this.skipCutsceneBtn = document.getElementById('btn-skip-cutscene');

    this.quizModal = document.getElementById('quiz-modal');
    this.qzTag = document.getElementById('qz-tag');
    this.qzQ = document.getElementById('qz-q');
    this.qzOpts = document.getElementById('qz-options');
    this.qzExplain = document.getElementById('qz-explain');
    this.qzNext = document.getElementById('qz-next');
    this._quiz = null;

    this.endModal = document.getElementById('end-modal');
    this.endStats = document.getElementById('end-stats');
    this.btnEndContinue = document.getElementById('btn-end-continue');
    this.btnEndCutscene = document.getElementById('btn-end-cutscene');

    this.toastTimer = null;
    this.bannerTimer = null;
    this.onModalCloseCb = null;
    this._oneShotModalClose = null;

    const closeBtn = document.getElementById('modal-close');
    if (closeBtn) closeBtn.addEventListener('click', () => this.hideModal());
    if (this.qzNext) this.qzNext.addEventListener('click', () => this._quizNext());
  }

  bindStartButton(handler) {
    const btnDesktop = document.getElementById('btn-start-desktop');
    const btnMobile = document.getElementById('btn-start-mobile');
    const btnLegacy = document.getElementById('btn-start');

    const isLikelyMobile =
      ('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
      window.innerWidth <= 1024;
    if (btnDesktop && btnMobile) {
      btnDesktop.classList.toggle('recommended', !isLikelyMobile);
      btnMobile.classList.toggle('recommended', isLikelyMobile);
      btnDesktop.addEventListener('click', () => handler('desktop'));
      btnMobile.addEventListener('click', () => handler('mobile'));
    } else if (btnLegacy) {
      btnLegacy.addEventListener('click', () => handler(isLikelyMobile ? 'mobile' : 'desktop'));
    }
  }

  bindModalClose(handler) {
    this.onModalCloseCb = handler;
  }

  bindLightingToggle(handler) {
    const btn = document.getElementById('btn-lighting');
    if (btn) btn.addEventListener('click', handler);
  }

  bindCameraToggle(handler) {
    const btn = document.getElementById('btn-camera');
    if (btn) btn.addEventListener('click', handler);
  }

  bindAudioToggle(handler) {
    if (this.audioBtn) this.audioBtn.addEventListener('click', handler);
  }

  setAudioButtonLabel(isOn) {
    if (this.audioBtn) {
      this.audioBtn.textContent = isOn ? '[M] Musik: ON' : '[M] Musik: OFF';
    }
  }

  bindGLBUpload(handler) {
    const input = document.getElementById('glb-upload');
    const btn = document.getElementById('btn-upload-glb');
    if (btn && input) {
      btn.addEventListener('click', () => input.click());
      input.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (file) handler(file);
        input.value = '';
      });
    }
  }

  bindSkipCutscene(handler) {
    if (this.skipCutsceneBtn) this.skipCutsceneBtn.addEventListener('click', handler);
  }

  bindReplayCutscene(handler) {
    if (this.replayCutsceneBtn) this.replayCutsceneBtn.addEventListener('click', handler);
  }

  setReplayCutsceneVisible(visible) {
    if (this.replayCutsceneBtn) this.replayCutsceneBtn.classList.toggle('hidden', !visible);
  }

  setCutsceneVisible(visible) {
    if (!this.cutsceneOverlay) return;
    this.cutsceneOverlay.classList.toggle('hidden', !visible);
    document.body.classList.toggle('cutscene-mode', visible);
  }

  updateCutsceneUI(badge, title, narration, step, total) {
    if (this.cutsceneBadge) this.cutsceneBadge.textContent = badge;
    if (this.cutsceneTitle) this.cutsceneTitle.textContent = title;
    if (this.cutsceneSubtitle) this.cutsceneSubtitle.textContent = narration;
    const stepEl = document.getElementById('cutscene-step');
    if (stepEl) stepEl.textContent = `${step} / ${total}`;
  }

  setCutsceneVoStatus(text) {
    if (this.cutsceneVoStatus) this.cutsceneVoStatus.textContent = text;
  }

  setCutsceneProgress(percent) {
    if (this.cutsceneProgress) {
      this.cutsceneProgress.style.width = `${Math.max(0, Math.min(100, percent)).toFixed(1)}%`;
    }
  }

  setOverlayVisible(visible) {
    if (this.overlay) this.overlay.classList.toggle('hidden', !visible);
  }

  isModalOpen() {
    const infoOpen = this.modal && !this.modal.classList.contains('hidden');
    const quizOpen = this.quizModal && !this.quizModal.classList.contains('hidden');
    const endOpen = this.endModal && !this.endModal.classList.contains('hidden');
    return Boolean(infoOpen || quizOpen || endOpen);
  }

  isInfoModalOpen() {
    return Boolean(this.modal && !this.modal.classList.contains('hidden'));
  }

  showModal(entry, onAfterClose = null) {
    if (!entry || !this.modal) return;
    this.modalCategory.textContent = entry.tag || entry.category || 'INFORMASI BUDAYA';
    this.modalTitle.textContent = entry.title || '';
    this.modalDesc.textContent = entry.body || entry.description || '';
    if (this.modalFact) {
      if (entry.fact) {
        this.modalFact.textContent = `Tahukah kamu? ${entry.fact}`;
        this.modalFact.classList.remove('hidden');
      } else {
        this.modalFact.classList.add('hidden');
      }
    }
    this._oneShotModalClose = onAfterClose;
    this.modal.classList.remove('hidden');
  }

  hideModal() {
    if (!this.isInfoModalOpen()) return;
    this.modal.classList.add('hidden');
    const after = this._oneShotModalClose;
    this._oneShotModalClose = null;
    if (after) after();
    if (!this.isModalOpen() && this.onModalCloseCb) this.onModalCloseCb();
  }

  openQuiz(questions, { onAnswer, onFinish }) {
    if (!this.quizModal) return;
    const shuffledQuestions = questions.map((q) => {
      const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answer }));
      for (let k = tagged.length - 1; k > 0; k--) {
        const r = Math.floor(Math.random() * (k + 1));
        [tagged[k], tagged[r]] = [tagged[r], tagged[k]];
      }
      return {
        ...q,
        options: tagged.map((item) => item.text),
        answer: tagged.findIndex((item) => item.isCorrect)
      };
    });
    this._quiz = { questions: shuffledQuestions, i: 0, correct: 0, onAnswer, onFinish, locked: false };
    this.quizModal.classList.remove('hidden');
    this._renderQuiz();
  }

  _renderQuiz() {
    const z = this._quiz;
    const q = z.questions[z.i];
    this.qzTag.textContent = `KUIS BUDAYA SOPPENG  •  SOAL ${z.i + 1} DARI ${z.questions.length}`;
    this.qzQ.textContent = q.q;
    this.qzOpts.innerHTML = '';
    this.qzExplain.classList.add('hidden');
    this.qzNext.classList.add('hidden');
    z.locked = false;

    q.options.forEach((opt, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz-opt-btn';
      b.textContent = opt;
      b.addEventListener('click', () => this._answerQuiz(idx));
      this.qzOpts.appendChild(b);
    });
  }

  _answerQuiz(idx) {
    const z = this._quiz;
    if (!z || z.locked) return;
    z.locked = true;
    const q = z.questions[z.i];
    const ok = idx === q.answer;
    if (ok) z.correct += 1;

    [...this.qzOpts.children].forEach((b, i) => {
      b.disabled = true;
      if (i === q.answer) b.classList.add('ok');
      else if (i === idx) b.classList.add('no');
    });

    this.qzExplain.textContent = (ok ? 'Benar! ' : 'Belum tepat. ') + q.explain;
    this.qzExplain.classList.remove('hidden');
    this.qzNext.textContent =
      z.i + 1 < z.questions.length
        ? 'Soal Berikutnya →'
        : z.correct === z.questions.length
          ? 'Selesai Kuis (Benar Semua!)'
          : 'Tutup & Ulangi Kuis';
    this.qzNext.classList.remove('hidden');
    if (z.onAnswer) z.onAnswer(ok);
  }

  _quizNext() {
    const z = this._quiz;
    if (!z) return;
    if (z.i + 1 < z.questions.length) {
      z.i += 1;
      this._renderQuiz();
      return;
    }
    this.quizModal.classList.add('hidden');
    const done = z.onFinish;
    const correct = z.correct;
    this._quiz = null;
    if (done) done(correct);
  }

  showEndModal(sum, { onContinue, onPlayCutscene }) {
    if (!this.endModal) return;
    const cell = (val, label) => `<div class="end-stat-card"><b>${val}</b><span>${label}</span></div>`;
    this.endStats.innerHTML = [
      cell(sum.score, 'Skor Akhir'),
      cell(`${sum.studied}/${sum.totalExhibits}`, 'Koleksi Dipelajari'),
      cell(`${sum.sideDone}/3`, 'Misi Sampingan'),
      cell(sum.quiz.done ? `${sum.quiz.correct}/${sum.quiz.total}` : 'Belum', 'Kuis Budaya')
    ].join('');

    this.endModal.classList.remove('hidden');
    if (this.btnEndContinue) {
      this.btnEndContinue.onclick = () => {
        this.endModal.classList.add('hidden');
        if (onContinue) onContinue();
      };
    }
    if (this.btnEndCutscene) {
      const canPlayCutscene = Boolean(onPlayCutscene && sum.sideDone >= 3);
      this.btnEndCutscene.classList.toggle('hidden', !canPlayCutscene);
      this.btnEndCutscene.onclick = canPlayCutscene
        ? () => {
            this.endModal.classList.add('hidden');
            onPlayCutscene();
          }
        : null;
    }
  }

  showQuestCelebration(type, title, subtitle) {
    if (!this.bannerEl) return;
    this.bannerEl.classList.remove('hidden', 'mode-side', 'mode-main', 'show');
    void this.bannerEl.offsetWidth;

    const isMain = type === 'main';
    this.bannerEl.classList.add(isMain ? 'mode-main' : 'mode-side', 'show');
    this.bannerBadge.textContent = isMain ? '★ MISI UTAMA SELESAI ★' : '✦ MISI SAMPINGAN SELESAI ✦';
    this.bannerTitle.textContent = title;
    this.bannerSub.textContent = subtitle;

    this.spawnHudConfetti(isMain ? 52 : 24);

    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      this.bannerEl.classList.remove('show');
      setTimeout(() => this.bannerEl.classList.add('hidden'), 450);
    }, isMain ? 5400 : 4000);
  }

  spawnHudConfetti(pieceCount = 30) {
    if (!this.confettiLayer) return;
    this.confettiLayer.innerHTML = '';
    const colors = ['#f2c96b', '#4ce0b3', '#ff9f43', '#fff2c2', '#6bd692'];
    for (let i = 0; i < pieceCount; i++) {
      const el = document.createElement('span');
      el.className = 'confetti-piece';
      el.style.left = `${Math.random() * 100}%`;
      el.style.background = colors[i % colors.length];
      el.style.animationDelay = `${(Math.random() * 0.65).toFixed(2)}s`;
      el.style.animationDuration = `${(1.8 + Math.random() * 1.4).toFixed(2)}s`;
      el.style.transform = `rotate(${Math.floor(Math.random() * 360)}deg)`;
      this.confettiLayer.appendChild(el);
    }
    setTimeout(() => {
      if (this.confettiLayer) this.confettiLayer.innerHTML = '';
    }, 3800);
  }

  updateInventory(items) {
    if (!this.invEl) return;
    if (!items.length) {
      this.invEl.innerHTML = '<span class="muted">Tas kosong — cari benda budaya di pekarangan Villa Yuliana</span>';
      return;
    }
    this.invEl.innerHTML = items
      .map((item) => `<span class="inv-chip">${item.icon} ${item.name}</span>`)
      .join('');
  }

  updateQuestTracker(quests, score = 0) {
    if (this.scoreEl) this.scoreEl.textContent = score;
    if (!this.questEl) return;

    const firstOpen = quests.main.findIndex((x) => !x.done);
    const renderRow = (it, showHint) => `
      <li class="${it.done ? 'done' : ''}">
        <div class="q-row">
          <span>${it.title}</span>
          <strong>${it.done ? '✓' : it.progress}</strong>
        </div>
        ${showHint && !it.done && it.hint ? `<div class="q-hint">↳ ${it.hint}</div>` : ''}
      </li>
    `;

    this.questEl.innerHTML = `
      <div class="quest-block">
        <div class="quest-heading">MISI UTAMA</div>
        <ul class="side-quest-list">${quests.main.map((it, i) => renderRow(it, i === firstOpen)).join('')}</ul>
      </div>
      <div class="quest-block">
        <div class="quest-heading">MISI SAMPINGAN</div>
        <ul class="side-quest-list">${quests.side.map((it) => renderRow(it, false)).join('')}</ul>
      </div>
    `;
  }

  setInteractPrompt(text) {
    if (!this.promptEl) return;
    this.promptEl.textContent = text;
    this.promptEl.classList.toggle('hidden', !text);
  }

  showToast(message) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.add('hidden'), 3400);
  }

  updateZoneLabel(zoneText) {
    if (this.zoneEl) this.zoneEl.textContent = zoneText;
  }

  setCameraModeLabel(label) {
    if (this.camModeEl) this.camModeEl.textContent = label;
  }

  updatePerformance(fps, avgFps, calls, triangles) {
    if (this.perfEl) this.perfEl.textContent = `${fps} FPS | Avg: ${avgFps} FPS`;
  }
}
