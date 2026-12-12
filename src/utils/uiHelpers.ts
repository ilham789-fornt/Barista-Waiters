import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { sound } from './sound';

export interface TactileButtonOptions {
  bgColor?: number;
  shadowColor?: number;
  textColor?: string;
  fontSize?: string;
  radius?: number;
  borderColor?: number;
  disabled?: boolean;
  onClick?: () => void;
}

export interface TactileButton {
  container: Phaser.GameObjects.Container;
  labelText: Phaser.GameObjects.Text;
  setEnabled: (enabled: boolean) => void;
}

export function createTactileButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  options: TactileButtonOptions = {}
): TactileButton {
  const {
    bgColor = GAME_CONFIG.palette.caramelAmber,
    shadowColor = GAME_CONFIG.palette.caramelAmberDark,
    textColor = GAME_CONFIG.palette.whiteHex,
    fontSize = '22px',
    radius = 16,
    borderColor = GAME_CONFIG.palette.darkEspresso,
    disabled = false,
    onClick,
  } = options;

  const container = scene.add.container(x, y);
  const bg = scene.add.graphics();

  const drawState = (isDisabled: boolean, pressed: boolean) => {
    bg.clear();
    const fill = isDisabled ? GAME_CONFIG.palette.oatMilk : bgColor;
    const shadow = isDisabled ? 0xc8b7a2 : shadowColor;
    const yOffset = pressed ? 3 : 0;

    // Tactile bottom rim
    bg.fillStyle(shadow, 1);
    bg.fillRoundedRect(-width / 2, -height / 2 + 5, width, height, radius);

    // Main face
    bg.fillStyle(fill, 1);
    bg.fillRoundedRect(-width / 2, -height / 2 + yOffset, width, height, radius);

    // Crisp outline for high contrast
    bg.lineStyle(2.5, borderColor, isDisabled ? 0.35 : 0.85);
    bg.strokeRoundedRect(-width / 2, -height / 2 + yOffset, width, height, radius);
  };

  drawState(disabled, false);

  const labelText = scene.add
    .text(0, 0, label, {
      fontFamily: GAME_CONFIG.typography.display,
      fontSize,
      color: disabled ? GAME_CONFIG.palette.roastedOakHex : textColor,
      fontStyle: 'bold',
    })
    .setOrigin(0.5);

  container.add([bg, labelText]);
  container.setSize(width, height + 6);

  let isEnabled = !disabled;
  let isDown = false;

  container.setInteractive({ useHandCursor: isEnabled });

  container.on('pointerdown', () => {
    if (!isEnabled) return;
    isDown = true;
    drawState(false, true);
    labelText.setY(3);
    scene.tweens.add({
      targets: container,
      scaleX: 0.94,
      scaleY: 0.94,
      duration: 60,
      ease: 'Quad.easeOut',
    });
  });

  const release = (triggerClick: boolean) => {
    if (!isDown) return;
    isDown = false;
    drawState(!isEnabled, false);
    labelText.setY(0);
    scene.tweens.add({
      targets: container,
      scaleX: 1,
      scaleY: 1,
      duration: 90,
      ease: 'Back.easeOut',
    });
    if (triggerClick && isEnabled && onClick) {
      sound.playClick();
      onClick();
    }
  };

  container.on('pointerup', () => release(true));
  container.on('pointerout', () => release(false));

  return {
    container,
    labelText,
    setEnabled(enabled: boolean) {
      isEnabled = enabled;
      drawState(!enabled, false);
      labelText.setColor(enabled ? textColor : GAME_CONFIG.palette.roastedOakHex);
      if (container.input) {
        container.input.cursor = enabled ? 'pointer' : 'default';
      }
    },
  };
}

export function drawHeartVector(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  size: number,
  filled: boolean
): void {
  const s = size * 0.5;
  const points: Phaser.Math.Vector2[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    );
    points.push(new Phaser.Math.Vector2(cx + (x / 16) * s, cy + (y / 16) * s));
  }
  g.fillStyle(filled ? GAME_CONFIG.palette.berryRed : GAME_CONFIG.palette.oatMilk, 1);
  g.fillPoints(points, true);
  g.lineStyle(2, GAME_CONFIG.palette.darkEspresso, 0.85);
  g.strokePoints(points, true);
}

export function drawStarVector(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  outerRadius: number,
  filled: boolean
): void {
  const innerRadius = outerRadius * 0.45;
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    pts.push(new Phaser.Math.Vector2(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r));
  }
  g.fillStyle(filled ? GAME_CONFIG.palette.starGold : GAME_CONFIG.palette.oatMilk, 1);
  g.fillPoints(pts, true);
  g.lineStyle(2, GAME_CONFIG.palette.darkEspresso, 0.8);
  g.strokePoints(pts, true);
}

export function drawSpeakerVector(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  muted: boolean,
  color: number = GAME_CONFIG.palette.darkEspresso
): void {
  g.fillStyle(color, 1);
  // Speaker body
  g.fillRect(cx - 11, cy - 5, 6, 10);
  g.fillTriangle(cx - 5, cy - 5, cx + 3, cy - 11, cx + 3, cy + 11);
  g.fillTriangle(cx - 5, cy - 5, cx - 5, cy + 5, cx + 3, cy + 11);

  if (muted) {
    g.lineStyle(3, GAME_CONFIG.palette.berryRed, 1);
    g.lineBetween(cx + 6, cy - 6, cx + 14, cy + 6);
    g.lineBetween(cx + 14, cy - 6, cx + 6, cy + 6);
  } else {
    g.lineStyle(2.5, color, 1);
    g.beginPath();
    g.arc(cx + 4, cy, 6, -0.75, 0.75, false);
    g.strokePath();
    g.beginPath();
    g.arc(cx + 4, cy, 11, -0.75, 0.75, false);
    g.strokePath();
  }
}

export function drawPauseVector(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  color: number = GAME_CONFIG.palette.darkEspresso
): void {
  g.fillStyle(color, 1);
  g.fillRoundedRect(cx - 7, cy - 9, 5, 18, 2);
  g.fillRoundedRect(cx + 2, cy - 9, 5, 18, 2);
}

export function drawLockVector(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  color: number = GAME_CONFIG.palette.roastedOak
): void {
  g.lineStyle(3, color, 1);
  g.beginPath();
  g.arc(cx, cy - 4, 6, Math.PI, 0, false);
  g.strokePath();
  g.fillStyle(color, 1);
  g.fillRoundedRect(cx - 9, cy - 4, 18, 14, 3);
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function showFloatingFeedback(
  scene: Phaser.Scene,
  x: number,
  y: number,
  message: string,
  colorHex: string = GAME_CONFIG.palette.matchaGreenHex
): void {
  const txt = scene.add
    .text(x, y, message, {
      fontFamily: GAME_CONFIG.typography.display,
      fontSize: '26px',
      fontStyle: 'bold',
      color: colorHex,
      stroke: GAME_CONFIG.palette.warmCreamHex,
      strokeThickness: 6,
    })
    .setOrigin(0.5)
    .setDepth(900);

  scene.tweens.add({
    targets: txt,
    y: y - 54,
    alpha: 0,
    scaleX: 1.15,
    scaleY: 1.15,
    duration: 850,
    ease: 'Cubic.easeOut',
    onComplete: () => txt.destroy(),
  });
}
