import Phaser from 'phaser';
import {
  GAME_CONFIG,
  IngredientId,
  RecipeStep,
} from '../config/gameConfig';
import { CupView } from '../objects/CupView';
import { TicketQueueView } from '../objects/TicketQueueView';
import { TopHud } from '../objects/TopHud';
import { DeliveryPayload, LiquidLayer, gameState } from '../state/GameState';
import { sound } from '../utils/sound';
import { showFloatingFeedback } from '../utils/uiHelpers';

interface IngredientButtonEntry {
  id: IngredientId | 'trash';
  container: Phaser.GameObjects.Container;
  highlightG: Phaser.GameObjects.Graphics;
  cardG: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  w: number;
  h: number;
}

export class BaristaScene extends Phaser.Scene {
  private topHud!: TopHud;
  private ticketView!: TicketQueueView;
  private cupView!: CupView;
  private espressoMachine!: Phaser.GameObjects.Image;
  private counterZoneHighlight!: Phaser.GameObjects.Graphics;
  private stirGuideBanner!: Phaser.GameObjects.Container;
  private stirGuideText!: Phaser.GameObjects.Text;
  private buttons: IngredientButtonEntry[] = [];

  // Active cup brew state
  private activeTicketId: number | null = null;
  private activeStepIndex = 0;
  private currentLiquidLevel = 0;
  private layers: LiquidLayer[] = [];
  private stepAccuracyScores: number[] = [];
  private iceCount = 0;
  private caramelCount = 0;
  private lemonCount = 0;
  private stepActionCount = 0;
  private stirred = false;
  private wrongMistakeCount = 0;

  // Pour hold state
  private isPouring = false;
  private pouringIngredient: IngredientId | null = null;
  private pourStartLevel = 0;

  // Swipe tracking (for Stir and Swipe-Up to Counter)
  private dragStartX = 0;
  private dragStartY = 0;
  private dragActive = false;
  private lastStirDir = 0;
  private isTransitioning = false;
  private uiRefreshTimer = 0;

  constructor() {
    super({ key: 'BaristaScene' });
  }

  public create(): void {
    const { width, height } = GAME_CONFIG.viewport;
    this.isTransitioning = false;
    this.isPouring = false;
    this.pouringIngredient = null;
    this.buttons = [];
    this.resetCupState();

    // 300ms fade in (second half of 0.6s transition)
    this.cameras.main.fadeIn(GAME_CONFIG.core.transitionDurationMs / 2, 44, 26, 17);

    // 1. Background (2D POV Bar with Counter window & wooden table)
    this.add.image(width / 2, height / 2, 'bg_bar_pov').setDisplaySize(width, height);

    // Evening ambiance overlay for Shift Malam (Rush Hour)
    if (gameState.shiftId === 'malam') {
      this.add
        .rectangle(width / 2, height / 2, width, height, 0x1e132b, 0.22)
        .setDepth(50);
    }

    // 2. Counter pass drop highlight (shown when cup is complete)
    this.counterZoneHighlight = this.add.graphics().setDepth(180);
    const counterTapZone = this.add
      .zone(width / 2, 455, 360, 120)
      .setInteractive({ useHandCursor: true })
      .setDepth(190);
    counterTapZone.on('pointerdown', () => {
      if (this.isCupReadyToSend() && !gameState.isPaused && !this.isTransitioning) {
        this.sendCupToCounter();
      }
    });

    // 3. Ready-to-use Espresso Machine sitting on the left side of the bar table
    this.espressoMachine = this.add
      .image(88, 694, 'espresso_machine_idle')
      .setOrigin(0.5, 1)
      .setDisplaySize(166, 166)
      .setDepth(205);

    // 4. Active working cup on wooden bar table (origin 0.5, 1)
    this.cupView = new CupView(this, 270, 704);

    // 5. Stirring helper banner (visible only during 'swipe' step)
    this.buildStirGuideBanner();

    // 6. Top HUD & Ticket Queue
    this.topHud = new TopHud(this, {
      showMiniQueue: false,
      onRestart: () => {
        gameState.startShift(gameState.shiftId);
        this.scene.restart();
      },
      onExitHome: () => {
        this.scene.start('HomeScene');
      },
    });
    this.ticketView = new TicketQueueView(this);

    // 7. Bottom Control Zone (25% thumb zone: y = 720..960)
    this.buildThumbZoneControls();

    // 8. Global swipe detection in play area (for Stirring & Swiping Up to Counter)
    this.setupPlayAreaGestures();

    // Sync immediately with active ticket
    this.syncWithActiveTicket(true);
  }

  private buildStirGuideBanner(): void {
    this.stirGuideBanner = this.add.container(270, 446).setDepth(340).setVisible(false);
    const bg = this.add.graphics();
    bg.fillStyle(GAME_CONFIG.palette.roastedOak, 0.96);
    bg.fillRoundedRect(-156, -22, 312, 44, 14);
    bg.lineStyle(2.5, GAME_CONFIG.palette.warmCream, 1);
    bg.strokeRoundedRect(-156, -22, 312, 44, 14);

    // Left-Right directional vector arrows (no emoji)
    bg.fillStyle(GAME_CONFIG.palette.caramelAmber, 1);
    bg.fillTriangle(-144, 0, -132, -8, -132, 8);
    bg.fillTriangle(144, 0, 132, -8, 132, 8);

    this.stirGuideText = this.add
      .text(0, 0, 'Geser Kiri-Kanan untuk Aduk (0/4)', {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '16px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0.5);

    this.stirGuideBanner.add([bg, this.stirGuideText]);
  }

  private buildThumbZoneControls(): void {
    const { width } = GAME_CONFIG.viewport;

    // Warm dark oak tray backdrop for thumb zone
    const dockBg = this.add.graphics().setDepth(260);
    dockBg.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.94);
    dockBg.fillRect(0, 718, width, 242);
    dockBg.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
    dockBg.fillRect(0, 716, width, 5);

    const isExpandedMenu = gameState.shiftId !== 'pagi';
    const layout: Array<{ id: IngredientId | 'trash'; label: string; texture: string }> =
      isExpandedMenu
        ? [
            { id: 'espresso', label: 'Espresso', texture: 'espresso_machine_idle' },
            { id: 'milk', label: 'Susu', texture: 'ing_milk_pitcher' },
            { id: 'water', label: 'Air', texture: 'ing_water_pitcher' },
            { id: 'gula_aren', label: 'Gula Aren', texture: 'ing_gula_aren' },
            { id: 'matcha', label: 'Matcha', texture: 'ing_matcha' },
            { id: 'caramel_syrup', label: 'Karamel', texture: 'ing_caramel' },
            { id: 'choco', label: 'Cokelat', texture: 'ing_choco' },
            { id: 'tea', label: 'Teh', texture: 'ing_tea' },
            { id: 'lemon', label: 'Lemon', texture: 'ing_lemon' },
            { id: 'ice', label: 'Es Batu', texture: 'ing_ice_bucket' },
            { id: 'spoon', label: 'Aduk', texture: 'ing_spoon' },
            { id: 'trash', label: 'Buang', texture: 'btn_trash' },
          ]
        : [
            { id: 'espresso', label: 'Espresso', texture: 'espresso_machine_idle' },
            { id: 'water', label: 'Air', texture: 'ing_water_pitcher' },
            { id: 'milk', label: 'Susu', texture: 'ing_milk_pitcher' },
            { id: 'gula_aren', label: 'Gula Aren', texture: 'ing_gula_aren' },
            { id: 'matcha', label: 'Matcha', texture: 'ing_matcha' },
            { id: 'ice', label: 'Es Batu', texture: 'ing_ice_bucket' },
            { id: 'spoon', label: 'Aduk', texture: 'ing_spoon' },
            { id: 'trash', label: 'Buang', texture: 'btn_trash' },
          ];

    const cols = isExpandedMenu ? 6 : 4;
    const btnW = isExpandedMenu ? 74 : 116;
    const btnH = 96;
    const gapX = isExpandedMenu ? 12 : 14;
    const gapY = 14;
    const totalW = cols * btnW + (cols - 1) * gapX;
    const startX = (width - totalW) / 2 + btnW / 2;
    const startY = 782;

    layout.forEach((item, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const bx = startX + col * (btnW + gapX);
      const by = startY + row * (btnH + gapY);

      const container = this.add.container(bx, by).setDepth(280);
      const cardG = this.add.graphics();
      const highlightG = this.add.graphics();

      const isTrash = item.id === 'trash';
      const drawCard = (pressed: boolean) => {
        cardG.clear();
        const shadowColor = isTrash
          ? GAME_CONFIG.palette.berryRedDark
          : GAME_CONFIG.palette.roastedOakDark;
        const fillColor = isTrash
          ? 0xf7dede
          : GAME_CONFIG.palette.warmCream;
        const yOff = pressed ? 3 : 0;

        cardG.fillStyle(shadowColor, 1);
        cardG.fillRoundedRect(-btnW / 2, -btnH / 2 + 5, btnW, btnH, 14);
        cardG.fillStyle(fillColor, 1);
        cardG.fillRoundedRect(-btnW / 2, -btnH / 2 + yOff, btnW, btnH, 14);
        cardG.lineStyle(
          2.5,
          isTrash ? GAME_CONFIG.palette.berryRed : GAME_CONFIG.palette.roastedOak,
          0.95
        );
        cardG.strokeRoundedRect(-btnW / 2, -btnH / 2 + yOff, btnW, btnH, 14);
      };
      drawCard(false);

      const iconSize = isExpandedMenu ? 44 : 54;
      const icon = this.add
        .image(0, -13, item.texture)
        .setDisplaySize(iconSize, iconSize);

      const lbl = this.add
        .text(0, 31, item.label, {
          fontFamily: GAME_CONFIG.typography.display,
          fontSize: isExpandedMenu ? '13px' : '15px',
          fontStyle: 'bold',
          color: isTrash
            ? GAME_CONFIG.palette.berryRedDarkHex
            : GAME_CONFIG.palette.darkEspressoHex,
        })
        .setOrigin(0.5);

      container.add([cardG, highlightG, icon, lbl]);
      container.setSize(btnW, btnH);
      container.setInteractive({ useHandCursor: true });

      container.on('pointerdown', () => {
        if (gameState.isPaused || this.isTransitioning || gameState.isFinished) return;
        drawCard(true);
        this.tweens.add({
          targets: container,
          scaleX: 0.94,
          scaleY: 0.94,
          duration: 55,
          ease: 'Quad.easeOut',
        });
        this.handleButtonPress(item.id);
      });

      const handleUp = () => {
        drawCard(false);
        this.tweens.add({
          targets: container,
          scaleX: 1,
          scaleY: 1,
          duration: 85,
          ease: 'Back.easeOut',
        });
        if (item.id !== 'trash') {
          this.handleButtonRelease(item.id);
        }
      };

      container.on('pointerup', handleUp);
      container.on('pointerout', handleUp);

      this.buttons.push({
        id: item.id,
        container,
        highlightG,
        cardG,
        x: bx,
        y: by,
        w: btnW,
        h: btnH,
      });
    });
  }

  private setupPlayAreaGestures(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (gameState.isPaused || this.isTransitioning || gameState.isFinished) return;
      if (pointer.y > 715 || pointer.y < 86) return;
      this.dragActive = true;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.dragActive || gameState.isPaused || this.isTransitioning) return;

      const step = this.getCurrentStep();
      if (step && step.type === 'swipe') {
        const dx = pointer.x - this.dragStartX;
        if (Math.abs(dx) >= GAME_CONFIG.core.minSwipeDistancePx) {
          const dir = dx > 0 ? 1 : -1;
          if (dir !== this.lastStirDir) {
            this.lastStirDir = dir;
            this.dragStartX = pointer.x;
            this.registerStirAction(dir);
          }
        }
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.isPouring && this.pouringIngredient) {
        this.finishPour();
      }
      if (!this.dragActive) return;
      this.dragActive = false;

      if (gameState.isPaused || this.isTransitioning || gameState.isFinished) return;

      const dy = pointer.y - this.dragStartY;
      if (this.isCupReadyToSend() && dy <= -GAME_CONFIG.core.counterSwipeUpMinPx) {
        this.sendCupToCounter();
      }
    });
  }

  private getCurrentStep(): RecipeStep | null {
    const ticket = gameState.getActiveBaristaTicket();
    if (!ticket) return null;
    if (this.activeStepIndex >= ticket.steps.length) return null;
    return ticket.steps[this.activeStepIndex];
  }

  private isCupReadyToSend(): boolean {
    const ticket = gameState.getActiveBaristaTicket();
    if (!ticket) return false;
    return this.activeStepIndex >= ticket.steps.length;
  }

  private handleButtonPress(id: IngredientId | 'trash'): void {
    if (id === 'trash') {
      sound.playClick();
      this.stopPourVisuals();
      this.resetCupState();
      this.cupView.resetVisuals();
      showFloatingFeedback(
        this,
        this.cupView.container.x,
        this.cupView.container.y - 160,
        'Gelas Dibuang',
        GAME_CONFIG.palette.roastedOakHex
      );
      this.refreshVisualState();
      return;
    }

    const ticket = gameState.getActiveBaristaTicket();
    if (!ticket) return;

    if (this.isCupReadyToSend()) {
      showFloatingFeedback(
        this,
        270,
        460,
        'Geser Gelas ke Counter!',
        GAME_CONFIG.palette.caramelAmberHex
      );
      return;
    }

    const step = this.getCurrentStep();
    if (!step) return;

    // Wrong ingredient check
    if (step.ingredient !== id) {
      sound.playError();
      this.wrongMistakeCount += 1;
      const meta = GAME_CONFIG.ingredients[id];
      if (meta.liquidColor) {
        this.cupView.playSplashEffect(meta.liquidColor);
      }
      this.cameras.main.shake(110, 0.004);
      showFloatingFeedback(
        this,
        270,
        490,
        `Salah! Butuh ${GAME_CONFIG.ingredients[step.ingredient].label}`,
        GAME_CONFIG.palette.berryRedHex
      );
      return;
    }

    if (step.type === 'pour') {
      this.isPouring = true;
      this.pouringIngredient = id;
      this.pourStartLevel = this.currentLiquidLevel;
      sound.startPour(this.currentLiquidLevel);

      if (id === 'espresso') {
        this.espressoMachine.setTexture('espresso_machine_brewing');
        this.tweens.add({
          targets: this.espressoMachine,
          x: 91,
          duration: 45,
          yoyo: true,
          repeat: -1,
        });
      }
    } else if (step.type === 'tap') {
      this.stepActionCount += 1;
      let doneMsg = 'Bahan Pas!';

      if (id === 'ice') {
        this.iceCount += 1;
        sound.playIceClink();
        this.cupView.addIceVisual(this.iceCount - 1, this.currentLiquidLevel);
        doneMsg = 'Es Pas!';
      } else if (id === 'caramel_syrup') {
        this.caramelCount += 1;
        sound.playStir();
        this.cupView.addCaramelVisual(this.currentLiquidLevel);
        doneMsg = 'Karamel Pas!';
      } else if (id === 'lemon') {
        this.lemonCount += 1;
        sound.playIceClink();
        this.cupView.addLemonVisual(this.currentLiquidLevel);
        doneMsg = 'Lemon Segar!';
      }

      const required = step.count ?? 2;
      if (this.stepActionCount >= required) {
        this.stepAccuracyScores.push(1.0);
        sound.playPerfectChime();
        showFloatingFeedback(
          this,
          270,
          495,
          doneMsg,
          GAME_CONFIG.palette.matchaGreenHex
        );
        this.advanceStep();
      } else {
        this.refreshVisualState();
      }
    } else if (step.type === 'swipe') {
      // Allow tapping Aduk button as accessible helper alongside cup swipe
      this.lastStirDir = this.lastStirDir === 1 ? -1 : 1;
      this.registerStirAction(this.lastStirDir);
    }
  }

  private handleButtonRelease(id: IngredientId): void {
    if (this.isPouring && this.pouringIngredient === id) {
      this.finishPour();
    }
  }

  private registerStirAction(dir: number): void {
    const step = this.getCurrentStep();
    if (!step || step.type !== 'swipe') return;

    this.stepActionCount += 1;
    sound.playStir();
    this.cupView.animateStirSwing(dir);

    const required = step.count ?? GAME_CONFIG.core.stirSwipesRequired;
    if (this.stepActionCount >= required) {
      this.stirred = true;
      this.stepAccuracyScores.push(1.0);
      sound.playPerfectChime();
      this.cupView.showSpoon(false);
      showFloatingFeedback(
        this,
        270,
        495,
        'Teraduk Rata!',
        GAME_CONFIG.palette.matchaGreenHex
      );
      this.advanceStep();
    } else {
      this.refreshVisualState();
    }
  }

  private finishPour(): void {
    const ing = this.pouringIngredient;
    const step = this.getCurrentStep();
    this.stopPourVisuals();

    if (!ing || !step || step.type !== 'pour' || step.targetLevel === undefined) {
      return;
    }

    const meta = GAME_CONFIG.ingredients[ing];
    const pouredLevel = this.currentLiquidLevel;
    const target = step.targetLevel;
    const diff = Math.abs(pouredLevel - target);

    this.layers.push({
      ingredient: ing,
      color: meta.liquidColor ?? GAME_CONFIG.palette.roastedOak,
      fromLevel: this.pourStartLevel,
      toLevel: Math.min(1.0, pouredLevel),
    });

    if (diff <= GAME_CONFIG.core.perfectTolerance) {
      this.stepAccuracyScores.push(1.0);
      sound.playPerfectChime();
      showFloatingFeedback(this, 270, 495, 'Perfect!', GAME_CONFIG.palette.matchaGreenHex);
    } else if (diff <= GAME_CONFIG.core.goodTolerance) {
      this.stepAccuracyScores.push(0.7);
      sound.playGoodChime();
      showFloatingFeedback(this, 270, 495, 'Good!', GAME_CONFIG.palette.warningAmberHex);
    } else {
      this.stepAccuracyScores.push(0.2);
      sound.playError();
      this.cupView.playSplashEffect(meta.liquidColor ?? GAME_CONFIG.palette.roastedOak);
      this.cameras.main.shake(140, 0.006);
      const label = pouredLevel > target ? 'Tumpah!' : 'Kurang Pas!';
      showFloatingFeedback(this, 270, 495, label, GAME_CONFIG.palette.berryRedHex);
    }

    // Clamp level slightly below top so subsequent pour steps remain visibly pourable
    this.currentLiquidLevel = Math.min(0.95, Math.max(this.currentLiquidLevel, 0.08));
    this.advanceStep();
  }

  private stopPourVisuals(): void {
    this.isPouring = false;
    this.pouringIngredient = null;
    sound.stopPour();
    this.tweens.killTweensOf(this.espressoMachine);
    this.espressoMachine.setX(88);
    this.espressoMachine.setTexture('espresso_machine_idle');
  }

  private advanceStep(): void {
    this.activeStepIndex += 1;
    this.stepActionCount = 0;
    this.lastStirDir = 0;
    this.refreshVisualState();
  }

  private sendCupToCounter(): void {
    const ticket = gameState.getActiveBaristaTicket();
    if (!ticket || this.isTransitioning) return;

    this.isTransitioning = true;
    this.stopPourVisuals();
    sound.playBellDing();

    // Compute overall barista accuracy & score per GDD
    const stepAvg =
      this.stepAccuracyScores.length > 0
        ? this.stepAccuracyScores.reduce((a, b) => a + b, 0) /
          this.stepAccuracyScores.length
        : 1.0;
    const mistakePenalty = this.wrongMistakeCount * 0.22;
    const finalAccuracy = Math.max(0.1, Math.min(1.0, stepAvg - mistakePenalty));

    let baristaScore: number = GAME_CONFIG.scoring.barista.poor;
    let baristaGrade: DeliveryPayload['baristaGrade'] = 'Kurang Pas';
    if (finalAccuracy >= 0.85) {
      baristaScore = GAME_CONFIG.scoring.barista.perfect;
      baristaGrade = 'Perfect';
    } else if (finalAccuracy >= 0.55) {
      baristaScore = GAME_CONFIG.scoring.barista.good;
      baristaGrade = 'Good';
    }

    const payload: DeliveryPayload = {
      ticket,
      baristaScore,
      baristaAccuracy: finalAccuracy,
      baristaGrade,
      layers: [...this.layers],
      iceCount: this.iceCount,
      caramelCount: this.caramelCount,
      lemonCount: this.lemonCount,
      stirred: this.stirred,
    };

    const heartLostFromWrongBrew = gameState.beginDelivery(payload);
    if (heartLostFromWrongBrew) {
      showFloatingFeedback(
        this,
        270,
        420,
        'Racikan Salah Total! -1 Hati',
        GAME_CONFIG.palette.berryRedHex
      );
    }

    // Animate cup sliding up onto the wooden Counter pass window
    this.cupView.setReadyToSend(false);
    this.tweens.add({
      targets: this.cupView.container,
      y: 486,
      scaleX: 0.62,
      scaleY: 0.62,
      duration: 210,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (gameState.isFinished) {
          this.cameras.main.fadeOut(280, 44, 26, 17);
          this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            this.scene.start('ResultScene');
          });
          return;
        }
        // First half (300ms) of the mandatory 0.6s solo estafet transition
        this.cameras.main.fadeOut(GAME_CONFIG.core.transitionDurationMs / 2, 44, 26, 17);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
          this.scene.start('WaiterScene');
        });
      },
    });
  }

  private resetCupState(): void {
    this.activeStepIndex = 0;
    this.currentLiquidLevel = 0;
    this.layers = [];
    this.stepAccuracyScores = [];
    this.iceCount = 0;
    this.caramelCount = 0;
    this.lemonCount = 0;
    this.stepActionCount = 0;
    this.stirred = false;
    this.wrongMistakeCount = 0;
    this.lastStirDir = 0;
  }

  private syncWithActiveTicket(forceReset: boolean): void {
    const ticket = gameState.getActiveBaristaTicket();
    const newId = ticket ? ticket.id : null;
    if (forceReset || newId !== this.activeTicketId) {
      this.activeTicketId = newId;
      this.stopPourVisuals();
      this.resetCupState();
      this.cupView.resetVisuals();
      this.cupView.container.setPosition(270, 704).setScale(1);
    }
    this.refreshVisualState();
  }

  private refreshVisualState(): void {
    const step = this.getCurrentStep();
    const ready = this.isCupReadyToSend();

    // Ticket Queue UI
    this.ticketView.render(gameState.tickets, this.activeStepIndex, this.stepActionCount);

    // Cup liquids & target green zone
    const activePourData =
      this.isPouring && this.pouringIngredient
        ? {
            color:
              GAME_CONFIG.ingredients[this.pouringIngredient].liquidColor ??
              GAME_CONFIG.palette.roastedOak,
            fromLevel: this.pourStartLevel,
            currentLevel: this.currentLiquidLevel,
          }
        : null;

    this.cupView.renderLiquids(this.layers, activePourData, this.stirred);
    this.cupView.renderTargetZone(
      step && step.type === 'pour' && step.targetLevel !== undefined
        ? step.targetLevel
        : null,
      this.currentLiquidLevel
    );

    // Spoon & Stir Guide
    const isStirStep = Boolean(step && step.type === 'swipe');
    this.cupView.showSpoon(isStirStep);
    this.stirGuideBanner.setVisible(isStirStep);
    if (isStirStep && step) {
      const req = step.count ?? GAME_CONFIG.core.stirSwipesRequired;
      this.stirGuideText.setText(
        `Geser Kiri-Kanan untuk Aduk (${this.stepActionCount}/${req})`
      );
    }

    // Counter drop highlight when finished
    this.cupView.setReadyToSend(ready);
    this.counterZoneHighlight.clear();
    if (ready) {
      this.counterZoneHighlight.fillStyle(GAME_CONFIG.palette.caramelAmber, 0.25);
      this.counterZoneHighlight.fillRoundedRect(86, 404, 368, 86, 16);
      this.counterZoneHighlight.lineStyle(4, GAME_CONFIG.palette.caramelAmber, 0.95);
      this.counterZoneHighlight.strokeRoundedRect(86, 404, 368, 86, 16);
    }

    // Highlight matching ingredient button in Thumb Zone (Zero Friction guidance)
    this.buttons.forEach((btn) => {
      btn.highlightG.clear();
      if (step && btn.id === step.ingredient) {
        btn.highlightG.lineStyle(4, GAME_CONFIG.palette.matchaGreen, 1);
        btn.highlightG.strokeRoundedRect(
          -btn.w / 2 - 3,
          -btn.h / 2 - 3,
          btn.w + 6,
          btn.h + 6,
          18
        );
      }
    });
  }

  public update(_time: number, delta: number): void {
    const dt = delta / 1000;

    if (!this.isTransitioning) {
      const events = gameState.tick(dt, false);

      if (events.walkedOutTickets.length > 0) {
        sound.playError();
        this.cameras.main.shake(150, 0.006);
        showFloatingFeedback(
          this,
          270,
          360,
          gameState.maxHearts !== null ? 'Pelanggan Pergi! -1 Hati' : 'Pelanggan Pergi!',
          GAME_CONFIG.palette.berryRedHex
        );
        this.syncWithActiveTicket(false);
      }

      if (events.spawnedTicket) {
        this.syncWithActiveTicket(false);
      }

      if (events.ended) {
        this.isTransitioning = true;
        this.stopPourVisuals();
        this.cameras.main.fadeOut(280, 44, 26, 17);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
          this.scene.start('ResultScene');
        });
        return;
      }
    }

    // Continuous pouring update (Hold & Release)
    if (this.isPouring && this.pouringIngredient && !gameState.isPaused && !this.isTransitioning) {
      this.currentLiquidLevel += GAME_CONFIG.core.pourRatePerSec * dt;
      sound.updatePourPitch(this.currentLiquidLevel);

      const step = this.getCurrentStep();
      const meta = GAME_CONFIG.ingredients[this.pouringIngredient];
      this.cupView.renderLiquids(
        this.layers,
        {
          color: meta.liquidColor ?? GAME_CONFIG.palette.roastedOak,
          fromLevel: this.pourStartLevel,
          currentLevel: this.currentLiquidLevel,
        },
        this.stirred
      );
      if (step && step.targetLevel !== undefined) {
        this.cupView.renderTargetZone(step.targetLevel, this.currentLiquidLevel);
      }

      if (this.currentLiquidLevel >= 1.04) {
        this.finishPour();
      }
    }

    // Refresh HUD & ticket patience bars ~10x/sec to stay silky 60 FPS
    this.uiRefreshTimer += dt;
    if (this.uiRefreshTimer >= 0.1) {
      this.uiRefreshTimer = 0;
      this.topHud.refresh();
      if (!this.isTransitioning) {
        this.ticketView.render(gameState.tickets, this.activeStepIndex, this.stepActionCount);
      }
    }
  }
}
