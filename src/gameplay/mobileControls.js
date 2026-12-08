export class MobileControls {
  constructor(domElement, player, hud, onInteract) {
    this.domElement = domElement;
    this.player = player;
    this.hud = hud;
    this.onInteract = onInteract;

    this.enabled = false;
    this.moveX = 0;
    this.moveY = 0;
    this.sprinting = false;

    this.joyTouchId = null;
    this.lookTouchId = null;
    this.joyMouseDown = false;
    this.lookMouseDown = false;
    this.lastLookX = 0;
    this.lastLookY = 0;
    this.joyRadius = 46;

    this.container = document.getElementById('mobile-controls');
    this.joyZone = document.getElementById('mobile-joystick-zone');
    this.joyKnob = document.getElementById('mobile-joystick-knob');
    this.btnInteract = document.getElementById('btn-mobile-interact');
    this.btnSprint = document.getElementById('btn-mobile-sprint');
    this.btnQuests = document.getElementById('btn-mobile-quests');
    this.hudLeft = document.getElementById('hud-left');

    this._bindEvents();
  }

  enable() {
    this.enabled = true;
    document.body.classList.add('mobile-mode');
    document.body.style.touchAction = 'none';
    if (this.domElement) this.domElement.style.touchAction = 'none';
    if (this.joyZone) this.joyZone.style.touchAction = 'none';
    if (this.container) this.container.classList.remove('hidden');
    if (this.btnQuests) this.btnQuests.classList.remove('hidden');
    if (this.hudLeft) this.hudLeft.classList.add('mobile-collapsed');
  }

  disable() {
    this.enabled = false;
    this.resetInput();
    document.body.classList.remove('mobile-mode');
    document.body.style.touchAction = '';
    if (this.domElement) this.domElement.style.touchAction = '';
    if (this.joyZone) this.joyZone.style.touchAction = '';
    if (this.container) this.container.classList.add('hidden');
    if (this.btnQuests) this.btnQuests.classList.add('hidden');
    if (this.hudLeft) this.hudLeft.classList.remove('mobile-collapsed');
  }

  resetInput() {
    this.joyTouchId = null;
    this.lookTouchId = null;
    this.joyMouseDown = false;
    this.lookMouseDown = false;
    this.moveX = 0;
    this.moveY = 0;
    if (this.joyKnob) {
      this.joyKnob.style.transform = 'translate(0px, 0px) scale(1)';
    }
  }

  setInteractAvailable(hasTarget) {
    if (!this.btnInteract) return;
    this.btnInteract.classList.toggle('ready', Boolean(hasTarget));
  }

  _updateJoystickFromClient(clientX, clientY) {
    if (!this.joyZone) return;
    const rect = this.joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const rawDist = Math.hypot(rawDx, rawDy);

    if (rawDist < 2) {
      this.moveX = 0;
      this.moveY = 0;
      if (this.joyKnob) {
        this.joyKnob.style.transform = 'translate(0px, 0px)';
      }
      return;
    }

    const dirX = rawDx / rawDist;
    const dirY = -rawDy / rawDist;
    const mag = Math.min(1, rawDist / this.joyRadius);

    this.moveX = dirX * mag;
    this.moveY = dirY * mag;

    const visualDist = Math.min(rawDist, this.joyRadius);
    const knobX = dirX * visualDist;
    const knobY = -dirY * visualDist;
    if (this.joyKnob) {
      this.joyKnob.style.transform = `translate(${knobX.toFixed(1)}px, ${knobY.toFixed(1)}px) scale(1.14)`;
    }
  }

  _resetJoystick() {
    this.joyTouchId = null;
    this.joyMouseDown = false;
    this.moveX = 0;
    this.moveY = 0;
    if (this.joyKnob) {
      this.joyKnob.style.transform = 'translate(0px, 0px) scale(1)';
    }
  }

  _bindEvents() {
    if (this.joyZone) {
      this.joyZone.addEventListener(
        'touchstart',
        (e) => {
          if (!this.enabled) return;
          e.preventDefault();
          e.stopPropagation();
          const t = e.changedTouches[0] || e.touches[0];
          if (!t) return;
          this.joyTouchId = t.identifier;
          this._updateJoystickFromClient(t.clientX, t.clientY);
        },
        { passive: false }
      );

      this.joyZone.addEventListener('mousedown', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        this.joyMouseDown = true;
        this._updateJoystickFromClient(e.clientX, e.clientY);
      });
    }

    this.domElement.addEventListener(
      'touchstart',
      (e) => {
        if (!this.enabled || this.player.mode !== 'fps' || this.player.inCutscene || this.hud.isModalOpen()) return;
        for (const t of e.changedTouches) {
          if (t.identifier !== this.joyTouchId && this.lookTouchId === null) {
            this.lookTouchId = t.identifier;
            this.lastLookX = t.clientX;
            this.lastLookY = t.clientY;
            break;
          }
        }
      },
      { passive: true }
    );

    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.enabled || this.player.mode !== 'fps' || this.player.inCutscene || this.hud.isModalOpen()) return;
      if (this.joyMouseDown) return;
      this.lookMouseDown = true;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
    });

    window.addEventListener(
      'touchmove',
      (e) => {
        if (!this.enabled) return;
        let handled = false;
        const touchList = e.touches && e.touches.length > 0 ? e.touches : e.changedTouches;
        for (const t of touchList) {
          if (this.joyTouchId !== null && t.identifier === this.joyTouchId) {
            this._updateJoystickFromClient(t.clientX, t.clientY);
            handled = true;
          } else if (this.lookTouchId !== null && t.identifier === this.lookTouchId) {
            if (this.player.mode === 'fps' && !this.player.inCutscene && !this.hud.isModalOpen()) {
              const dx = t.clientX - this.lastLookX;
              const dy = t.clientY - this.lastLookY;
              this.lastLookX = t.clientX;
              this.lastLookY = t.clientY;
              this.player.applyTouchLook(dx, dy);
              handled = true;
            }
          }
        }
        if (handled) e.preventDefault();
      },
      { passive: false }
    );

    const onTouchEnd = (e) => {
      if (e.touches && e.touches.length === 0) {
        this._resetJoystick();
        this.lookTouchId = null;
        return;
      }
      for (const t of e.changedTouches) {
        if (this.joyTouchId !== null && t.identifier === this.joyTouchId) {
          this._resetJoystick();
        }
        if (this.lookTouchId !== null && t.identifier === this.lookTouchId) {
          this.lookTouchId = null;
        }
      }
    };
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchEnd);

    window.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (this.joyMouseDown) {
        this._updateJoystickFromClient(e.clientX, e.clientY);
      } else if (this.lookMouseDown && this.player.mode === 'fps' && !this.player.inCutscene && !this.hud.isModalOpen()) {
        const dx = e.clientX - this.lastLookX;
        const dy = e.clientY - this.lastLookY;
        this.lastLookX = e.clientX;
        this.lastLookY = e.clientY;
        this.player.applyTouchLook(dx, dy);
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.joyMouseDown) this._resetJoystick();
      this.lookMouseDown = false;
    });

    if (this.btnInteract) {
      let lastInteractAt = 0;
      const fireInteract = (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        const now = performance.now();
        if (now - lastInteractAt < 250) return;
        lastInteractAt = now;
        if (this.onInteract) this.onInteract();
      };
      this.btnInteract.addEventListener('touchstart', fireInteract, { passive: false });
      this.btnInteract.addEventListener('click', fireInteract);
    }

    if (this.btnSprint) {
      let lastSprintAt = 0;
      const fireSprint = (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        const now = performance.now();
        if (now - lastSprintAt < 250) return;
        lastSprintAt = now;
        this.sprinting = !this.sprinting;
        this.btnSprint.classList.toggle('active', this.sprinting);
        this.btnSprint.textContent = this.sprinting ? 'Lari: ON' : 'Lari';
      };
      this.btnSprint.addEventListener('touchstart', fireSprint, { passive: false });
      this.btnSprint.addEventListener('click', fireSprint);
    }

    if (this.btnQuests && this.hudLeft) {
      this.btnQuests.addEventListener('click', (e) => {
        e.stopPropagation();
        const collapsed = this.hudLeft.classList.toggle('mobile-collapsed');
        this.btnQuests.textContent = collapsed ? '📋 Misi' : '✕ Tutup Misi';
      });
    }
  }
}
