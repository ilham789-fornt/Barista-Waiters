import Phaser from 'phaser';
import { GAME_CONFIG, ShiftDefinition, ShiftId } from '../config/gameConfig';
import { gameState } from '../state/GameState';
import { getBestScore, getBestStars } from '../utils/storage';
import {
  createTactileButton,
  drawLockVector,
  drawStarVector,
  formatTime,
} from '../utils/uiHelpers';

export class ShiftSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ShiftSelectScene' });
  }

  public create(): void {
    const { width, height } = GAME_CONFIG.viewport;
    this.cameras.main.fadeIn(240, 44, 26, 17);

    this.add.image(width / 2, height / 2, 'bg_home').setDisplaySize(width, height);

    // Top Header Banner
    const headerG = this.add.graphics();
    headerG.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
    headerG.fillRect(0, 0, width, 96);
    headerG.fillStyle(GAME_CONFIG.palette.darkEspresso, 1);
    headerG.fillRect(0, 94, width, 4);

    createTactileButton(this, 68, 48, 102, 48, 'Kembali', {
      bgColor: GAME_CONFIG.palette.warmCream,
      shadowColor: 0xcab8a2,
      textColor: GAME_CONFIG.palette.darkEspressoHex,
      fontSize: '17px',
      radius: 12,
      onClick: () => this.scene.start('HomeScene'),
    });

    this.add
      .text(width / 2 + 28, 48, 'PILIH SHIFT', {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '28px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 150, 'Pilih jadwal jaga kafe untuk mulai meracik & mengantar', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '18px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(0.5);

    const shiftOrder: ShiftId[] = ['pagi', 'siang', 'malam'];
    shiftOrder.forEach((id, index) => {
      const def = GAME_CONFIG.shifts[id];
      this.createShiftCard(def, 272 + index * 214);
    });
  }

  private createShiftCard(shift: ShiftDefinition, cy: number): void {
    const cardW = 468;
    const cardH = 190;
    const left = 270 - cardW / 2;
    const top = cy - cardH / 2;

    const g = this.add.graphics();
    g.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.22);
    g.fillRoundedRect(left + 4, top + 6, cardW, cardH, 22);

    g.fillStyle(
      shift.playable ? GAME_CONFIG.palette.warmCream : GAME_CONFIG.palette.oatMilk,
      0.98
    );
    g.fillRoundedRect(left, top, cardW, cardH, 22);
    g.lineStyle(3.5, GAME_CONFIG.palette.roastedOak, shift.playable ? 1 : 0.55);
    g.strokeRoundedRect(left, top, cardW, cardH, 22);

    // Difficulty badge pill
    const badgeColor =
      shift.id === 'pagi'
        ? GAME_CONFIG.palette.matchaGreen
        : shift.id === 'siang'
          ? GAME_CONFIG.palette.caramelAmber
          : GAME_CONFIG.palette.berryRed;

    g.fillStyle(badgeColor, 1);
    g.fillRoundedRect(left + 20, top + 18, 114, 28, 10);

    this.add
      .text(left + 77, top + 32, shift.difficultyLabel, {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '14px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.whiteHex,
      })
      .setOrigin(0.5);

    // Shift title
    this.add
      .text(left + 20, top + 68, shift.name, {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '28px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(0, 0.5);

    // Details
    const metaInfo = `Durasi ${formatTime(shift.durationSec)} • Target Bintang 1: ${shift.starThresholds[0]}`;
    this.add
      .text(left + 20, top + 100, shift.description, {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '16px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.roastedOakHex,
      })
      .setOrigin(0, 0.5);

    this.add
      .text(left + 20, top + 126, metaInfo, {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '15px',
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(0, 0.5);

    // Best stars & best score on top-right
    const bestStars = getBestStars(shift.id);
    const bestScore = getBestScore(shift.id);
    if (shift.playable) {
      for (let i = 0; i < 3; i++) {
        drawStarVector(g, left + cardW - 96 + i * 32, top + 36, 13, i < bestStars);
      }
      if (bestScore > 0) {
        this.add
          .text(left + cardW - 22, top + 62, `Rekor: ${bestScore}`, {
            fontFamily: GAME_CONFIG.typography.body,
            fontSize: '14px',
            fontStyle: 'bold',
            color: GAME_CONFIG.palette.roastedOakHex,
          })
          .setOrigin(1, 0.5);
      }

      createTactileButton(this, left + cardW - 88, top + 148, 138, 48, 'Mulai', {
        bgColor: GAME_CONFIG.palette.caramelAmber,
        shadowColor: GAME_CONFIG.palette.caramelAmberDark,
        fontSize: '20px',
        radius: 14,
        onClick: () => {
          gameState.startShift(shift.id);
          this.scene.start('BaristaScene');
        },
      });
    } else {
      drawLockVector(g, left + cardW - 44, top + 38);
      this.add
        .text(left + cardW - 22, top + 150, 'Tahap 2 MVP', {
          fontFamily: GAME_CONFIG.typography.display,
          fontSize: '16px',
          fontStyle: 'bold',
          color: GAME_CONFIG.palette.roastedOakHex,
        })
        .setOrigin(1, 0.5);
    }
  }
}
