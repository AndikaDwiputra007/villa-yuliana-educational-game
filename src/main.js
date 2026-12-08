import * as THREE from 'three';
import { createSceneEnvironment } from './core/sceneSetup.js';
import { createSkyDomeShader } from './core/customShaders.js';
import { LightingSystem } from './core/lighting.js';
import { PBRAssets } from './core/pbrAssets.js';
import { loadVillaEnvironment } from './core/assetLoader.js';
import { PerformanceMonitor } from './core/performanceMonitor.js';
import { KalongSystem } from './core/kalongSystem.js';
import { StreetLampSystem } from './core/streetLampSystem.js';
import { WatansoppengEnvironment } from './core/watansoppengEnv.js';
import { RenderDistanceManager } from './core/renderDistanceManager.js';
import { CelebrationSystem } from './core/celebrationSystem.js';
import { CutsceneSystem } from './core/cutsceneSystem.js';
import { AudioManager } from './audio/audioManager.js';
import { PlayerController } from './gameplay/playerController.js';
import { MobileControls } from './gameplay/mobileControls.js';
import { QuestManager } from './gameplay/questManager.js';
import { InteractionSystem } from './gameplay/interactionSystem.js';
import { HUDManager } from './ui/hudManager.js';
import { Minimap } from './ui/minimap.js';
import {
  ITEMS,
  ITEM_ORDER,
  DOORS,
  ROOMS,
  PARTS,
  CLOTH,
  QUIZ,
  SCORE
} from './data/culturalData.js';

async function bootstrap() {
  const { scene, camera, renderer } = createSceneEnvironment();
  const { skyMesh, skyMaterial } = createSkyDomeShader(scene);
  const lighting = new LightingSystem(scene, skyMaterial);

  const hud = new HUDManager();
  const minimap = new Minimap();
  const perfMonitor = new PerformanceMonitor(renderer, hud);
  const audio = new AudioManager();
  const celebration = new CelebrationSystem(scene);
  let state = new QuestManager(hud);

  const refreshShadows = () => {
    renderer.shadowMap.needsUpdate = true;
  };

  const pbrAssets = new PBRAssets(renderer);
  await pbrAssets.loadAll();

  let envData = await loadVillaEnvironment(scene, pbrAssets);
  hud.showToast(`Model aktif: ${envData.source}`);

  const watansoppeng = new WatansoppengEnvironment(scene, envData.colliders);

  const kalongSystem = new KalongSystem(scene, watansoppeng.getExtraBatRoostPositions());

  const streetLamps = new StreetLampSystem(scene, envData.colliders);

  const renderDist = new RenderDistanceManager(camera, renderer, scene, skyMesh, lighting, streetLamps);
  renderDist.setCullables(envData.cullables || []);
  refreshShadows();

  const player = new PlayerController(
    camera,
    renderer.domElement,
    envData.colliders,
    envData.doorColliders,
    hud
  );

  const cutscene = new CutsceneSystem(camera, player, hud, audio, celebration);
  const interaction = new InteractionSystem(camera, envData.wallMeshes, refreshShadows);
  const mobileControls = new MobileControls(renderer.domElement, player, hud, () => triggerInteraction());
  player.setMobileControls(mobileControls);

  let hasStartedGame = false;

  const openNarration = (data, afterClose = null) => {
    if (player.isMobileMode) mobileControls.resetInput();
    if (player.fpControls.isLocked) player.fpControls.unlock();
    hud.showModal(data, afterClose);
  };

  function checkAllCompleteCutscene() {
    if (state.checkAndMarkAllQuestsComplete()) {
      hud.setReplayCutsceneVisible(true);
      hud.showToast('Semua Misi Utama & Sampingan tuntas! Memulai cutscene sejarah Villa Yuliana...');
      setTimeout(() => {
        if (!cutscene.isActive) cutscene.start();
      }, 2200);
    }
  }

  function checkMainComplete() {
    if (state.isMainComplete() && !state.ended) {
      state.finishMain();
      celebration.triggerMainQuestCelebration(new THREE.Vector3(0.0, 2.2, 0.0));
      audio.playMainQuestComplete();
      hud.showQuestCelebration(
        'main',
        'MISI UTAMA SELESAI!',
        `Seluruh ruangan & koleksi Museum Latemmamala telah dipelajari (+${SCORE.mainBonus} skor)`
      );

      if (state.checkAndMarkAllQuestsComplete()) {
        hud.setReplayCutsceneVisible(true);
        hud.showToast('Semua Misi Utama & Sampingan tuntas! Memulai cutscene sejarah Villa Yuliana...');
        setTimeout(() => {
          if (!cutscene.isActive) cutscene.start();
        }, 2600);
      } else {
        hud.setReplayCutsceneVisible(false);
        setTimeout(() => {
          if (cutscene.isActive || state.isAllQuestsCompleted()) return;
          if (player.fpControls.isLocked) player.fpControls.unlock();
          hud.showEndModal(state.summary(), {
            onContinue: () => {
              hud.showToast('Selesaikan semua Misi Sampingan untuk membuka Cutscene Sejarah Villa Yuliana!');
              player.resumeFirstPerson();
            },
            onPlayCutscene: null
          });
        }, 1600);
      }
    }
  }

  function handleSideCompleted(sideCompleted, worldPos) {
    if (!sideCompleted) return;
    celebration.triggerSideQuestCelebration(worldPos);
    audio.playSideQuestComplete();
    hud.showQuestCelebration('side', sideCompleted.title, sideCompleted.subtitle);
    checkAllCompleteCutscene();
  }

  function bindWorldInteractables(currentEnv) {
    interaction.reset(currentEnv.wallMeshes);
    const go = currentEnv.gameObjects;

    for (const id of ITEM_ORDER) {
      const def = ITEMS[id];
      const itemEntry = go.items[id];
      if (!itemEntry) continue;

      interaction.register({
        id: `item_${id}`,
        type: 'item',
        root: itemEntry.root,
        range: 3.8,
        prompt: `Tekan [E] / Klik — Ambil ${def.name}`,
        onUse: () => {
          if (!state.collect(id)) return;
          interaction.unregister(`item_${id}`);
          itemEntry.root.visible = false;
          audio.playItemCollect();
          hud.showToast(`Diambil: ${def.name} (+${SCORE.item})`);

          const doorId = Object.keys(DOORS).find((d) => DOORS[d].requires.includes(id));
          if (def.group === 'kunci') {
            hud.showToast('Kunci Villa didapat! Menuju Pintu Utama di pojok kanan (di bawah lengkungan bata merah).');
          } else if (doorId && state.canUnlock(doorId)) {
            hud.showToast(`3 benda lengkap! Masuk ke Aula dan buka ${DOORS[doorId].label}.`);
          }
        }
      });
    }

    for (const [doorId, doorObj] of Object.entries(go.doors)) {
      const def = DOORS[doorId];
      if (!def) continue;

      doorObj.meshes.forEach((m, idx) => {
        interaction.register({
          id: `door_${doorId}_${idx}`,
          type: 'door',
          root: m,
          range: 4.0,
          prompt: () =>
            state.canUnlock(doorId)
              ? `Tekan [E] — Buka ${def.label}`
              : `${def.label} terkunci (Tekan [E] untuk cek syarat)`,
          onUse: () => tryUnlockDoor(doorId, go)
        });
      });
    }

    if (go.cloth) {
      interaction.register({
        id: 'ex_kain_sutra',
        type: 'cloth',
        root: go.cloth.mesh,
        range: 4.4,
        prompt: () =>
          `Tekan [E] — Periksa ${CLOTH.title}${state.studied.has(CLOTH.id) ? ' (sudah dipelajari)' : ''}`,
        onUse: () => {
          const first = state.study(CLOTH.id);
          if (first) audio.playItemCollect();
          openNarration(
            { tag: 'KOLEKSI MUSEUM • SHADER KAIN SUTRA', title: CLOTH.title, body: CLOTH.body, fact: CLOTH.fact },
            checkMainComplete
          );
        }
      });
    }

    if (go.bookTable) {
      interaction.register({
        id: 'guest_book',
        type: 'book',
        root: go.bookTable,
        range: 3.8,
        prompt: () =>
          state.quiz.done
            ? `Buku Kuis Budaya Soppeng — Selesai (${state.quiz.correct}/${state.quiz.total})`
            : 'Tekan [E] — Buka Buku Kuis Budaya Soppeng',
        onUse: () => {
          if (state.quiz.done) {
            hud.showToast(`Kuis Budaya sudah selesai (${state.quiz.correct}/${state.quiz.total} benar).`);
            return;
          }
          if (player.isMobileMode) mobileControls.resetInput();
          if (player.fpControls.isLocked) player.fpControls.unlock();
          hud.openQuiz(QUIZ, {
            onAnswer: (ok) => {
              if (ok) audio.playItemCollect();
              else audio.playSfxTone(180, 0, 0.25, 'sawtooth', 0.14);
            },
            onFinish: (correct) => {
              const { passed, sideCompleted } = state.finishQuiz(correct);
              if (passed) {
                hud.showToast(`Kuis sempurna! ${correct}/${QUIZ.length} benar (+${correct * SCORE.quizCorrect})`);
                const pos = new THREE.Vector3();
                go.bookTable.getWorldPosition(pos);
                pos.y += 1.1;
                handleSideCompleted(sideCompleted, pos);
              } else {
                audio.playSfxTone(165, 0, 0.3, 'sawtooth', 0.16);
                hud.showToast(`Kuis belum selesai (${correct}/${QUIZ.length} benar). Semua soal harus dijawab benar — silakan coba lagi!`);
              }
              if (!cutscene.isActive) player.resumeFirstPerson();
            }
          });
        }
      });
    }

    for (const [partId, group] of Object.entries(go.parts)) {
      const def = PARTS[partId];
      if (!def) continue;
      interaction.register({
        id: `part_${partId}`,
        type: 'part',
        root: group,
        range: 6.5,
        prompt: () =>
          `Tekan [E] — Periksa ${def.title}${state.parts.has(partId) ? ' (selesai)' : ''}`,
        onUse: () => {
          const { first, sideCompleted } = state.inspectPart(partId);
          if (first) audio.playItemCollect();
          const pos = new THREE.Vector3();
          group.getWorldPosition(pos);
          pos.y += 1.4;
          openNarration(
            { tag: def.category, title: def.title, body: def.body, fact: def.fact },
            () => handleSideCompleted(sideCompleted, pos)
          );
        }
      });
    }

    for (const T of go.torches) {
      interaction.register({
        id: `torch_${T.index}`,
        type: 'torch',
        root: T.stand,
        range: 3.8,
        prompt: 'Tekan [E] — Nyalakan Obor',
        onUse: () => {
          if (T.lit) return;
          T.lit = true;
          T.flame.mesh.visible = true;
          T.light.visible = true;
          const { sideCompleted } = state.lightTorch(T.index);
          audio.playDoorUnlock();
          hud.showToast(`Obor menyala! (+${SCORE.torch})`);
          interaction.unregister(`torch_${T.index}`);
          handleSideCompleted(sideCompleted, T.base.clone().add(new THREE.Vector3(0, 2.2, 0)));
        }
      });
    }

  }

  function tryUnlockDoor(doorId, go) {
    const def = DOORS[doorId];
    const doorObj = go.doors[doorId];
    if (!def || !doorObj || state.unlocked.has(doorId)) return;

    if (state.canUnlock(doorId)) {
      state.unlock(doorId);
      const keys = doorObj.colliderKeys || [doorId];
      keys.forEach((k) => { envData.doorColliders[k] = null; });
      interaction.animateDoorOpen(doorObj);
      doorObj.meshes.forEach((_, idx) => interaction.unregister(`door_${doorId}_${idx}`));
      audio.playDoorUnlock();
      hud.showToast(`${def.label} terbuka! (+${SCORE.door})`);

      if (def.room) {
        ROOMS[def.room].items.forEach((itemId, idx) => {
          const ex = go.createExhibit(itemId, def.room, idx);
          interaction.register({
            id: `ex_${itemId}`,
            type: 'exhibit',
            root: ex.root,
            range: 4.0,
            prompt: () =>
              `Tekan [E] — Pelajari ${ITEMS[itemId].name}${state.studied.has(itemId) ? ' (sudah dipelajari)' : ''}`,
            onUse: () => {
              const it = ITEMS[itemId];
              const first = state.study(itemId);
              if (first) audio.playItemCollect();
              openNarration(
                { tag: `KOLEKSI ${ROOMS[def.room].name.toUpperCase()}`, title: it.title, body: it.body, fact: it.fact },
                checkMainComplete
              );
            }
          });
        });
        hud.showToast(`${ROOMS[def.room].name}: koleksimu kini terpajang di vitrin kaca! Pelajari satu per satu.`);
      } else if (doorId === 'main') {
        hud.showToast('Masuk ke Ruang Tengah (Aula): coba Buku Kuis Budaya Soppeng & buka 3 ruang pamer!');
      }
    } else {
      audio.playSfxTone(165, 0, 0.25, 'sawtooth', 0.14);
      const miss = state.missing(doorId).map((m) => ITEMS[m].name);
      hud.showToast(`Terkunci! Dibutuhkan: ${miss.join(', ')}`);
    }
  }

  bindWorldInteractables(envData);

  hud.bindGLBUpload(async (file) => {
    try {
      if (envData.root) scene.remove(envData.root);
      state = new QuestManager(hud);
      hud.setReplayCutsceneVisible(false);
      envData = await loadVillaEnvironment(scene, pbrAssets, file);
      renderDist.setCullables(envData.cullables || []);
      player.updateEnvironment(envData.colliders, envData.doorColliders);
      bindWorldInteractables(envData);
      refreshShadows();
      hud.showToast(`Berhasil memuat model Blender: ${file.name}`);
    } catch (err) {
      hud.showToast(`Gagal memuat .glb: ${err.message}`);
    }
  });

  function toggleLighting() {
    const label = lighting.toggleAtmosphere();
    kalongSystem.setDuskMode(lighting.isDuskMode);
    streetLamps.setNightMode(lighting.isDuskMode);
    watansoppeng.setNightMode(lighting.isDuskMode);
    renderDist.syncFogWithAtmosphere();
    renderDist.cullObjects(true);
    refreshShadows();
    hud.showToast(`Pencahayaan: ${label}`);
  }

  function toggleMusic() {
    const on = audio.toggleAudio();
    hud.setAudioButtonLabel(on);
    hud.showToast(on ? 'Musik: AKTIF' : 'Musik: MATI');
  }

  function triggerInteraction() {
    if (cutscene.isActive) return;
    if (hud.isInfoModalOpen()) {
      hud.hideModal();
      return;
    }
    if (!hasStartedGame || hud.isModalOpen()) return;
    if (interaction.current) {
      interaction.current.onUse();
    }
  }

  hud.bindStartButton((deviceMode = 'desktop') => {
    hasStartedGame = true;
    player.setDeviceMode(deviceMode);
    if (deviceMode === 'mobile') {
      mobileControls.enable();
      hud.showToast('Mode Handphone aktif: Gunakan Joystick kiri & geser layar untuk menoleh.');
    } else {
      mobileControls.disable();
    }
    audio.startBacksound();
    hud.setAudioButtonLabel(audio.isEnabled);
    player.enterFirstPerson();
  });
  hud.bindModalClose(() => {
    if (player.mode === 'fps' && !cutscene.isActive) player.resumeFirstPerson();
  });
  hud.bindLightingToggle(toggleLighting);
  hud.bindAudioToggle(toggleMusic);
  hud.bindReplayCutscene(() => {
    if (!state.isAllQuestsCompleted()) return;
    hasStartedGame = true;
    cutscene.start();
  });
  hud.bindCameraToggle(() => {
    if (cutscene.isActive) return;
    hasStartedGame = true;
    audio.startBacksound();
    hud.setAudioButtonLabel(audio.isEnabled);
    player.toggleCameraMode();
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === 'e') triggerInteraction();
    else if (key === 'l') toggleLighting();
    else if (key === 'm') toggleMusic();
    else if (key === 'n') {
      const shown = minimap.toggle();
      hud.showToast(shown ? 'Minimap: TAMPIL' : 'Minimap: DISEMBUNYIKAN');
    }
    else if (key === 'v' && state.isAllQuestsCompleted()) {
      hasStartedGame = true;
      cutscene.start();
    } else if (key === 'escape') {
      if (cutscene.isActive) cutscene.stop(true);
      else if (hud.isInfoModalOpen()) hud.hideModal();
    } else if (key === 'c') {
      if (cutscene.isActive) return;
      hasStartedGame = true;
      audio.startBacksound();
      hud.setAudioButtonLabel(audio.isEnabled);
      player.toggleCameraMode();
    }
  });

  renderer.domElement.addEventListener('mousedown', (e) => {
    if (player.isMobileMode) return;
    if (e.button === 0 && player.fpControls.isLocked) {
      triggerInteraction();
    }
  });

  window.addEventListener('error', (ev) => {
    hud.showToast(`Error: ${ev.message || 'Runtime error'}`);
  });
  window.addEventListener('unhandledrejection', (ev) => {
    const msg = ev.reason && ev.reason.message ? ev.reason.message : String(ev.reason || 'Promise error');
    hud.showToast(`Error: ${msg}`);
  });

  const clock = new THREE.Clock();
  const showcaseTarget = new THREE.Vector3(0.0, 6.2, 0.0);
  let frameTick = 0;

  function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    frameTick++;

    const go = envData.gameObjects;

    for (const item of Object.values(go.items)) {
      if (!item.root.visible) continue;
      item.root.rotation.y += delta * 0.9;
      item.root.position.y = item.baseY + Math.sin(elapsed * 1.8 + item.phase) * 0.065;
      item.glow.material.opacity = 0.68 + Math.sin(elapsed * 2.4 + item.phase) * 0.16;
    }

    const inFloor2Gallery =
      hasStartedGame &&
      !cutscene.isActive &&
      player.mode === 'fps' &&
      camera.position.y >= 4.4 &&
      camera.position.x >= -5.6 && camera.position.x <= 5.6 &&
      camera.position.z >= -5.7 && camera.position.z <= 3.35;

    for (const ex of Object.values(go.exhibits)) {
      ex.root.visible = !inFloor2Gallery;
      if (!inFloor2Gallery) {
        ex.root.rotation.y += delta * 0.55;
        ex.root.position.y = ex.baseY + Math.sin(elapsed * 1.4 + ex.phase) * 0.015;
      }
    }

    if (go.cloth) {
      go.cloth.mesh.visible = !inFloor2Gallery;
      if (!inFloor2Gallery) {
        go.cloth.uniforms.uTime.value = elapsed;
      }
    }
    for (const T of go.torches) {
      if (!T.lit) continue;
      const u = T.flame.uniforms;
      u.uTime.value = elapsed;
      u.uLit.value = Math.min(1, u.uLit.value + delta * 2.2);
      T.flame.mesh.rotation.y = Math.atan2(camera.position.x - T.base.x, camera.position.z - T.base.z);
      T.light.intensity = (3.8 + Math.sin(elapsed * 13 + T.index) * 0.65) * u.uLit.value;
    }

    kalongSystem.update(delta, elapsed);
    watansoppeng.update(elapsed);
    celebration.update(delta, elapsed);

    if (cutscene.isActive) {
      cutscene.update(delta);
    } else if (!hasStartedGame) {
      const ang = elapsed * 0.14 - 0.55;
      camera.position.set(
        Math.sin(ang) * 22.0,
        9.2 + Math.sin(elapsed * 0.3) * 0.5,
        Math.cos(ang) * 22.0
      );
      camera.lookAt(showcaseTarget);
    } else {
      player.update(delta);
      const target = hud.isModalOpen() ? null : interaction.update(delta);
      if (target) {
        let promptText = typeof target.prompt === 'function' ? target.prompt() : target.prompt;
        if (player.isMobileMode) {
          promptText = promptText.replace(/Tekan \[E\]\s*—\s*/i, 'Ketuk Aksi — ');
        }
        hud.setInteractPrompt(promptText);
        mobileControls.setInteractAvailable(true);
      } else {
        hud.setInteractPrompt('');
        mobileControls.setInteractAvailable(false);
      }
    }

    if (frameTick % 6 === 0) {
      lighting.updateInteriorLightsByPosition(camera.position);
    }

    minimap.update(camera, state, player.currentFloorY, elapsed);
    renderDist.update();
    renderer.render(scene, camera);
    perfMonitor.tick();
  }

  animate();
}

bootstrap();
