import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';

export class BalanceMeterView {
  public container: Phaser.GameObjects.Container;
  private barGraphics: Phaser.GameObjects.Graphics;
  private needleGraphics: Phaser.GameObjects.Graphics;
  private statusText: Phaser.GameObjects.Text;
  private readonly barWidth = 240;
  private readonly barHeight = 20;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.container = scene.add.container(x, y).setDepth(420);

    const backing = scene.add.graphics();
    backing.fillStyle(GAME_CONFIG.palette.warmCream, 0.96);
    backing.fillRoundedRect(-this.barWidth / 2 - 14, -22, this.barWidth + 28, 56, 16);
    backing.lineStyle(2.5, GAME_CONFIG.palette.roastedOak, 1);
    backing.strokeRoundedRect(-this.barWidth / 2 - 14, -22, this.barWidth + 28, 56, 16);

    this.barGraphics = scene.add.graphics();
    this.drawTrack();

    this.needleGraphics = scene.add.graphics();

    this.statusText = scene.add
      .text(0, 21, 'Nampan Stabil', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '15px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.matchaGreenHex,
      })
      .setOrigin(0.5);

    this.container.add([backing, this.barGraphics, this.needleGraphics, this.statusText]);
    this.update(0, false);
  }

  private drawTrack(): void {
    const hw = this.barWidth / 2;
    const h = this.barHeight;
    const y = -12;

    // Red outer danger zones
    this.barGraphics.fillStyle(GAME_CONFIG.palette.berryRed, 1);
    this.barGraphics.fillRoundedRect(-hw, y, this.barWidth, h, 9);

    // Amber mid caution zones
    const amberHalfW = hw * GAME_CONFIG.waiter.spillThreshold;
    this.barGraphics.fillStyle(GAME_CONFIG.palette.warningAmber, 1);
    this.barGraphics.fillRect(-amberHalfW, y, amberHalfW * 2, h);

    // Green safe center zone
    const greenHalfW = hw * 0.45;
    this.barGraphics.fillStyle(GAME_CONFIG.palette.matchaGreen, 1);
    this.barGraphics.fillRect(-greenHalfW, y, greenHalfW * 2, h);

    // Track outline & center tick
    this.barGraphics.lineStyle(2, GAME_CONFIG.palette.darkEspresso, 0.9);
    this.barGraphics.strokeRoundedRect(-hw, y, this.barWidth, h, 9);
    this.barGraphics.lineBetween(0, y - 3, 0, y + h + 3);
  }

  public update(balance: number, wetSlipActive: boolean): void {
    const clamped = Phaser.Math.Clamp(balance, -1, 1);
    const nx = clamped * (this.barWidth / 2 - 6);

    this.needleGraphics.clear();
    this.needleGraphics.fillStyle(GAME_CONFIG.palette.darkEspresso, 1);
    this.needleGraphics.fillRoundedRect(nx - 5, -18, 10, 32, 4);
    this.needleGraphics.fillStyle(GAME_CONFIG.palette.white, 1);
    this.needleGraphics.fillRoundedRect(nx - 2, -14, 4, 24, 2);

    const absB = Math.abs(clamped);
    if (wetSlipActive) {
      this.statusText
        .setText('Lantai Licin! Nampan Bergoyang!')
        .setColor(GAME_CONFIG.palette.berryRedHex);
    } else if (absB >= GAME_CONFIG.waiter.spillThreshold) {
      this.statusText
        .setText('Hati-hati! Hampir Tumpah!')
        .setColor(GAME_CONFIG.palette.berryRedHex);
    } else if (absB >= 0.45) {
      this.statusText
        .setText('Jaga Keseimbangan...')
        .setColor(GAME_CONFIG.palette.warningAmberHex);
    } else {
      this.statusText
        .setText('Nampan Stabil')
        .setColor(GAME_CONFIG.palette.matchaGreenHex);
    }
  }
}
