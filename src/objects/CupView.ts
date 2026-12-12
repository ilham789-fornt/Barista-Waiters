import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { LiquidLayer } from '../state/GameState';

/**
 * Renders the active working cup in BaristaScene using cup_empty.webp (512x512, origin 0.5, 1)
 * with tapered layered liquids, floating ice cubes, high-contrast Green Target Zone,
 * pour stream, stir spoon animation, and swipe-up Counter prompt.
 */
export class CupView {
  public container: Phaser.GameObjects.Container;
  private scene: Phaser.Scene;
  private cupSprite: Phaser.GameObjects.Image;
  private liquidGraphics: Phaser.GameObjects.Graphics;
  private streamGraphics: Phaser.GameObjects.Graphics;
  private targetZoneGraphics: Phaser.GameObjects.Graphics;
  private targetLabel: Phaser.GameObjects.Text;
  private iceContainer: Phaser.GameObjects.Container;
  private toppingGraphics: Phaser.GameObjects.Graphics;
  private spoonSprite: Phaser.GameObjects.Image;
  private swipePrompt: Phaser.GameObjects.Container;
  private swipePromptTween: Phaser.Tweens.Tween | null = null;

  // Measured geometry of cup_empty.webp (512x512) scaled to displaySize 260x260 with origin(0.5, 1)
  private readonly cupDisplaySize = 260;
  private readonly innerBottomY = -28; // inside bottom of glass relative to container bottom (0)
  private readonly innerTopY = -205;   // inside rim top of glass relative to container bottom (0)
  private readonly innerBottomHalfW = 43;
  private readonly innerTopHalfW = 60;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.container = scene.add.container(x, y).setDepth(220);

    // Table contact shadow under cup
    const shadow = scene.add.graphics();
    shadow.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.32);
    shadow.fillEllipse(0, -6, 128, 24);

    this.streamGraphics = scene.add.graphics();
    this.liquidGraphics = scene.add.graphics();
    this.iceContainer = scene.add.container(0, 0);
    this.toppingGraphics = scene.add.graphics();

    // Glass sprite on top with origin(0.5, 1) per AGENTS.md spec
    this.cupSprite = scene.add
      .image(0, 0, 'cup_empty')
      .setOrigin(0.5, 1)
      .setDisplaySize(this.cupDisplaySize, this.cupDisplaySize);

    // Stirring spoon (hidden until stir step)
    this.spoonSprite = scene.add
      .image(0, -145, 'ing_spoon')
      .setOrigin(0.5, 0.8)
      .setDisplaySize(130, 130)
      .setAngle(16)
      .setVisible(false);

    // High-contrast Target Green Zone indicator overlay
    this.targetZoneGraphics = scene.add.graphics();
    this.targetLabel = scene.add
      .text(84, -120, '', {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '18px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
        backgroundColor: GAME_CONFIG.palette.matchaGreenHex,
        padding: { left: 8, right: 8, top: 3, bottom: 3 },
      })
      .setOrigin(0, 0.5)
      .setVisible(false);

    // Swipe-up prompt when cup is ready for Counter
    this.swipePrompt = this.buildSwipePrompt();
    this.swipePrompt.setVisible(false);

    this.container.add([
      shadow,
      this.streamGraphics,
      this.liquidGraphics,
      this.iceContainer,
      this.toppingGraphics,
      this.spoonSprite,
      this.cupSprite,
      this.targetZoneGraphics,
      this.targetLabel,
      this.swipePrompt,
    ]);
  }

  private buildSwipePrompt(): Phaser.GameObjects.Container {
    const prompt = this.scene.add.container(0, -245);
    const bg = this.scene.add.graphics();
    bg.fillStyle(GAME_CONFIG.palette.caramelAmber, 1);
    bg.fillRoundedRect(-118, -22, 236, 42, 14);
    bg.lineStyle(3, GAME_CONFIG.palette.warmCream, 1);
    bg.strokeRoundedRect(-118, -22, 236, 42, 14);

    // Upward vector chevron (no emoji)
    bg.lineStyle(3.5, GAME_CONFIG.palette.white, 1);
    bg.lineBetween(-96, 4, -88, -6);
    bg.lineBetween(-88, -6, -80, 4);

    const text = this.scene.add
      .text(10, -1, 'Geser ke Counter!', {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '19px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.whiteHex,
      })
      .setOrigin(0.5);

    prompt.add([bg, text]);
    return prompt;
  }

  private levelToY(level: number): number {
    const clamped = Math.max(0, Math.min(1.06, level));
    return Phaser.Math.Linear(this.innerBottomY, this.innerTopY, clamped);
  }

  private levelToHalfWidth(level: number): number {
    const clamped = Math.max(0, Math.min(1.06, level));
    return Phaser.Math.Linear(this.innerBottomHalfW, this.innerTopHalfW, clamped);
  }

  public renderLiquids(
    layers: LiquidLayer[],
    activePour?: { color: number; fromLevel: number; currentLevel: number } | null,
    stirred = false
  ): void {
    this.liquidGraphics.clear();
    this.streamGraphics.clear();

    const allLayers: { color: number; fromLevel: number; toLevel: number }[] = [...layers];
    if (activePour && activePour.currentLevel > activePour.fromLevel) {
      allLayers.push({
        color: activePour.color,
        fromLevel: activePour.fromLevel,
        toLevel: activePour.currentLevel,
      });
    }

    if (allLayers.length === 0) return;

    // If stirred (e.g. Matcha Latte), blend layers gently into unified creamy tone
    if (stirred && allLayers.length >= 2) {
      const blendedColor = this.blendLayerColors(allLayers);
      const maxLvl = allLayers[allLayers.length - 1].toLevel;
      this.drawLiquidBand(0, maxLvl, blendedColor, true);
      return;
    }

    allLayers.forEach((layer, idx) => {
      const isTop = idx === allLayers.length - 1;
      this.drawLiquidBand(layer.fromLevel, layer.toLevel, layer.color, isTop);
    });

    // Draw pour stream falling from above into top liquid surface
    if (activePour) {
      const topY = this.levelToY(activePour.currentLevel);
      this.streamGraphics.fillStyle(activePour.color, 0.92);
      this.streamGraphics.fillRoundedRect(-5, -285, 10, Math.max(10, topY - -285), 5);
      // Foam ripple ring at impact point
      this.streamGraphics.fillStyle(GAME_CONFIG.palette.white, 0.45);
      this.streamGraphics.fillEllipse(0, topY, 26, 8);
    }
  }

  private blendLayerColors(layers: { color: number; fromLevel: number; toLevel: number }[]): number {
    let r = 0;
    let g = 0;
    let b = 0;
    let totalWeight = 0;
    for (const l of layers) {
      const w = Math.max(0.05, l.toLevel - l.fromLevel);
      const c = Phaser.Display.Color.IntegerToColor(l.color);
      r += c.red * w;
      g += c.green * w;
      b += c.blue * w;
      totalWeight += w;
    }
    return Phaser.Display.Color.GetColor(
      Math.round(r / totalWeight),
      Math.round(g / totalWeight),
      Math.round(b / totalWeight)
    );
  }

  private drawLiquidBand(fromLvl: number, toLvl: number, color: number, drawMeniscus: boolean): void {
    const yBottom = this.levelToY(fromLvl);
    const yTop = this.levelToY(toLvl);
    const wBottom = this.levelToHalfWidth(fromLvl);
    const wTop = this.levelToHalfWidth(toLvl);

    this.liquidGraphics.fillStyle(color, 0.92);
    this.liquidGraphics.fillPoints(
      [
        new Phaser.Math.Vector2(-wBottom, yBottom),
        new Phaser.Math.Vector2(wBottom, yBottom),
        new Phaser.Math.Vector2(wTop, yTop),
        new Phaser.Math.Vector2(-wTop, yTop),
      ],
      true
    );

    if (drawMeniscus) {
      const lighter = Phaser.Display.Color.IntegerToColor(color).lighten(18).color;
      this.liquidGraphics.fillStyle(lighter, 0.92);
      this.liquidGraphics.fillEllipse(0, yTop, wTop * 2, 12);
    }
  }

  public renderTargetZone(targetLevel: number | null, currentLevel: number): void {
    this.targetZoneGraphics.clear();

    if (targetLevel === null) {
      this.targetLabel.setVisible(false);
      return;
    }

    const tol = GAME_CONFIG.core.perfectTolerance;
    const minLvl = Math.max(0.04, targetLevel - tol);
    const maxLvl = Math.min(0.98, targetLevel + tol);

    const yBottom = this.levelToY(minLvl);
    const yTop = this.levelToY(maxLvl);
    const yCenter = this.levelToY(targetLevel);
    const wCenter = this.levelToHalfWidth(targetLevel);

    const isInside = Math.abs(currentLevel - targetLevel) <= tol;

    // Green translucent band across cup + crisp high-contrast boundary lines
    this.targetZoneGraphics.fillStyle(
      isInside ? GAME_CONFIG.palette.matchaGreenLight : GAME_CONFIG.palette.matchaGreen,
      isInside ? 0.55 : 0.34
    );
    this.targetZoneGraphics.fillRect(-wCenter - 8, yTop, (wCenter + 8) * 2, yBottom - yTop);

    // Outer dark border + crisp cream dashed guide at exact center
    this.targetZoneGraphics.lineStyle(4, GAME_CONFIG.palette.darkEspresso, 0.9);
    this.targetZoneGraphics.lineBetween(-wCenter - 10, yCenter, wCenter + 14, yCenter);
    this.targetZoneGraphics.lineStyle(2, GAME_CONFIG.palette.warmCream, 1);
    this.targetZoneGraphics.lineBetween(-wCenter - 10, yCenter, wCenter + 14, yCenter);

    // Pointer triangle on right edge
    this.targetZoneGraphics.fillStyle(GAME_CONFIG.palette.matchaGreen, 1);
    this.targetZoneGraphics.fillTriangle(
      wCenter + 12,
      yCenter,
      wCenter + 24,
      yCenter - 8,
      wCenter + 24,
      yCenter + 8
    );

    this.targetLabel
      .setText(`${Math.round(targetLevel * 100)}%`)
      .setPosition(wCenter + 28, yCenter)
      .setVisible(true);
  }

  public addIceVisual(countIndex: number, liquidLevel: number): void {
    const surfaceY = this.levelToY(Math.max(0.28, liquidLevel));
    const offsets = [
      { x: -18, y: 4, angle: -15 },
      { x: 18, y: 10, angle: 22 },
      { x: 0, y: 18, angle: -6 },
    ];
    const slot = offsets[countIndex % offsets.length];
    const cube = this.scene.add
      .image(slot.x, -260, 'ice_cube')
      .setDisplaySize(44, 44)
      .setAngle(slot.angle);
    this.iceContainer.add(cube);

    this.scene.tweens.add({
      targets: cube,
      y: surfaceY + slot.y,
      duration: 220,
      ease: 'Bounce.easeOut',
    });
  }

  public addCaramelVisual(liquidLevel: number): void {
    const surfaceY = this.levelToY(Math.max(0.35, liquidLevel));
    const halfW = this.levelToHalfWidth(Math.max(0.35, liquidLevel)) * 0.78;
    this.toppingGraphics.clear();
    this.toppingGraphics.lineStyle(5, 0xd97724, 0.95);
    this.toppingGraphics.beginPath();
    this.toppingGraphics.moveTo(-halfW, surfaceY - 2);
    this.toppingGraphics.lineTo(-halfW * 0.45, surfaceY + 8);
    this.toppingGraphics.lineTo(0, surfaceY - 3);
    this.toppingGraphics.lineTo(halfW * 0.45, surfaceY + 8);
    this.toppingGraphics.lineTo(halfW, surfaceY - 2);
    this.toppingGraphics.strokePath();

    this.toppingGraphics.lineStyle(3, 0xf2b705, 0.85);
    this.toppingGraphics.beginPath();
    this.toppingGraphics.moveTo(-halfW * 0.7, surfaceY + 6);
    this.toppingGraphics.lineTo(0, surfaceY + 12);
    this.toppingGraphics.lineTo(halfW * 0.7, surfaceY + 6);
    this.toppingGraphics.strokePath();
  }

  public addLemonVisual(liquidLevel: number): void {
    const surfaceY = this.levelToY(Math.max(0.35, liquidLevel));
    const lemon = this.scene.add
      .image(16, -260, 'lemon_slice')
      .setDisplaySize(58, 58)
      .setAngle(-18);
    this.iceContainer.add(lemon);

    this.scene.tweens.add({
      targets: lemon,
      y: surfaceY + 14,
      duration: 240,
      ease: 'Bounce.easeOut',
    });
  }

  public showSpoon(visible: boolean): void {
    this.spoonSprite.setVisible(visible);
  }

  public animateStirSwing(direction: number): void {
    this.spoonSprite.setVisible(true);
    this.scene.tweens.add({
      targets: this.spoonSprite,
      x: direction * 24,
      angle: direction * 22,
      duration: 110,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
  }

  public setReadyToSend(ready: boolean): void {
    this.swipePrompt.setVisible(ready);
    if (ready) {
      if (!this.swipePromptTween) {
        this.swipePromptTween = this.scene.tweens.add({
          targets: this.swipePrompt,
          y: -258,
          duration: 450,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    } else if (this.swipePromptTween) {
      this.swipePromptTween.stop();
      this.swipePromptTween = null;
      this.swipePrompt.setY(-245);
    }
  }

  public playSplashEffect(color: number): void {
    for (let i = 0; i < 8; i++) {
      const drop = this.scene.add.circle(
        this.container.x + Phaser.Math.Between(-35, 35),
        this.container.y - 195,
        Phaser.Math.Between(4, 8),
        color
      ).setDepth(350);

      const angle = Phaser.Math.FloatBetween(-Math.PI * 0.9, -Math.PI * 0.1);
      const dist = Phaser.Math.Between(45, 95);
      this.scene.tweens.add({
        targets: drop,
        x: drop.x + Math.cos(angle) * dist,
        y: drop.y + Math.sin(angle) * dist + 55,
        alpha: 0,
        duration: 420,
        ease: 'Quad.easeOut',
        onComplete: () => drop.destroy(),
      });
    }
  }

  public resetVisuals(): void {
    this.liquidGraphics.clear();
    this.streamGraphics.clear();
    this.targetZoneGraphics.clear();
    this.targetLabel.setVisible(false);
    this.iceContainer.removeAll(true);
    this.toppingGraphics.clear();
    this.spoonSprite.setVisible(false);
    this.setReadyToSend(false);
  }
}

/**
 * Helper to create a mini rendered cup with actual brewed layers for the Waiter tray
 */
export function createMiniDrinkCup(
  scene: Phaser.Scene,
  layers: LiquidLayer[],
  iceCount: number,
  stirred: boolean,
  caramelCount = 0,
  lemonCount = 0
): Phaser.GameObjects.Container {
  const mini = scene.add.container(0, 0);
  const g = scene.add.graphics();

  const innerBottomY = -12;
  const innerTopY = -88;
  const bottomHalfW = 19;
  const topHalfW = 26;

  const drawLayer = (fromLvl: number, toLvl: number, color: number) => {
    const yB = Phaser.Math.Linear(innerBottomY, innerTopY, Math.min(1, fromLvl));
    const yT = Phaser.Math.Linear(innerBottomY, innerTopY, Math.min(1, toLvl));
    const wB = Phaser.Math.Linear(bottomHalfW, topHalfW, Math.min(1, fromLvl));
    const wT = Phaser.Math.Linear(bottomHalfW, topHalfW, Math.min(1, toLvl));
    g.fillStyle(color, 0.95);
    g.fillPoints(
      [
        new Phaser.Math.Vector2(-wB, yB),
        new Phaser.Math.Vector2(wB, yB),
        new Phaser.Math.Vector2(wT, yT),
        new Phaser.Math.Vector2(-wT, yT),
      ],
      true
    );
  };

  if (stirred && layers.length >= 2) {
    let r = 0;
    let gr = 0;
    let b = 0;
    for (const l of layers) {
      const c = Phaser.Display.Color.IntegerToColor(l.color);
      r += c.red;
      gr += c.green;
      b += c.blue;
    }
    const blended = Phaser.Display.Color.GetColor(
      Math.round(r / layers.length),
      Math.round(gr / layers.length),
      Math.round(b / layers.length)
    );
    drawLayer(0, layers[layers.length - 1].toLevel, blended);
  } else {
    layers.forEach((l) => drawLayer(l.fromLevel, l.toLevel, l.color));
  }

  mini.add(g);

  for (let i = 0; i < Math.min(2, iceCount); i++) {
    const cube = scene.add
      .image(i === 0 ? -8 : 8, -72, 'ice_cube')
      .setDisplaySize(20, 20)
      .setAngle(i === 0 ? -12 : 18);
    mini.add(cube);
  }

  if (lemonCount > 0) {
    const lemon = scene.add
      .image(7, -64, 'lemon_slice')
      .setDisplaySize(24, 24)
      .setAngle(-16);
    mini.add(lemon);
  }

  if (caramelCount > 0) {
    const drizzle = scene.add.graphics();
    drizzle.lineStyle(2.5, 0xd97724, 0.95);
    drizzle.beginPath();
    drizzle.moveTo(-16, -78);
    drizzle.lineTo(-6, -73);
    drizzle.lineTo(4, -79);
    drizzle.lineTo(15, -73);
    drizzle.strokePath();
    mini.add(drizzle);
  }

  const glass = scene.add
    .image(0, 0, 'cup_empty')
    .setOrigin(0.5, 1)
    .setDisplaySize(112, 112);
  mini.add(glass);

  return mini;
}
