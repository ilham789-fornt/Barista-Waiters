import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { registerProceduralIngredientTextures } from '../utils/proceduralTextures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    const { width, height } = GAME_CONFIG.viewport;

    // Warm Cafe splash screen background
    this.cameras.main.setBackgroundColor(GAME_CONFIG.palette.warmCreamHex);

    const card = this.add.graphics();
    card.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
    card.fillRoundedRect(width / 2 - 170, height / 2 - 160, 340, 120, 22);
    card.lineStyle(4, GAME_CONFIG.palette.darkEspresso, 0.9);
    card.strokeRoundedRect(width / 2 - 170, height / 2 - 160, 340, 120, 22);

    this.add
      .text(width / 2, height / 2 - 116, 'BARISTA & WAITERS', {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '28px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 - 74, 'COFFE RUSH Mini-Game', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '17px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.oatMilkHex,
      })
      .setOrigin(0.5);

    // Loading bar frame
    const barW = 320;
    const barH = 26;
    const barX = width / 2 - barW / 2;
    const barY = height / 2 + 12;

    const frame = this.add.graphics();
    frame.fillStyle(GAME_CONFIG.palette.oatMilk, 1);
    frame.fillRoundedRect(barX, barY, barW, barH, 12);
    frame.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.85);
    frame.strokeRoundedRect(barX, barY, barW, barH, 12);

    const fill = this.add.graphics();
    const statusText = this.add
      .text(width / 2, barY + 48, 'Menyiapkan meja bar... 0%', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '17px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      fill.clear();
      fill.fillStyle(GAME_CONFIG.palette.caramelAmber, 1);
      fill.fillRoundedRect(barX + 4, barY + 4, Math.max(10, (barW - 8) * value), barH - 8, 9);
      statusText.setText(`Menyiapkan meja bar... ${Math.round(value * 100)}%`);
    });

    // Preload all WebP assets from public/assets
    this.load.image('bg_home', 'assets/backgrounds/bg_home.webp');
    this.load.image('bg_bar_pov', 'assets/backgrounds/bg_bar_pov.webp');
    this.load.image('bg_hallway_pov', 'assets/backgrounds/bg_hallway_pov.webp');

    this.load.image('cup_empty', 'assets/barista/cup_empty.webp');
    this.load.image('espresso_machine_idle', 'assets/barista/espresso_machine_idle.webp');
    this.load.image('espresso_machine_brewing', 'assets/barista/espresso_machine_brewing.webp');
    this.load.image('ice_cube', 'assets/barista/ice_cube.webp');
    this.load.image('ing_gula_aren', 'assets/barista/ing_gula_aren.webp');
    this.load.image('ing_ice_bucket', 'assets/barista/ice_cube.webp');
    this.load.image('ing_matcha', 'assets/barista/ing_matcha.webp');
    this.load.image('ing_milk_pitcher', 'assets/barista/ing_milk_pitcher.webp');
    this.load.image('ing_spoon', 'assets/barista/ing_spoon.webp');
    this.load.image('ing_water_pitcher', 'assets/barista/ing_water_pitcher.webp');
    this.load.image('btn_trash', 'assets/barista/btn_trash.webp');
  }

  public create(): void {
    registerProceduralIngredientTextures(this);
    this.time.delayedCall(220, () => {
      this.scene.start('HomeScene');
    });
  }
}
