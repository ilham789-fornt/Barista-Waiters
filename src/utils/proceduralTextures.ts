import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';

function createCanvas(
  scene: Phaser.Scene,
  key: string,
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, size, size);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, size, size);
  draw(ctx, size);
  tex.refresh();
}

export function registerProceduralIngredientTextures(scene: Phaser.Scene): void {
  const outline = GAME_CONFIG.palette.darkEspressoHex;

  // 1. Sirup Karamel (amber squeeze bottle)
  createCanvas(scene, 'ing_caramel', 256, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Shadow
    ctx.fillStyle = 'rgba(44, 26, 17, 0.22)';
    ctx.beginPath();
    ctx.ellipse(128, 224, 54, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nozzle tip
    ctx.fillStyle = '#F2DEC2';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(118, 58);
    ctx.lineTo(125, 28);
    ctx.lineTo(131, 28);
    ctx.lineTo(138, 58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cap collar
    ctx.fillStyle = '#E6C9A2';
    ctx.beginPath();
    ctx.roundRect(102, 54, 52, 22, 8);
    ctx.fill();
    ctx.stroke();

    // Bottle body with caramel gradient
    const grad = ctx.createLinearGradient(84, 80, 172, 220);
    grad.addColorStop(0, '#E89634');
    grad.addColorStop(0.6, '#C96D1C');
    grad.addColorStop(1, '#944711');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(80, 76, 96, 144, 24);
    ctx.fill();
    ctx.stroke();

    // Cream paper label
    ctx.fillStyle = GAME_CONFIG.palette.warmCreamHex;
    ctx.beginPath();
    ctx.roundRect(84, 114, 88, 68, 8);
    ctx.fill();
    ctx.stroke();

    // Caramel drop icon on label
    ctx.fillStyle = '#C96D1C';
    ctx.beginPath();
    ctx.moveTo(128, 126);
    ctx.bezierCurveTo(146, 148, 146, 170, 128, 170);
    ctx.bezierCurveTo(110, 170, 110, 148, 128, 126);
    ctx.fill();

    // Specular highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(96, 92);
    ctx.lineTo(96, 200);
    ctx.stroke();
  });

  // 2. Signature Chocolate Pitcher
  createCanvas(scene, 'ing_choco', 256, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.fillStyle = 'rgba(44, 26, 17, 0.22)';
    ctx.beginPath();
    ctx.ellipse(126, 224, 62, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Handle
    ctx.strokeStyle = outline;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(178, 142, 34, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#E8D8C3';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(178, 142, 34, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Glass/Ceramic pitcher body
    ctx.fillStyle = '#F7EFE3';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 72);
    ctx.lineTo(174, 72);
    ctx.lineTo(166, 212);
    ctx.quadraticCurveTo(122, 226, 78, 212);
    ctx.lineTo(72, 92);
    ctx.lineTo(54, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rich dark chocolate fill inside
    const chocoGrad = ctx.createLinearGradient(80, 108, 160, 212);
    chocoGrad.addColorStop(0, '#784226');
    chocoGrad.addColorStop(1, '#472312');
    ctx.fillStyle = chocoGrad;
    ctx.beginPath();
    ctx.moveTo(76, 114);
    ctx.lineTo(166, 114);
    ctx.lineTo(161, 206);
    ctx.quadraticCurveTo(122, 218, 82, 206);
    ctx.closePath();
    ctx.fill();

    // Top chocolate swirl ellipse
    ctx.fillStyle = '#8C5030';
    ctx.beginPath();
    ctx.ellipse(121, 114, 45, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. Teh (Brewed Tea Pitcher)
  createCanvas(scene, 'ing_tea', 256, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.fillStyle = 'rgba(44, 26, 17, 0.22)';
    ctx.beginPath();
    ctx.ellipse(126, 224, 62, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Handle
    ctx.strokeStyle = outline;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(178, 144, 32, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#DCE8ED';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(178, 144, 32, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Glass body
    ctx.fillStyle = '#EAF3F7';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 72);
    ctx.lineTo(174, 72);
    ctx.lineTo(168, 212);
    ctx.quadraticCurveTo(122, 226, 76, 212);
    ctx.lineTo(72, 92);
    ctx.lineTo(54, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Amber brewed tea inside
    const teaGrad = ctx.createLinearGradient(80, 108, 160, 212);
    teaGrad.addColorStop(0, '#DF862B');
    teaGrad.addColorStop(1, '#A44C12');
    ctx.fillStyle = teaGrad;
    ctx.beginPath();
    ctx.moveTo(76, 110);
    ctx.lineTo(166, 110);
    ctx.lineTo(162, 206);
    ctx.quadraticCurveTo(122, 218, 82, 206);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F0A44B';
    ctx.beginPath();
    ctx.ellipse(121, 110, 45, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small green tea leaf accent on glass front
    ctx.fillStyle = GAME_CONFIG.palette.matchaGreenHex;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(122, 162, 18, 10, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // 4. Irisan Lemon (Button icon: fresh lemon slices on wooden coaster)
  createCanvas(scene, 'ing_lemon', 256, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Coaster / saucer
    ctx.fillStyle = 'rgba(44, 26, 17, 0.22)';
    ctx.beginPath();
    ctx.ellipse(128, 210, 82, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = GAME_CONFIG.palette.warmCreamHex;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(128, 194, 82, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Whole lemon back
    ctx.fillStyle = '#F5CC27';
    ctx.beginPath();
    ctx.ellipse(148, 134, 54, 42, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front lemon slice wheel
    drawLemonWheel(ctx, 106, 152, 54, outline);
  });

  // 5. Lemon slice sprite for inside the glass cup
  createCanvas(scene, 'lemon_slice', 128, (ctx) => {
    drawLemonWheel(ctx, 64, 64, 54, outline);
  });
}

function drawLemonWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  outline: string
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer yellow peel
  ctx.fillStyle = '#F5CC27';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pith ring
  ctx.fillStyle = '#FFF9DF';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
  ctx.fill();

  // 8 citrus segments
  ctx.fillStyle = '#FFE047';
  for (let i = 0; i < 8; i++) {
    const a1 = (i * Math.PI) / 4 + 0.08;
    const a2 = ((i + 1) * Math.PI) / 4 - 0.08;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius * 0.74, a1, a2);
    ctx.closePath();
    ctx.fill();
  }

  // Center white hub
  ctx.fillStyle = '#FFF9DF';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
