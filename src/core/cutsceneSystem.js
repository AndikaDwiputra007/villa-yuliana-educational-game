import * as THREE from 'three';

const CUTSCENE_SCENES = [
  {
    badge: 'BABAK 1 / 5  •  PENGENALAN SEJARAH',
    title: 'Villa Yuliana — Saksi Sejarah Kabupaten Soppeng',
    narration:
      'Selamat! Kamu telah menyelesaikan seluruh misi pelestarian budaya di Villa Yuliana. Berdiri megah di jantung Kota Watansoppeng, Kabupaten Soppeng, Sulawesi Selatan, bangunan bersejarah ini dibangun pada tahun 1905 hingga 1909.',
    fromPos: new THREE.Vector3(-10.5, 4.6, 17.5),
    toPos: new THREE.Vector3(9.5, 6.0, 16.5),
    fromLook: new THREE.Vector3(0.0, 4.8, 0.5),
    toLook: new THREE.Vector3(0.5, 5.4, 0.0),
    minDuration: 9.5
  },
  {
    badge: 'BABAK 2 / 5  •  ARSITEKTUR INDIS & BUGIS',
    title: 'Perpaduan Eropa Kolonial dan Rumah Panggung Bugis',
    narration:
      'Villa Yuliana memadukan keanggunan arsitektur Indis dengan kearifan lokal rumah panggung Bugis. Teras depan yang lapang, deretan arkade lengkung Romawi berhias bata merah, serta pembatas beranda hijau di lantai dua dirancang selaras dengan iklim tropis Soppeng.',
    fromPos: new THREE.Vector3(9.5, 3.6, 11.5),
    toPos: new THREE.Vector3(-7.5, 6.2, 11.2),
    fromLook: new THREE.Vector3(1.0, 3.6, 4.5),
    toLook: new THREE.Vector3(-1.2, 5.2, 4.0),
    minDuration: 10.5
  },
  {
    badge: 'BABAK 3 / 5  •  MENARA 16 METER & IKON KALONG',
    title: 'Atap Pelana Huruf T dan Kawanan Kalong Watansoppeng',
    narration:
      'Dengan atap pelana berbentuk huruf T berkemiringan 45 derajat serta menara simetris setinggi 16 meter, Villa Yuliana menjadi penanda ikonik langit Watansoppeng, ditemani kawanan kelelawar kalong yang menghiasi pepohonan di sekelilingnya.',
    fromPos: new THREE.Vector3(14.0, 13.0, 13.0),
    toPos: new THREE.Vector3(-6.0, 16.0, 14.0),
    fromLook: new THREE.Vector3(3.2, 12.2, 3.2),
    toLook: new THREE.Vector3(1.2, 11.5, 1.0),
    minDuration: 10.5
  },
  {
    badge: 'BABAK 4 / 5  •  MUSEUM DAERAH LATEMMAMALA',
    title: 'Menjaga Jejak Lontara & Fosil Purba Cabenge',
    narration:
      'Kini, Villa Yuliana difungsikan sebagai Museum Daerah Latemmamala. Di dalamnya tersimpan warisan peradaban Soppeng, mulai dari naskah klasik Lontara Bugis hingga temuan fosil purba Cabenge dari lembah Sungai Walennae.',
    fromPos: new THREE.Vector3(-15.0, 7.2, 10.0),
    toPos: new THREE.Vector3(-13.5, 6.5, -12.5),
    fromLook: new THREE.Vector3(0.0, 4.8, -1.0),
    toLook: new THREE.Vector3(0.5, 5.0, -2.5),
    minDuration: 9.5
  },
  {
    badge: 'BABAK 5 / 5  •  PELESTARIAN BUDAYA',
    title: 'Warisan Budaya Sulawesi Selatan untuk Generasi Muda',
    narration:
      'Terima kasih telah menjelajahi dan menyelesaikan Educational Game Villa Yuliana Soppeng. Mari terus mengenal dan melestarikan warisan sejarah serta budaya Sulawesi Selatan untuk generasi masa depan.',
    fromPos: new THREE.Vector3(-13.5, 9.8, 21.0),
    toPos: new THREE.Vector3(13.5, 11.8, 22.5),
    fromLook: new THREE.Vector3(0.0, 6.4, 0.0),
    toLook: new THREE.Vector3(0.0, 7.2, 0.0),
    minDuration: 8.5,
    fireworks: true
  }
];

export class CutsceneSystem {
  constructor(camera, player, hud, audio, celebration) {
    this.camera = camera;
    this.player = player;
    this.hud = hud;
    this.audio = audio;
    this.celebration = celebration;

    this.isActive = false;
    this.sceneIndex = 0;
    this.sceneElapsed = 0;
    this.voDone = false;
    this.onFinishCallback = null;

    this.curPos = new THREE.Vector3();
    this.curLook = new THREE.Vector3();
    this.savedCameraPos = new THREE.Vector3();
    this.savedCameraQuat = new THREE.Quaternion();

    this.hud.bindSkipCutscene(() => this.stop(true));
  }

  start(onFinish = null) {
    if (this.isActive) return;
    this.isActive = true;
    this.sceneIndex = 0;
    this.onFinishCallback = onFinish;

    this.savedCameraPos.copy(this.camera.position);
    this.savedCameraQuat.copy(this.camera.quaternion);

    this.player.pauseForCutscene();
    this.hud.hideModal();
    this.hud.setOverlayVisible(false);
    this.hud.setCutsceneVisible(true);

    if (this.audio) {
      this.audio.startBacksound();
      this.audio.setMusicDucking(true);
    }

    this.enterScene(0);
  }

  enterScene(index) {
    if (!this.isActive) return;
    if (index >= CUTSCENE_SCENES.length) {
      this.stop(false);
      return;
    }

    this.sceneIndex = index;
    this.sceneElapsed = 0;
    this.voDone = false;

    const sc = CUTSCENE_SCENES[index];
    this.camera.position.copy(sc.fromPos);
    this.camera.lookAt(sc.fromLook);

    this.hud.updateCutsceneUI(
      sc.badge,
      sc.title,
      sc.narration,
      index + 1,
      CUTSCENE_SCENES.length
    );

    if (sc.fireworks && this.celebration) {
      this.celebration.spawnParticleBurst(new THREE.Vector3(3.9, 17.5, 4.0), 140, [0xffd84d, 0x4be3a8, 0xffffff], 1.7);
      setTimeout(() => {
        if (this.isActive && this.celebration) {
          this.celebration.spawnParticleBurst(new THREE.Vector3(-2.5, 14.8, 3.0), 120, [0xff9f43, 0xffd84d, 0xffffff], 1.5);
        }
      }, 1500);
      setTimeout(() => {
        if (this.isActive && this.celebration) {
          this.celebration.spawnParticleBurst(new THREE.Vector3(6.5, 14.2, 0.0), 120, [0x4be3a8, 0xffe484, 0xffffff], 1.5);
        }
      }, 3100);
    }

    if (this.audio) {
      this.audio.speakVoiceOver(
        index + 1,
        sc.narration,
        () => {
          if (!this.isActive || this.sceneIndex !== index) return;
          this.voDone = true;
        },
        (statusText) => {
          if (this.isActive && statusText) this.hud.setCutsceneVoStatus(statusText);
        }
      );
    } else {
      this.voDone = true;
    }
  }

  stop(wasSkipped = false) {
    if (!this.isActive) return;
    this.isActive = false;

    if (this.audio) {
      this.audio.stopVoiceOver();
      this.audio.setMusicDucking(false);
    }

    this.hud.setCutsceneVisible(false);
    this.hud.setReplayCutsceneVisible(true);

    this.player.resumeAfterCutscene();

    this.hud.showToast(
      wasSkipped
        ? 'Cutscene dilewati. Kamu bisa memutarnya ulang lewat tombol [V] Cutscene.'
        : 'Cutscene selesai! Tekan [V] kapan saja untuk memutar ulang penjelasan Villa Yuliana.'
    );

    if (this.onFinishCallback) {
      const cb = this.onFinishCallback;
      this.onFinishCallback = null;
      cb();
    }
  }

  update(delta) {
    if (!this.isActive) return;
    const sc = CUTSCENE_SCENES[this.sceneIndex];
    if (!sc) return;

    this.sceneElapsed += delta;

    const rawT = Math.min(this.sceneElapsed / sc.minDuration, 1.0);
    const easedT = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

    this.curPos.lerpVectors(sc.fromPos, sc.toPos, easedT);
    this.curLook.lerpVectors(sc.fromLook, sc.toLook, easedT);
    this.camera.position.copy(this.curPos);
    this.camera.lookAt(this.curLook);

    if (this.sceneElapsed > sc.minDuration) {
      const extra = this.sceneElapsed - sc.minDuration;
      this.camera.position.x += Math.sin(extra * 0.45) * 0.35;
      this.camera.position.y += Math.sin(extra * 0.35) * 0.15;
      this.camera.lookAt(sc.toLook);
    }

    const sceneProgress = this.voDone ? 1.0 : Math.min(rawT, 0.96);
    const totalProgress = ((this.sceneIndex + sceneProgress) / CUTSCENE_SCENES.length) * 100;
    this.hud.setCutsceneProgress(totalProgress);

    const stillSpeaking = this.audio ? this.audio.isVoiceOverPlaying() : false;
    if (this.voDone && !stillSpeaking && this.sceneElapsed >= 3.5) {
      this.enterScene(this.sceneIndex + 1);
    }
  }
}
