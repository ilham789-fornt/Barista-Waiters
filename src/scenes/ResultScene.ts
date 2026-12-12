import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { gameState } from '../state/GameState';
import { sound } from '../utils/sound';
import { saveBestScore, saveBestStars } from '../utils/storage';
import { createTactileButton, drawStarVector } from '../utils/uiHelpers';

export class ResultScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ResultScene' });
  }

  public create(): void {
    const { width, height } = GAME_CONFIG.viewport;
    sound.stopPour();
    this.cameras.main.fadeIn(300, 44, 26, 17);

    this.add.image(width / 2, height / 2, 'bg_home').setDisplaySize(width, height);

    const shift = gameState.getShiftConfig();
    const stars = gameState.computeStars();
    const badge = gameState.computeBadge();
    const won = stars >= 1;

    saveBestStars(gameState.shiftId, stars);
    saveBestScore(gameState.shiftId, gameState.score);

    // Main result parchment card
    const card = this.add.graphics();
    card.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.25);
    card.fillRoundedRect(38, 66, 464, 710, 26);
    card.fillStyle(GAME_CONFIG.palette.warmCream, 0.99);
    card.fillRoundedRect(34, 60, 464, 710, 26);
    card.lineStyle(4, GAME_CONFIG.palette.roastedOak, 1);
    card.strokeRoundedRect(34, 60, 464, 710, 26);

    // Top result header
    const headerColor = won
      ? GAME_CONFIG.palette.matchaGreen
      : GAME_CONFIG.palette.berryRed;
    card.fillStyle(headerColor, 1);
    card.fillRoundedRect(34, 60, 464, 88, { tl: 26, tr: 26, bl: 0, br: 0 });

    const headerTitle = won
      ? 'SHIFT SELESAI!'
      : gameState.endReason === 'no_hearts'
        ? 'HATI KAFE HABIS'
        : 'BELUM CAPAI TARGET';

    this.add
      .text(width / 2, 95, headerTitle, {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '30px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.whiteHex,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 128, shift.name, {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '17px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0.5);

    // Animated Stars (1-3)
    const starPositions = [width / 2 - 86, width / 2, width / 2 + 86];
    starPositions.forEach((sx, idx) => {
      const sy = idx === 1 ? 202 : 216;
      const earned = idx < stars;
      const starContainer = this.add.container(sx, sy);
      const sg = this.add.graphics();
      drawStarVector(sg, 0, 0, idx === 1 ? 36 : 30, earned);
      starContainer.add(sg);

      if (earned) {
        starContainer.setScale(0.1);
        this.time.delayedCall(180 + idx * 210, () => {
          sound.playStarPop(idx);
          this.tweens.add({
            targets: starContainer,
            scale: 1,
            duration: 320,
            ease: 'Back.easeOut',
          });
        });
      }
    });

    // Final Score Block
    this.add
      .text(width / 2, 272, 'TOTAL SKOR', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '16px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.roastedOakHex,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 316, String(gameState.score), {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '50px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(0.5);

    const [s1, s2, s3] = shift.starThresholds;
    this.add
      .text(width / 2, 356, `Target Bintang:  1 (${s1})  •  2 (${s2})  •  3 (${s3})`, {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '15px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.roastedOakHex,
      })
      .setOrigin(0.5);

    // Contribution Breakdown: Barista vs Waiter
    card.fillStyle(GAME_CONFIG.palette.oatMilk, 0.72);
    card.fillRoundedRect(58, 384, 416, 174, 18);

    const avgAcc =
      gameState.baristaBrewCount > 0
        ? Math.round((gameState.baristaAccuracySum / gameState.baristaBrewCount) * 100)
        : 0;

    const rows = [
      {
        label: 'Akurasi Barista',
        value: `${avgAcc}%  (${gameState.baristaScoreTotal} poin)`,
      },
      {
        label: 'Pengantaran Waiter',
        value: `${gameState.ordersDelivered} terkirim  (${gameState.waiterScoreTotal} poin)`,
      },
      {
        label: 'Pesanan Perfect',
        value: `${gameState.baristaPerfectCount} gelas`,
      },
      {
        label: 'Combo Tertinggi',
        value: `${gameState.maxCombo} beruntun`,
      },
    ];

    rows.forEach((row, i) => {
      const ry = 412 + i * 38;
      this.add
        .text(78, ry, row.label, {
          fontFamily: GAME_CONFIG.typography.body,
          fontSize: '17px',
          fontStyle: 'bold',
          color: GAME_CONFIG.palette.darkEspressoHex,
        })
        .setOrigin(0, 0.5);

      this.add
        .text(454, ry, row.value, {
          fontFamily: GAME_CONFIG.typography.display,
          fontSize: '18px',
          fontStyle: 'bold',
          color: GAME_CONFIG.palette.roastedOakHex,
        })
        .setOrigin(1, 0.5);
    });

    // Fun Performance Badge
    card.fillStyle(badge.color, 1);
    card.fillRoundedRect(58, 582, 416, 82, 18);

    this.add
      .text(width / 2, 608, `GELAR: ${badge.title.toUpperCase()}`, {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '21px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.whiteHex,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 640, badge.subtitle, {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '15px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0.5);

    // Action buttons: Main Lagi & Menu Utama
    createTactileButton(this, width / 2, 824, 344, 64, 'Main Lagi', {
      bgColor: GAME_CONFIG.palette.caramelAmber,
      shadowColor: GAME_CONFIG.palette.caramelAmberDark,
      fontSize: '24px',
      radius: 18,
      onClick: () => {
        gameState.startShift(gameState.shiftId);
        this.scene.start('BaristaScene');
      },
    });

    createTactileButton(this, width / 2, 902, 344, 56, 'Menu Utama', {
      bgColor: GAME_CONFIG.palette.warmCream,
      shadowColor: 0xc9b7a1,
      textColor: GAME_CONFIG.palette.darkEspressoHex,
      fontSize: '20px',
      radius: 16,
      onClick: () => {
        this.scene.start('HomeScene');
      },
    });
  }
}
