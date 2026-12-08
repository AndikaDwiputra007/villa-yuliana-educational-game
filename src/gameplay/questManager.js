import {
  ITEMS,
  ITEM_ORDER,
  DOORS,
  ROOM_DOORS,
  SCORE,
  TOTAL_EXHIBITS,
  PART_IDS,
  TORCH_COUNT,
  QUIZ
} from '../data/culturalData.js';

export class QuestManager {
  constructor(hud) {
    this.hud = hud;
    this.reset();
  }

  reset() {
    this.inventory = new Set();
    this.consumed = new Set();
    this.unlocked = new Set();
    this.studied = new Set();
    this.parts = new Set();
    this.torches = new Set();
    this.quiz = { done: false, correct: 0, total: QUIZ.length };
    this.score = 0;
    this.ended = false;
    this.allQuestsCutsceneTriggered = false;

    this.sideFlags = {
      part: false,
      quiz: false,
      torch: false
    };

    this.syncHUD();
  }

  _add(points) {
    this.score += points;
  }

  has(id) {
    return this.inventory.has(id) || this.consumed.has(id);
  }

  collect(id) {
    if (!ITEMS[id] || this.has(id)) return false;
    this.inventory.add(id);
    this._add(SCORE.item);
    this.syncHUD();
    return true;
  }

  missing(doorId) {
    return DOORS[doorId].requires.filter((r) => !this.inventory.has(r));
  }

  canUnlock(doorId) {
    return !this.unlocked.has(doorId) && this.missing(doorId).length === 0;
  }

  unlock(doorId) {
    if (!this.canUnlock(doorId)) return false;
    for (const r of DOORS[doorId].requires) {
      this.inventory.delete(r);
      this.consumed.add(r);
    }
    this.unlocked.add(doorId);
    this._add(SCORE.door);
    this.syncHUD();
    return true;
  }

  study(id) {
    if (this.studied.has(id)) return false;
    this.studied.add(id);
    this._add(SCORE.exhibit);
    this.syncHUD();
    return true;
  }

  inspectPart(partId) {
    if (this.parts.has(partId)) return { first: false, sideCompleted: null };
    this.parts.add(partId);
    this._add(SCORE.part);

    let sideCompleted = null;
    if (this.parts.size >= PART_IDS.length && !this.sideFlags.part) {
      this.sideFlags.part = true;
      sideCompleted = {
        title: `Cari Papan Informasi (${PART_IDS.length}/${PART_IDS.length})`,
        subtitle: 'Seluruh papan informasi arsitektur Villa Yuliana telah ditemukan dan diperiksa!'
      };
    }
    this.syncHUD();
    return { first: true, sideCompleted };
  }

  lightTorch(torchIdx) {
    if (this.torches.has(torchIdx)) return { first: false, sideCompleted: null };
    this.torches.add(torchIdx);
    this._add(SCORE.torch);

    let sideCompleted = null;
    if (this.torches.size >= TORCH_COUNT && !this.sideFlags.torch) {
      this.sideFlags.torch = true;
      sideCompleted = {
        title: `Nyalakan Obor (${TORCH_COUNT}/${TORCH_COUNT})`,
        subtitle: 'Kedua obor kaki tangga Villa Yuliana telah menyala terang!'
      };
    }
    this.syncHUD();
    return { first: true, sideCompleted };
  }

  finishQuiz(correct) {
    if (this.quiz.done) return { first: false, passed: true, sideCompleted: null };
    const passed = correct >= this.quiz.total;
    this.quiz.correct = correct;
    if (!passed) {
      this.syncHUD();
      return { first: false, passed: false, sideCompleted: null };
    }

    this.quiz.done = true;
    this._add(correct * SCORE.quizCorrect);

    let sideCompleted = null;
    if (!this.sideFlags.quiz) {
      this.sideFlags.quiz = true;
      sideCompleted = {
        title: `Kuis Budaya Soppeng (${correct}/${this.quiz.total})`,
        subtitle: 'Semua jawaban benar! Buku Kuis Budaya Soppeng telah diselesaikan dengan sempurna.'
      };
    }
    this.syncHUD();
    return { first: true, passed: true, sideCompleted };
  }

  groupCount(doorId) {
    return DOORS[doorId].requires.filter((r) => this.has(r)).length;
  }

  isMainComplete() {
    return (
      this.unlocked.has('main') &&
      ROOM_DOORS.every((d) => this.unlocked.has(d)) &&
      this.studied.size >= TOTAL_EXHIBITS
    );
  }

  finishMain() {
    if (this.ended) return false;
    this.ended = true;
    this._add(SCORE.mainBonus);
    this.syncHUD();
    return true;
  }

  sideDoneCount() {
    let n = 0;
    if (this.parts.size >= PART_IDS.length) n++;
    if (this.quiz.done) n++;
    if (this.torches.size >= TORCH_COUNT) n++;
    return n;
  }

  isAllQuestsCompleted() {
    return this.isMainComplete() && this.sideDoneCount() >= 3;
  }

  checkAndMarkAllQuestsComplete() {
    if (this.isAllQuestsCompleted() && !this.allQuestsCutsceneTriggered) {
      this.allQuestsCutsceneTriggered = true;
      return true;
    }
    return false;
  }

  getQuests() {
    const d = DOORS;
    const main = [
      {
        id: 'm1',
        done: this.unlocked.has('main'),
        title: 'Temukan Kunci Villa & buka Pintu Utama',
        progress: this.unlocked.has('main') || this.inventory.has('kunci_villa') ? '1/1' : '0/1',
        hint: d.main.hint
      },
      ...ROOM_DOORS.map((id) => ({
        id: `m_${id}`,
        done: this.unlocked.has(id),
        title: `Buka ${d[id].roomName}`,
        progress: `${this.groupCount(id)}/3`,
        hint: d[id].hint
      })),
      {
        id: 'm_study',
        done: this.studied.size >= TOTAL_EXHIBITS,
        title: 'Pelajari seluruh koleksi museum',
        progress: `${this.studied.size}/${TOTAL_EXHIBITS}`,
        hint: 'Dekati vitrin di tiap ruang & kain sutra lalu tekan E.'
      }
    ];

    const side = [
      {
        id: 's_part',
        done: this.parts.size >= PART_IDS.length,
        title: 'Cari Papan Informasi',
        progress: `${this.parts.size}/${PART_IDS.length}`
      },
      {
        id: 's_quiz',
        done: this.quiz.done,
        title: 'Buku Kuis Budaya Soppeng',
        progress: this.quiz.done
          ? `${this.quiz.total}/${this.quiz.total}`
          : `${this.quiz.correct}/${this.quiz.total}`
      },
      {
        id: 's_torch',
        done: this.torches.size >= TORCH_COUNT,
        title: 'Nyalakan Obor',
        progress: `${this.torches.size}/${TORCH_COUNT}`
      }
    ];

    return { main, side };
  }

  summary() {
    return {
      score: this.score,
      studied: this.studied.size,
      totalExhibits: TOTAL_EXHIBITS,
      sideDone: this.sideDoneCount(),
      quiz: { ...this.quiz },
      items: ITEM_ORDER.filter((id) => this.has(id)).length
    };
  }

  syncHUD() {
    if (!this.hud) return;
    const heldItems = [...this.inventory].map((id) => ({
      id,
      name: ITEMS[id].name,
      icon: ITEMS[id].icon || '✦'
    }));
    this.hud.updateInventory(heldItems);
    this.hud.updateQuestTracker(this.getQuests(), this.score);
  }
}
