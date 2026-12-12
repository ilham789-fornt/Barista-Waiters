import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { BalanceMeterView } from '../objects/BalanceMeterView';
import { createMiniDrinkCup } from '../objects/CupView';
import { TopHud } from '../objects/TopHud';
import { gameState } from '../state/GameState';
import { sound } from '../utils/sound';
import { showFloatingFeedback } from '../utils/uiHelpers';

type ObstacleKind = 'chair' | 'wet_floor' | 'customer';

interface LaneObstacle {
  kind: ObstacleKind;
  lane: number;
  /** Progress along hallway: 0 = vanishing point, 0.76 = player plane, 1 = bottom */
  z: number;
  spawnTimeSec: number;
  hit: boolean;
  /** For walking customer */
  crossStartLane?: number;
  crossDir?: 1 | -1;
  warningShown?: boolean;
  container: Phaser.GameObjects.Container;
}

export class WaiterScene extends Phaser.Scene {
  private topHud!: TopHud;
  private balanceMeter!: BalanceMeterView;
  private trayContainer!: Phaser.GameObjects.Container;
  private trayCupContainer!: Phaser.GameObjects.Container;
  private tableContainer!: Phaser.GameObjects.Container;
  private customerFaceG!: Phaser.GameObjects.Graphics;
  private warningBanner!: Phaser.GameObjects.Container;
  private warningText!: Phaser.GameObjects.Text;
  private progressBarG!: Phaser.GameObjects.Graphics;

  private laneIndex = 1; // 0 = Left, 1 = Center, 2 = Right
  private currentTrayX = 270;
  private balance = 0; // -1..+1 momentum balance
  private wetSlipTimer = 0;
  private wetDriftDir: 1 | -1 = 1;
  private waiterStatus: 'Utuh' | 'Sedikit Tumpah' | 'Jatuh' = 'Utuh';

  private walkElapsedSec = 0;
  private walkDurationSec = 4.5;
  private obstacles: LaneObstacle[] = [];
  private isResolving = false;
  private uiRefreshTimer = 0;

  // Input swipe tracking
  private pointerStartX = 0;
  private pointerDown = false;
  private pointerSwiped = false;

  constructor() {
    super({ key: 'WaiterScene' });
  }

  public create(): void {
    const { width, height } = GAME_CONFIG.viewport;
    const shift = gameState.getShiftConfig();
    const delivery = gameState.activeDelivery;

    this.laneIndex = 1;
    this.currentTrayX = this.getLaneXAtZ(1, GAME_CONFIG.waiter.playerZ);
    this.balance = 0;
    this.wetSlipTimer = 0;
    this.wetDriftDir = 1;
    this.waiterStatus = 'Utuh';
    this.walkElapsedSec = 0;
    this.walkDurationSec = GAME_CONFIG.core.baseWaiterWalkSec / shift.waiterSpeed;
    this.obstacles = [];
    this.isResolving = false;
    this.uiRefreshTimer = 0;

    // 300ms fade in (second half of 0.6s transition)
    this.cameras.main.fadeIn(GAME_CONFIG.core.transitionDurationMs / 2, 44, 26, 17);

    // 1. Hallway 2.5D perspective background
    this.add.image(width / 2, height / 2, 'bg_hallway_pov').setDisplaySize(width, height);

    // Evening ambiance overlay for Shift Malam (Rush Hour)
    if (gameState.shiftId === 'malam') {
      this.add
        .rectangle(width / 2, height / 2, width, height, 0x1e132b, 0.22)
        .setDepth(50);
    }

    // 2. Top HUD with Mini Ticket Patience Strip
    this.topHud = new TopHud(this, {
      showMiniQueue: true,
      onRestart: () => {
        gameState.startShift(gameState.shiftId);
        this.scene.start('BaristaScene');
      },
      onExitHome: () => {
        this.scene.start('HomeScene');
      },
    });

    // 3. Destination Table Indicator & Walk Progress Pill
    const tableNum = delivery ? delivery.ticket.tableNumber : 1;
    const menuName = delivery ? GAME_CONFIG.menus[delivery.ticket.menuId].shortName : 'Kopi';
    const destPill = this.add.graphics().setDepth(410);
    destPill.fillStyle(GAME_CONFIG.palette.warmCream, 0.95);
    destPill.fillRoundedRect(130, 124, 280, 48, 14);
    destPill.lineStyle(2.5, GAME_CONFIG.palette.roastedOak, 1);
    destPill.strokeRoundedRect(130, 124, 280, 48, 14);

    this.add
      .text(270, 140, `Antar ${menuName} ke Meja ${tableNum}`, {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '17px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(0.5)
      .setDepth(415);

    this.progressBarG = this.add.graphics().setDepth(415);

    // 4. Walking Customer Warning Banner (1s lead time per GDD)
    this.buildWarningBanner();

    // 5. Destination Table & Seated Customer (approaches near end of walk)
    this.buildDestinationTable(tableNum, delivery ? delivery.ticket.customerVariant : 0);

    // 6. Schedule obstacles for this delivery run
    this.scheduleObstacles();

    // 7. Bottom Thumb Zone: Balance Meter + Waiter POV Tray + Brewed Drink
    this.balanceMeter = new BalanceMeterView(this, 270, 718);
    this.buildTrayWithDrink();
    this.buildLaneTapHints();

    // 8. Input Controls (Swipe Left/Right, Tap Left/Right half, + Arrow/AD keys)
    this.setupNavigationControls();
  }

  private buildWarningBanner(): void {
    this.warningBanner = this.add.container(270, 206).setDepth(450).setVisible(false);
    const g = this.add.graphics();
    g.fillStyle(GAME_CONFIG.palette.berryRed, 0.96);
    g.fillRoundedRect(-165, -22, 330, 44, 14);
    g.lineStyle(3, GAME_CONFIG.palette.warmCream, 1);
    g.strokeRoundedRect(-165, -22, 330, 44, 14);

    // Vector exclamation triangle (no emoji)
    g.fillStyle(GAME_CONFIG.palette.starGold, 1);
    g.fillTriangle(-140, -11, -152, 10, -128, 10);
    g.fillStyle(GAME_CONFIG.palette.darkEspresso, 1);
    g.fillRect(-141.5, -5, 3, 8);
    g.fillCircle(-140, 6.5, 1.8);

    this.warningText = this.add
      .text(10, 0, 'AWAS! PELANGGAN LEWAT!', {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '18px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.whiteHex,
      })
      .setOrigin(0.5);

    this.warningBanner.add([g, this.warningText]);
  }

  private buildDestinationTable(tableNumber: number, variant: number): void {
    this.tableContainer = this.add
      .container(270, GAME_CONFIG.waiter.horizonY)
      .setScale(0.22)
      .setAlpha(0)
      .setDepth(150);

    const g = this.add.graphics();

    // Seated customer torso & head (Cozy modern cafe palette, zero emoji)
    const shirtColors = [
      GAME_CONFIG.palette.matchaGreen,
      GAME_CONFIG.palette.caramelAmber,
      0x4e7aa8,
    ];
    const shirt = shirtColors[variant % shirtColors.length];

    // Shoulders
    g.fillStyle(shirt, 1);
    g.fillRoundedRect(-44, -92, 88, 56, 22);
    g.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.9);
    g.strokeRoundedRect(-44, -92, 88, 56, 22);

    // Head
    g.fillStyle(0xf5cfb0, 1);
    g.fillCircle(0, -118, 28);
    g.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.9);
    g.strokeCircle(0, -118, 28);

    // Hair cap
    g.fillStyle(GAME_CONFIG.palette.darkEspresso, 1);
    g.slice(0, -122, 29, Phaser.Math.DegToRad(190), Phaser.Math.DegToRad(350), false);
    g.fillPath();

    // Dynamic expression layer (Menunggu -> Senang)
    this.customerFaceG = this.add.graphics();
    this.drawCustomerFace(false);

    // Wooden destination table surface
    g.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.35);
    g.fillEllipse(0, 26, 210, 38);
    g.fillStyle(GAME_CONFIG.palette.roastedOakDark, 1);
    g.fillRect(-14, -22, 28, 48);
    g.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
    g.fillRoundedRect(-118, -46, 236, 30, 10);
    g.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.9);
    g.strokeRoundedRect(-118, -46, 236, 30, 10);

    // Glowing target pennant sign above customer
    g.fillStyle(GAME_CONFIG.palette.caramelAmber, 1);
    g.fillRoundedRect(-64, -196, 128, 36, 12);
    g.lineStyle(3, GAME_CONFIG.palette.warmCream, 1);
    g.strokeRoundedRect(-64, -196, 128, 36, 12);
    // Downward arrow
    g.fillStyle(GAME_CONFIG.palette.caramelAmber, 1);
    g.fillTriangle(0, -150, -10, -162, 10, -162);

    const numTxt = this.add
      .text(0, -178, `MEJA ${tableNumber}`, {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '18px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.whiteHex,
      })
      .setOrigin(0.5);

    this.tableContainer.add([g, this.customerFaceG, numTxt]);
  }

  private drawCustomerFace(happy: boolean): void {
    this.customerFaceG.clear();
    // Eyes
    this.customerFaceG.fillStyle(GAME_CONFIG.palette.darkEspresso, 1);
    this.customerFaceG.fillCircle(-9, -120, 3);
    this.customerFaceG.fillCircle(9, -120, 3);

    // Mouth: waiting neutral curve vs happy bright smile
    this.customerFaceG.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 1);
    if (happy) {
      this.customerFaceG.beginPath();
      this.customerFaceG.arc(0, -112, 9, 0.15, Math.PI - 0.15, false);
      this.customerFaceG.strokePath();
      // Rosy happy cheeks
      this.customerFaceG.fillStyle(GAME_CONFIG.palette.berryRed, 0.35);
      this.customerFaceG.fillCircle(-15, -113, 4);
      this.customerFaceG.fillCircle(15, -113, 4);
    } else {
      this.customerFaceG.lineBetween(-6, -108, 6, -108);
    }
  }

  private buildTrayWithDrink(): void {
    this.trayContainer = this.add.container(this.currentTrayX, 868).setDepth(390);

    const trayG = this.add.graphics();
    // Drop shadow
    trayG.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.42);
    trayG.fillEllipse(0, 26, 224, 52);

    // Serving Tray (2.5D beveled wooden cafe tray)
    trayG.fillStyle(GAME_CONFIG.palette.roastedOakDark, 1);
    trayG.fillEllipse(0, 12, 214, 56);
    trayG.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
    trayG.fillEllipse(0, 4, 206, 48);
    trayG.fillStyle(0x8c6549, 1);
    trayG.fillEllipse(0, 4, 184, 36);
    trayG.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.9);
    trayG.strokeEllipse(0, 4, 206, 48);

    // Waiter forearm support hint below tray
    trayG.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.95);
    trayG.fillRoundedRect(-26, 30, 52, 72, 16);

    const delivery = gameState.activeDelivery;
    this.trayCupContainer = createMiniDrinkCup(
      this,
      delivery ? delivery.layers : [],
      delivery ? delivery.iceCount : 0,
      delivery ? delivery.stirred : false,
      delivery ? delivery.caramelCount : 0,
      delivery ? delivery.lemonCount : 0
    );
    this.trayCupContainer.setPosition(0, 6);

    this.trayContainer.add([trayG, this.trayCupContainer]);
  }

  private buildLaneTapHints(): void {
    // Subtle high-contrast left/right thumb zone guide chevrons (zero emoji)
    const hints = this.add.graphics().setDepth(360);
    const drawSideButton = (cx: number, cy: number, dir: -1 | 1) => {
      hints.fillStyle(GAME_CONFIG.palette.warmCream, 0.78);
      hints.fillRoundedRect(cx - 34, cy - 34, 68, 68, 18);
      hints.lineStyle(2.5, GAME_CONFIG.palette.roastedOak, 0.85);
      hints.strokeRoundedRect(cx - 34, cy - 34, 68, 68, 18);
      hints.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.9);
      if (dir === -1) {
        hints.fillTriangle(cx - 12, cy, cx + 8, cy - 14, cx + 8, cy + 14);
      } else {
        hints.fillTriangle(cx + 12, cy, cx - 8, cy - 14, cx - 8, cy + 14);
      }
    };
    drawSideButton(56, 868, -1);
    drawSideButton(484, 868, 1);
  }

  private setupNavigationControls(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (gameState.isPaused || this.isResolving || gameState.isFinished) return;
      if (pointer.y < 118) return; // Ignore Top HUD taps
      this.pointerDown = true;
      this.pointerStartX = pointer.x;
      this.pointerSwiped = false;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.pointerDown || this.pointerSwiped || gameState.isPaused || this.isResolving) {
        return;
      }
      const dx = pointer.x - this.pointerStartX;
      if (Math.abs(dx) >= 34) {
        this.pointerSwiped = true;
        this.shiftLane(dx > 0 ? 1 : -1);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.pointerDown) return;
      this.pointerDown = false;
      if (this.pointerSwiped || gameState.isPaused || this.isResolving) return;

      // Tap left or right side of screen to change lanes
      if (pointer.x < GAME_CONFIG.viewport.width * 0.45) {
        this.shiftLane(-1);
      } else if (pointer.x > GAME_CONFIG.viewport.width * 0.55) {
        this.shiftLane(1);
      }
    });

    // Keyboard arrow / A-D support for desktop PKL demo convenience
    this.input.keyboard?.on('keydown-LEFT', () => this.shiftLane(-1));
    this.input.keyboard?.on('keydown-A', () => this.shiftLane(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.shiftLane(1));
    this.input.keyboard?.on('keydown-D', () => this.shiftLane(1));
  }

  private shiftLane(dir: -1 | 1): void {
    if (gameState.isPaused || this.isResolving || gameState.isFinished) return;
    const nextLane = Phaser.Math.Clamp(this.laneIndex + dir, 0, 2);
    if (nextLane === this.laneIndex) return;

    this.laneIndex = nextLane;
    sound.playSwipeWhoosh();

    // Momentum tilt impulse (no conflicting input needed for balance)
    const impulse = GAME_CONFIG.waiter.laneSwitchTiltImpulse * dir;
    this.balance = Phaser.Math.Clamp(this.balance + impulse, -1, 1);
  }

  private scheduleObstacles(): void {
    const shift = gameState.getShiftConfig();
    const waveCount = shift.obstacleSpawnCount;
    const usableWindow = this.walkDurationSec * 0.68;
    const startOffset = 0.25;

    // Guarantee at least one wave targets the middle lane so staying AFK in center fails
    const guaranteedCenterWave = Math.floor(Math.random() * waveCount);
    const doubleBlockChance =
      gameState.shiftId === 'malam' ? 0.65 : gameState.shiftId === 'siang' ? 0.4 : 0.2;

    let lastSafeLane = 1;
    for (let i = 0; i < waveCount; i++) {
      const spawnTimeSec =
        startOffset +
        (usableWindow / Math.max(1, waveCount)) * i +
        Phaser.Math.FloatBetween(0, 0.12);

      // Walking customer crosses directly through middle lane at player plane
      if (Math.random() < shift.walkingCustomerChance) {
        const crossStartLane = Math.random() < 0.5 ? 0 : 2;
        const crossDir: 1 | -1 = crossStartLane === 0 ? 1 : -1;
        const container = this.createObstacleVisual('customer');
        container.setVisible(false);

        this.obstacles.push({
          kind: 'customer',
          lane: crossStartLane,
          z: 0,
          spawnTimeSec,
          hit: false,
          crossStartLane,
          crossDir,
          warningShown: false,
          container,
        });
        continue;
      }

      // Static obstacle wave: either 2-lane block (leaving 1 safe lane) or single center/side block
      const useDoubleBlock = Math.random() < doubleBlockChance;
      const blockedLanes: number[] = [];

      if (useDoubleBlock) {
        // Pick a safe lane that forces movement away from the previous safe lane
        const safeOptions = [0, 1, 2].filter((l) => l !== lastSafeLane);
        const safeLane = safeOptions[Math.floor(Math.random() * safeOptions.length)];
        lastSafeLane = safeLane;
        for (const l of [0, 1, 2]) {
          if (l !== safeLane) blockedLanes.push(l);
        }
      } else if (i === guaranteedCenterWave) {
        blockedLanes.push(1);
        lastSafeLane = Math.random() < 0.5 ? 0 : 2;
      } else {
        const lane = Math.random() < 0.55 ? 1 : Math.random() < 0.5 ? 0 : 2;
        blockedLanes.push(lane);
        lastSafeLane = lane === 1 ? (Math.random() < 0.5 ? 0 : 2) : 1;
      }

      for (const lane of blockedLanes) {
        const kind: ObstacleKind = Math.random() < 0.45 ? 'wet_floor' : 'chair';
        const container = this.createObstacleVisual(kind);
        container.setVisible(false);

        this.obstacles.push({
          kind,
          lane,
          z: 0,
          spawnTimeSec,
          hit: false,
          container,
        });
      }
    }
  }

  private createObstacleVisual(kind: ObstacleKind): Phaser.GameObjects.Container {
    const c = this.add.container(270, GAME_CONFIG.waiter.horizonY).setDepth(200);
    const g = this.add.graphics();

    if (kind === 'chair') {
      // Cozy 2.5D wooden cafe chair obstacle
      g.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.35);
      g.fillEllipse(0, 4, 88, 22);
      // Legs
      g.fillStyle(GAME_CONFIG.palette.roastedOakDark, 1);
      g.fillRect(-30, -34, 9, 36);
      g.fillRect(21, -34, 9, 36);
      // Seat
      g.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
      g.fillRoundedRect(-38, -46, 76, 18, 6);
      g.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.9);
      g.strokeRoundedRect(-38, -46, 76, 18, 6);
      // Backrest
      g.fillStyle(0x8a6142, 1);
      g.fillRoundedRect(-34, -96, 68, 44, 10);
      g.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.9);
      g.strokeRoundedRect(-34, -96, 68, 44, 10);
    } else if (kind === 'wet_floor') {
      // Wet puddle + high-contrast yellow caution A-frame sign
      g.fillStyle(0x6ec3e6, 0.72);
      g.fillEllipse(0, 4, 118, 34);
      g.fillStyle(0xaee2f7, 0.7);
      g.fillEllipse(-14, 0, 44, 12);

      // Yellow A-frame sign
      g.fillStyle(GAME_CONFIG.palette.starGold, 1);
      g.fillPoints(
        [
          new Phaser.Math.Vector2(-28, 0),
          new Phaser.Math.Vector2(28, 0),
          new Phaser.Math.Vector2(18, -74),
          new Phaser.Math.Vector2(-18, -74),
        ],
        true
      );
      g.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.95);
      g.strokePoints(
        [
          new Phaser.Math.Vector2(-28, 0),
          new Phaser.Math.Vector2(28, 0),
          new Phaser.Math.Vector2(18, -74),
          new Phaser.Math.Vector2(-18, -74),
        ],
        true
      );
      // Exclamation mark inside sign
      g.fillStyle(GAME_CONFIG.palette.berryRed, 1);
      g.fillTriangle(0, -58, -12, -32, 12, -32);
      g.fillStyle(GAME_CONFIG.palette.warmCream, 1);
      g.fillRect(-2, -49, 4, 9);
      g.fillCircle(0, -37, 2.2);
    } else {
      // Walking Customer obstacle (high contrast berry sweater + dark outline)
      g.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.35);
      g.fillEllipse(0, 6, 78, 22);
      // Legs
      g.fillStyle(0x3a495c, 1);
      g.fillRoundedRect(-18, -42, 14, 44, 6);
      g.fillRoundedRect(4, -42, 14, 44, 6);
      // Torso
      g.fillStyle(GAME_CONFIG.palette.berryRed, 1);
      g.fillRoundedRect(-30, -104, 60, 66, 18);
      g.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.9);
      g.strokeRoundedRect(-30, -104, 60, 66, 18);
      // Head
      g.fillStyle(0xf5cfb0, 1);
      g.fillCircle(0, -128, 22);
      g.lineStyle(3, GAME_CONFIG.palette.darkEspresso, 0.9);
      g.strokeCircle(0, -128, 22);
      // Hair
      g.fillStyle(GAME_CONFIG.palette.darkEspresso, 1);
      g.slice(0, -132, 23, Phaser.Math.DegToRad(185), Phaser.Math.DegToRad(355), false);
      g.fillPath();
    }

    c.add(g);
    return c;
  }

  private getLaneXAtZ(laneFloat: number, z: number): number {
    const clampedZ = Phaser.Math.Clamp(z, 0, 1.15);
    const t = Math.pow(clampedZ, 1.48);
    const clampedLane = Phaser.Math.Clamp(laneFloat, 0, 2);
    const lowIdx = Math.floor(clampedLane);
    const highIdx = Math.min(2, lowIdx + 1);
    const frac = clampedLane - lowIdx;

    const topX = Phaser.Math.Linear(
      GAME_CONFIG.waiter.horizonLaneX[lowIdx],
      GAME_CONFIG.waiter.horizonLaneX[highIdx],
      frac
    );
    const botX = Phaser.Math.Linear(
      GAME_CONFIG.waiter.bottomLaneX[lowIdx],
      GAME_CONFIG.waiter.bottomLaneX[highIdx],
      frac
    );
    return Phaser.Math.Linear(topX, botX, t);
  }

  private getYAtZ(z: number): number {
    const clampedZ = Phaser.Math.Clamp(z, 0, 1.15);
    const t = Math.pow(clampedZ, 1.48);
    return Phaser.Math.Linear(
      GAME_CONFIG.waiter.horizonY,
      GAME_CONFIG.waiter.bottomY,
      t
    );
  }

  private triggerFatalDrop(reasonText?: string): void {
    if (this.isResolving) return;
    this.isResolving = true;
    this.waiterStatus = 'Jatuh';
    sound.playCrash();
    this.cameras.main.shake(260, 0.014);

    // Cup flies off tray dramatically
    this.tweens.add({
      targets: this.trayCupContainer,
      x: this.balance >= 0 ? 120 : -120,
      y: -140,
      angle: this.balance >= 0 ? 110 : -110,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
    });

    const outcome = gameState.resolveDelivery('Jatuh');
    const baseMsg = reasonText ?? 'Minuman Jatuh!';
    showFloatingFeedback(
      this,
      270,
      460,
      outcome.heartLost ? `${baseMsg} -1 Hati` : `${baseMsg} Combo Reset`,
      GAME_CONFIG.palette.berryRedHex
    );
    this.topHud.refresh();

    this.time.delayedCall(620, () => {
      this.transitionNextScene();
    });
  }

  private completeDelivery(): void {
    if (this.isResolving) return;
    this.isResolving = true;

    this.drawCustomerFace(true);
    const outcome = gameState.resolveDelivery(this.waiterStatus);
    sound.playPerfectChime();
    this.topHud.refresh();

    const bonusStr = outcome.speedBonus > 0 ? ' • Cepat +30!' : '';
    const comboStr = outcome.comboMult > 1 ? ` (x${outcome.comboMult.toFixed(1)})` : '';
    showFloatingFeedback(
      this,
      270,
      430,
      `+${outcome.totalPoints}${comboStr}`,
      GAME_CONFIG.palette.matchaGreenHex
    );
    if (bonusStr || this.waiterStatus === 'Sedikit Tumpah') {
      const subMsg =
        this.waiterStatus === 'Sedikit Tumpah'
          ? 'Sedikit Tumpah'
          : 'Pelanggan Senang! Cepat +30';
      showFloatingFeedback(
        this,
        270,
        476,
        subMsg,
        this.waiterStatus === 'Sedikit Tumpah'
          ? GAME_CONFIG.palette.warningAmberHex
          : GAME_CONFIG.palette.caramelAmberHex
      );
    }

    // Slide cup onto table visually
    this.tweens.add({
      targets: this.trayCupContainer,
      y: -120,
      scaleX: 0.72,
      scaleY: 0.72,
      alpha: 0,
      duration: 260,
      ease: 'Quad.easeOut',
    });

    this.time.delayedCall(580, () => {
      this.transitionNextScene();
    });
  }

  private transitionNextScene(): void {
    const targetScene = gameState.isFinished ? 'ResultScene' : 'BaristaScene';
    this.cameras.main.fadeOut(GAME_CONFIG.core.transitionDurationMs / 2, 44, 26, 17);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(targetScene);
    });
  }

  public update(time: number, delta: number): void {
    const dt = delta / 1000;

    if (!this.isResolving) {
      const events = gameState.tick(dt, true);
      if (events.walkedOutTickets.length > 0) {
        sound.playError();
        showFloatingFeedback(
          this,
          270,
          260,
          gameState.maxHearts !== null ? 'Antrean Bar Pergi! -1 Hati' : 'Antrean Bar Pergi!',
          GAME_CONFIG.palette.berryRedHex
        );
      }
      if (events.ended) {
        this.isResolving = true;
        this.cameras.main.fadeOut(280, 44, 26, 17);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
          this.scene.start('ResultScene');
        });
        return;
      }
    }

    if (gameState.isPaused || this.isResolving) {
      return;
    }

    // 1. Advance Auto-Walk progress
    this.walkElapsedSec += dt;
    const walkProgress = Math.min(1, this.walkElapsedSec / this.walkDurationSec);

    // Draw progress bar inside destination pill
    this.progressBarG.clear();
    this.progressBarG.fillStyle(GAME_CONFIG.palette.oatMilk, 1);
    this.progressBarG.fillRoundedRect(150, 156, 240, 8, 4);
    this.progressBarG.fillStyle(GAME_CONFIG.palette.matchaGreen, 1);
    this.progressBarG.fillRoundedRect(150, 156, Math.max(8, 240 * walkProgress), 8, 4);

    // 2. Update Balance Meter physics (momentum + wet floor wobble + natural straight recovery)
    if (this.wetSlipTimer > 0) {
      this.wetSlipTimer = Math.max(0, this.wetSlipTimer - dt);
      const wobble =
        (Math.sin(time * 0.024) + 0.55 * this.wetDriftDir) *
        GAME_CONFIG.waiter.wetFloorWobbleStrength *
        dt *
        2.1;
      this.balance = Phaser.Math.Clamp(this.balance + wobble, -1, 1);
    } else {
      // Smoothly stabilize back toward 0 when walking straight
      if (Math.abs(this.balance) > 0.01) {
        const sign = Math.sign(this.balance);
        const mag = Math.max(0, Math.abs(this.balance) - GAME_CONFIG.waiter.balanceRecoveryRate * dt);
        this.balance = sign * mag;
      }
    }

    // Extreme tilt from stacked hits or panic zig-zag causes tray flip!
    if (Math.abs(this.balance) >= GAME_CONFIG.waiter.dropThreshold) {
      this.triggerFatalDrop('Nampan Tumpah Habis!');
      return;
    }

    // Check if severe wobble downgraded drink to Sedikit Tumpah
    if (
      Math.abs(this.balance) >= GAME_CONFIG.waiter.spillThreshold &&
      this.waiterStatus === 'Utuh'
    ) {
      this.waiterStatus = 'Sedikit Tumpah';
      sound.playError();
      showFloatingFeedback(
        this,
        this.currentTrayX,
        660,
        'Sedikit Tumpah!',
        GAME_CONFIG.palette.warningAmberHex
      );
    }

    this.balanceMeter.update(this.balance, this.wetSlipTimer > 0);

    // 3. Smoothly move Tray to target lane + walking bob + tilt angle
    const targetTrayX = this.getLaneXAtZ(this.laneIndex, GAME_CONFIG.waiter.playerZ);
    this.currentTrayX = Phaser.Math.Linear(this.currentTrayX, targetTrayX, Math.min(1, dt * 14));
    const walkBob = Math.sin(time * 0.014 * gameState.getShiftConfig().waiterSpeed) * 5;
    this.trayContainer.setPosition(this.currentTrayX, 868 + walkBob);
    this.trayContainer.setAngle(this.balance * 20);

    // 4. Update Obstacles & Warning Banner
    let activeWarning = false;
    const obsTravelSec = 1.65 / gameState.getShiftConfig().waiterSpeed;

    for (const obs of this.obstacles) {
      const timeUntilSpawn = obs.spawnTimeSec - this.walkElapsedSec;

      // 1-second early warning for Walking Customer
      if (
        obs.kind === 'customer' &&
        timeUntilSpawn <= GAME_CONFIG.waiter.customerWarningLeadSec &&
        !obs.hit &&
        obs.z < GAME_CONFIG.waiter.playerZ + 0.06
      ) {
        activeWarning = true;
        const dirWord = obs.crossDir === 1 ? 'KIRI KE KANAN' : 'KANAN KE KIRI';
        this.warningText.setText(`AWAS! PELANGGAN (${dirWord})`);
      }

      if (this.walkElapsedSec < obs.spawnTimeSec) {
        continue;
      }

      obs.z = (this.walkElapsedSec - obs.spawnTimeSec) / obsTravelSec;
      if (obs.z > 1.12) {
        obs.container.setVisible(false);
        continue;
      }

      // Walking customer glides smoothly to reach middle lane (1) right at player plane (playerZ)
      let currentLanePos = obs.lane;
      if (obs.kind === 'customer' && obs.crossStartLane !== undefined && obs.crossDir !== undefined) {
        const crossProgress = obs.z / GAME_CONFIG.waiter.playerZ;
        currentLanePos = Phaser.Math.Clamp(
          obs.crossStartLane + obs.crossDir * (crossProgress * 1.04),
          0,
          2
        );
      }

      const ox = this.getLaneXAtZ(currentLanePos, obs.z);
      const oy = this.getYAtZ(obs.z);
      const scale = Phaser.Math.Linear(0.24, 1.18, Math.pow(obs.z, 1.25));
      const alpha = Math.min(1, 0.45 + obs.z * 1.4);

      obs.container.setVisible(true);
      obs.container.setPosition(ox, oy);
      obs.container.setScale(scale);
      obs.container.setAlpha(alpha);
      obs.container.setDepth(Math.floor(150 + oy * 0.25));

      // Collision check near player plane
      const zDist = Math.abs(obs.z - GAME_CONFIG.waiter.playerZ);
      const laneDist = Math.abs(currentLanePos - this.laneIndex);
      if (!obs.hit && zDist <= 0.075 && laneDist <= 0.45) {
        obs.hit = true;
        this.handleObstacleHit(obs);
        if (this.isResolving) return;
      }
    }

    this.warningBanner.setVisible(activeWarning);

    // 5. Destination Table scales up during final 32% of walk
    const tableStart = 0.68;
    if (walkProgress >= tableStart) {
      const tp = (walkProgress - tableStart) / (1 - tableStart);
      const tz = Phaser.Math.Linear(0.05, 0.62, tp);
      this.tableContainer.setAlpha(Math.min(1, tp * 2.2));
      this.tableContainer.setPosition(270, this.getYAtZ(tz));
      this.tableContainer.setScale(Phaser.Math.Linear(0.24, 1.05, tp));
      this.tableContainer.setDepth(160);
    }

    // 6. Arrival at destination table!
    if (walkProgress >= 1) {
      this.completeDelivery();
      return;
    }

    // Periodic Top HUD refresh
    this.uiRefreshTimer += dt;
    if (this.uiRefreshTimer >= 0.1) {
      this.uiRefreshTimer = 0;
      this.topHud.refresh();
    }
  }

  private handleObstacleHit(obs: LaneObstacle): void {
    if (obs.kind === 'customer') {
      this.triggerFatalDrop();
      return;
    }

    if (obs.kind === 'chair') {
      sound.playError();
      this.cameras.main.shake(170, 0.009);
      const pushDir = this.balance >= 0 ? 1 : -1;
      this.balance = Phaser.Math.Clamp(
        this.balance + pushDir * GAME_CONFIG.waiter.chairTiltImpulse,
        -1,
        1
      );
      if (this.waiterStatus === 'Utuh') {
        this.waiterStatus = 'Sedikit Tumpah';
      }
      showFloatingFeedback(
        this,
        this.currentTrayX,
        620,
        'Senggol Kursi! Sedikit Tumpah',
        GAME_CONFIG.palette.warningAmberHex
      );
    } else if (obs.kind === 'wet_floor') {
      sound.playError();
      this.cameras.main.shake(140, 0.006);
      this.wetSlipTimer = GAME_CONFIG.waiter.wetFloorWobbleDurationSec;
      this.wetDriftDir = this.balance >= 0 ? 1 : -1;
      showFloatingFeedback(
        this,
        this.currentTrayX,
        620,
        'Lantai Basah! Licin 1.5s',
        GAME_CONFIG.palette.warningAmberHex
      );
    }
  }
}
