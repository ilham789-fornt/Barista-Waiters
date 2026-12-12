import Phaser from 'phaser';
import { GAME_CONFIG, getComboMultiplier } from '../config/gameConfig';
import { gameState } from '../state/GameState';
import { sound } from '../utils/sound';
import {
  createTactileButton,
  drawHeartVector,
  drawPauseVector,
  drawSpeakerVector,
  formatTime,
} from '../utils/uiHelpers';

export interface TopHudOptions {
  showMiniQueue: boolean;
  onRestart: () => void;
  onExitHome: () => void;
}

export class TopHud {
  private scene: Phaser.Scene;
  private options: TopHudOptions;
  private root: Phaser.GameObjects.Container;
  private heartsGraphic: Phaser.GameObjects.Graphics;
  private timerText: Phaser.GameObjects.Text;
  private scoreText: Phaser.GameObjects.Text;
  private comboBadgeBg: Phaser.GameObjects.Graphics;
  private comboText: Phaser.GameObjects.Text;
  private miniQueueContainer: Phaser.GameObjects.Container;
  private miniQueueGraphics: Phaser.GameObjects.Graphics;
  private miniQueueLabel: Phaser.GameObjects.Text;
  private pauseModal: Phaser.GameObjects.Container | null = null;
  private muteIcon: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, options: TopHudOptions) {
    this.scene = scene;
    this.options = options;

    this.root = scene.add.container(0, 0).setDepth(500);

    // Top bar solid warm parchment panel (high contrast, zero glassmorphism slop)
    const barBg = scene.add.graphics();
    barBg.fillStyle(GAME_CONFIG.palette.warmCream, 0.97);
    barBg.fillRect(0, 0, GAME_CONFIG.viewport.width, 84);
    barBg.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
    barBg.fillRect(0, 82, GAME_CONFIG.viewport.width, 4);
    this.root.add(barBg);

    // Pause button (left)
    const pauseBg = scene.add.graphics();
    pauseBg.fillStyle(GAME_CONFIG.palette.oatMilk, 1);
    pauseBg.fillRoundedRect(14, 18, 46, 46, 12);
    pauseBg.lineStyle(2, GAME_CONFIG.palette.darkEspresso, 0.8);
    pauseBg.strokeRoundedRect(14, 18, 46, 46, 12);
    drawPauseVector(pauseBg, 37, 41);
    const pauseZone = scene.add
      .zone(37, 41, 48, 48)
      .setInteractive({ useHandCursor: true });
    pauseZone.on('pointerdown', () => {
      sound.playClick();
      this.togglePauseModal(true);
    });
    this.root.add([pauseBg, pauseZone]);

    // Mute button (next to pause)
    const muteBg = scene.add.graphics();
    muteBg.fillStyle(GAME_CONFIG.palette.oatMilk, 1);
    muteBg.fillRoundedRect(68, 18, 46, 46, 12);
    muteBg.lineStyle(2, GAME_CONFIG.palette.darkEspresso, 0.8);
    muteBg.strokeRoundedRect(68, 18, 46, 46, 12);
    this.muteIcon = scene.add.graphics();
    drawSpeakerVector(this.muteIcon, 91, 41, sound.isMuted());
    const muteZone = scene.add
      .zone(91, 41, 48, 48)
      .setInteractive({ useHandCursor: true });
    muteZone.on('pointerdown', () => {
      const muted = sound.toggleMute();
      this.muteIcon.clear();
      drawSpeakerVector(this.muteIcon, 91, 41, muted);
    });
    this.root.add([muteBg, this.muteIcon, muteZone]);

    // Hearts row (below mute/pause or left-center)
    this.heartsGraphic = scene.add.graphics();
    this.root.add(this.heartsGraphic);

    // Timer pill (center)
    const timerPill = scene.add.graphics();
    timerPill.fillStyle(GAME_CONFIG.palette.darkEspresso, 1);
    timerPill.fillRoundedRect(210, 15, 120, 48, 14);
    timerPill.lineStyle(2, GAME_CONFIG.palette.roastedOak, 1);
    timerPill.strokeRoundedRect(210, 15, 120, 48, 14);
    this.root.add(timerPill);

    this.timerText = scene.add
      .text(270, 39, formatTime(gameState.remainingSec), {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '26px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0.5);
    this.root.add(this.timerText);

    // Score & Combo (right)
    this.scoreText = scene.add
      .text(524, 28, '0', {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '26px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(1, 0.5);

    this.comboBadgeBg = scene.add.graphics();
    this.comboText = scene.add
      .text(520, 61, 'x1.0', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '16px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(1, 0.5);

    this.root.add([this.scoreText, this.comboBadgeBg, this.comboText]);

    // Mini queue patience strip (shown during Waiter POV so player tracks waiting bar tickets)
    this.miniQueueContainer = scene.add.container(0, 88);
    this.miniQueueGraphics = scene.add.graphics();
    this.miniQueueLabel = scene.add
      .text(16, 13, 'Antrean Bar:', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '15px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0, 0.5);
    this.miniQueueContainer.add([this.miniQueueGraphics, this.miniQueueLabel]);
    this.miniQueueContainer.setVisible(options.showMiniQueue);
    this.root.add(this.miniQueueContainer);

    this.refresh();
  }

  public refresh(): void {
    // Update timer
    this.timerText.setText(formatTime(gameState.remainingSec));
    if (gameState.remainingSec <= 15) {
      this.timerText.setColor(GAME_CONFIG.palette.berryRedHex);
    } else if (gameState.remainingSec <= 30) {
      this.timerText.setColor(GAME_CONFIG.palette.warningAmberHex);
    } else {
      this.timerText.setColor(GAME_CONFIG.palette.warmCreamHex);
    }

    // Update hearts (Shift Pagi has null hearts -> show SANTAI pill instead)
    this.heartsGraphic.clear();
    if (gameState.maxHearts === null) {
      this.heartsGraphic.fillStyle(GAME_CONFIG.palette.matchaGreen, 1);
      this.heartsGraphic.fillRoundedRect(122, 26, 78, 30, 10);
      // Draw tiny calm check badge inside via simple tick
      this.heartsGraphic.lineStyle(3, GAME_CONFIG.palette.warmCream, 1);
      this.heartsGraphic.lineBetween(134, 41, 140, 47);
      this.heartsGraphic.lineBetween(140, 47, 152, 34);
      // Horizontal line representing steady shift
      this.heartsGraphic.lineBetween(160, 41, 188, 41);
    } else {
      const total = gameState.maxHearts;
      const current = gameState.hearts ?? 0;
      const spacing = 22;
      const startX = 128;
      for (let i = 0; i < total; i++) {
        drawHeartVector(this.heartsGraphic, startX + i * spacing, 41, 18, i < current);
      }
    }

    // Update score & combo
    this.scoreText.setText(String(gameState.score));
    const mult = getComboMultiplier(Math.max(1, gameState.combo));
    const comboStr = gameState.combo >= 2 ? `Combo ${gameState.combo} • x${mult.toFixed(1)}` : `x${mult.toFixed(1)}`;
    this.comboText.setText(comboStr);

    this.comboBadgeBg.clear();
    const badgeColor =
      mult >= 2
        ? GAME_CONFIG.palette.berryRed
        : mult >= 1.5
          ? GAME_CONFIG.palette.caramelAmber
          : GAME_CONFIG.palette.roastedOak;
    const pillW = Math.max(58, this.comboText.width + 18);
    this.comboBadgeBg.fillStyle(badgeColor, 1);
    this.comboBadgeBg.fillRoundedRect(528 - pillW, 49, pillW, 24, 10);

    // Update mini queue strip when in Waiter POV
    if (this.options.showMiniQueue) {
      this.miniQueueGraphics.clear();
      this.miniQueueGraphics.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.88);
      this.miniQueueGraphics.fillRect(0, 0, GAME_CONFIG.viewport.width, 26);

      const tickets = gameState.tickets;
      if (tickets.length === 0) {
        this.miniQueueLabel.setText('Antrean Bar: Kosong');
      } else {
        this.miniQueueLabel.setText(`Antrean Bar (${tickets.length}/3):`);
        tickets.forEach((ticket, idx) => {
          const ratio = Math.max(0, ticket.patienceRemainingSec / ticket.maxPatienceSec);
          const bx = 178 + idx * 116;
          const bw = 104;
          const bh = 12;
          const by = 7;
          this.miniQueueGraphics.fillStyle(GAME_CONFIG.palette.oatMilk, 0.35);
          this.miniQueueGraphics.fillRoundedRect(bx, by, bw, bh, 5);
          const barColor =
            ratio > 0.5
              ? GAME_CONFIG.palette.matchaGreenLight
              : ratio > 0.25
                ? GAME_CONFIG.palette.warningAmber
                : GAME_CONFIG.palette.berryRed;
          this.miniQueueGraphics.fillStyle(barColor, 1);
          this.miniQueueGraphics.fillRoundedRect(bx, by, Math.max(4, bw * ratio), bh, 5);
        });
      }
    }
  }

  public togglePauseModal(open: boolean): void {
    gameState.isPaused = open;
    if (open) {
      sound.stopPour();
      if (this.pauseModal) {
        this.pauseModal.setVisible(true);
        return;
      }

      const modal = this.scene.add.container(0, 0).setDepth(950);
      const overlay = this.scene.add
        .rectangle(270, 480, 540, 960, GAME_CONFIG.palette.darkEspresso, 0.72)
        .setInteractive();

      const card = this.scene.add.graphics();
      card.fillStyle(GAME_CONFIG.palette.warmCream, 1);
      card.fillRoundedRect(75, 280, 390, 380, 24);
      card.lineStyle(4, GAME_CONFIG.palette.roastedOak, 1);
      card.strokeRoundedRect(75, 280, 390, 380, 24);

      const title = this.scene.add
        .text(270, 332, 'PERMAINAN DIJEDA', {
          fontFamily: GAME_CONFIG.typography.display,
          fontSize: '28px',
          fontStyle: 'bold',
          color: GAME_CONFIG.palette.darkEspressoHex,
        })
        .setOrigin(0.5);

      const btnResume = createTactileButton(this.scene, 270, 420, 280, 58, 'Lanjutkan', {
        bgColor: GAME_CONFIG.palette.matchaGreen,
        shadowColor: 0x29662c,
        onClick: () => this.togglePauseModal(false),
      });

      const btnRestart = createTactileButton(this.scene, 270, 496, 280, 58, 'Ulangi Shift', {
        bgColor: GAME_CONFIG.palette.caramelAmber,
        shadowColor: GAME_CONFIG.palette.caramelAmberDark,
        onClick: () => {
          this.togglePauseModal(false);
          this.options.onRestart();
        },
      });

      const btnHome = createTactileButton(this.scene, 270, 572, 280, 58, 'Menu Utama', {
        bgColor: GAME_CONFIG.palette.roastedOak,
        shadowColor: GAME_CONFIG.palette.roastedOakDark,
        onClick: () => {
          this.togglePauseModal(false);
          this.options.onExitHome();
        },
      });

      modal.add([
        overlay,
        card,
        title,
        btnResume.container,
        btnRestart.container,
        btnHome.container,
      ]);
      this.pauseModal = modal;
    } else if (this.pauseModal) {
      this.pauseModal.setVisible(false);
    }
  }
}
