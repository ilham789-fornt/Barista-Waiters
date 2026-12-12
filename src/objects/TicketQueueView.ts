import Phaser from 'phaser';
import { GAME_CONFIG, getModifierLabel } from '../config/gameConfig';
import { OrderTicket } from '../state/GameState';

export class TicketQueueView {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private cards: Phaser.GameObjects.Container[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 92).setDepth(320);
  }

  public render(tickets: OrderTicket[], activeStepIndex: number, stepProgressCount: number): void {
    this.cards.forEach((c) => c.destroy());
    this.cards = [];

    if (tickets.length === 0) {
      return;
    }

    // Slot 0: Primary active ticket (left, detailed)
    const primary = this.buildPrimaryCard(tickets[0], activeStepIndex, stepProgressCount);
    primary.setPosition(14, 0);
    this.container.add(primary);
    this.cards.push(primary);

    // Slots 1 & 2: Waiting queue tickets (right side, compact)
    for (let i = 1; i < Math.min(3, tickets.length); i++) {
      const compact = this.buildCompactCard(tickets[i], i + 1);
      compact.setPosition(286 + (i - 1) * 124, 0);
      this.container.add(compact);
      this.cards.push(compact);
    }
  }

  private buildPrimaryCard(
    ticket: OrderTicket,
    activeStepIndex: number,
    stepProgressCount: number
  ): Phaser.GameObjects.Container {
    const w = 262;
    const stepRows = ticket.steps.length;
    const modifierLabel = getModifierLabel(ticket.modifier);
    const h = 76 + stepRows * 24 + (modifierLabel ? 26 : 0);

    const card = this.scene.add.container(0, 0);
    const g = this.scene.add.graphics();

    // Paper drop shadow + body
    g.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.28);
    g.fillRoundedRect(3, 5, w, h, 14);

    g.fillStyle(GAME_CONFIG.palette.warmCream, 0.98);
    g.fillRoundedRect(0, 0, w, h, 14);

    // Active caramel highlight border
    g.lineStyle(3, GAME_CONFIG.palette.caramelAmber, 1);
    g.strokeRoundedRect(0, 0, w, h, 14);

    // Header band
    const menu = GAME_CONFIG.menus[ticket.menuId];
    g.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
    g.fillRoundedRect(0, 0, w, 34, { tl: 14, tr: 14, bl: 0, br: 0 });

    // Menu color dot
    g.fillStyle(menu.accentColor, 1);
    g.fillCircle(18, 17, 7);
    g.lineStyle(2, GAME_CONFIG.palette.warmCream, 0.9);
    g.strokeCircle(18, 17, 7);

    const headerTitle = this.scene.add
      .text(32, 17, menu.name, {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '17px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0, 0.5);

    const tableTag = this.scene.add
      .text(w - 10, 17, `Meja ${ticket.tableNumber}`, {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '15px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.oatMilkHex,
      })
      .setOrigin(1, 0.5);

    card.add([g, headerTitle, tableTag]);

    let cursorY = 44;

    if (modifierLabel) {
      const modBg = this.scene.add.graphics();
      modBg.fillStyle(GAME_CONFIG.palette.berryRed, 1);
      modBg.fillRoundedRect(12, cursorY - 4, w - 24, 22, 8);
      const modText = this.scene.add
        .text(w / 2, cursorY + 7, `CATATAN: ${modifierLabel.toUpperCase()}`, {
          fontFamily: GAME_CONFIG.typography.body,
          fontSize: '14px',
          fontStyle: 'bold',
          color: GAME_CONFIG.palette.whiteHex,
        })
        .setOrigin(0.5);
      card.add([modBg, modText]);
      cursorY += 26;
    }

    // Recipe steps list
    ticket.steps.forEach((step, idx) => {
      const done = idx < activeStepIndex;
      const isCurrent = idx === activeStepIndex;

      if (isCurrent) {
        g.fillStyle(GAME_CONFIG.palette.oatMilk, 0.9);
        g.fillRoundedRect(10, cursorY - 4, w - 20, 22, 6);
      }

      // Status marker circle / check vector (no emoji)
      const markerX = 22;
      const markerY = cursorY + 7;
      if (done) {
        g.fillStyle(GAME_CONFIG.palette.matchaGreen, 1);
        g.fillCircle(markerX, markerY, 7);
        g.lineStyle(2, GAME_CONFIG.palette.white, 1);
        g.lineBetween(markerX - 3, markerY, markerX - 1, markerY + 3);
        g.lineBetween(markerX - 1, markerY + 3, markerX + 4, markerY - 3);
      } else if (isCurrent) {
        g.fillStyle(GAME_CONFIG.palette.caramelAmber, 1);
        g.fillCircle(markerX, markerY, 7);
      } else {
        g.lineStyle(2, GAME_CONFIG.palette.roastedOak, 0.6);
        g.strokeCircle(markerX, markerY, 6);
      }

      let stepText = step.label;
      if (isCurrent && (step.type === 'tap' || step.type === 'swipe') && step.count) {
        stepText = `${step.label} (${stepProgressCount}/${step.count})`;
      }

      const txt = this.scene.add
        .text(36, cursorY + 7, stepText, {
          fontFamily: GAME_CONFIG.typography.body,
          fontSize: '16px',
          fontStyle: isCurrent ? 'bold' : 'normal',
          color: done
            ? GAME_CONFIG.palette.matchaGreenHex
            : isCurrent
              ? GAME_CONFIG.palette.darkEspressoHex
              : GAME_CONFIG.palette.roastedOakHex,
        })
        .setOrigin(0, 0.5);
      card.add(txt);
      cursorY += 24;
    });

    // Patience bar at bottom of card
    const ratio = Math.max(0, Math.min(1, ticket.patienceRemainingSec / ticket.maxPatienceSec));
    const barX = 12;
    const barY = h - 18;
    const barW = w - 24;
    const barH = 10;
    g.fillStyle(GAME_CONFIG.palette.oatMilk, 1);
    g.fillRoundedRect(barX, barY, barW, barH, 5);
    const barColor =
      ratio > 0.5
        ? GAME_CONFIG.palette.matchaGreen
        : ratio > 0.25
          ? GAME_CONFIG.palette.warningAmber
          : GAME_CONFIG.palette.berryRed;
    g.fillStyle(barColor, 1);
    g.fillRoundedRect(barX, barY, Math.max(6, barW * ratio), barH, 5);

    return card;
  }

  private buildCompactCard(ticket: OrderTicket, queueNumber: number): Phaser.GameObjects.Container {
    const w = 116;
    const h = 92;
    const card = this.scene.add.container(0, 0);
    const g = this.scene.add.graphics();

    g.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.24);
    g.fillRoundedRect(2, 4, w, h, 12);

    g.fillStyle(GAME_CONFIG.palette.warmCream, 0.94);
    g.fillRoundedRect(0, 0, w, h, 12);

    g.lineStyle(2, GAME_CONFIG.palette.roastedOak, 0.75);
    g.strokeRoundedRect(0, 0, w, h, 12);

    const menu = GAME_CONFIG.menus[ticket.menuId];
    const modLabel = getModifierLabel(ticket.modifier);

    const topLabel = this.scene.add
      .text(10, 14, `#${queueNumber} • Meja ${ticket.tableNumber}`, {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '13px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.roastedOakHex,
      })
      .setOrigin(0, 0.5);

    const nameLabel = this.scene.add
      .text(10, 38, menu.shortName, {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '16px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(0, 0.5);

    card.add([g, topLabel, nameLabel]);

    if (modLabel) {
      g.fillStyle(GAME_CONFIG.palette.berryRed, 1);
      g.fillRoundedRect(10, 50, w - 20, 18, 6);
      const modTxt = this.scene.add
        .text(w / 2, 59, modLabel, {
          fontFamily: GAME_CONFIG.typography.body,
          fontSize: '12px',
          fontStyle: 'bold',
          color: GAME_CONFIG.palette.whiteHex,
        })
        .setOrigin(0.5);
      card.add(modTxt);
    }

    const ratio = Math.max(0, Math.min(1, ticket.patienceRemainingSec / ticket.maxPatienceSec));
    g.fillStyle(GAME_CONFIG.palette.oatMilk, 1);
    g.fillRoundedRect(10, h - 16, w - 20, 8, 4);
    const barColor =
      ratio > 0.5
        ? GAME_CONFIG.palette.matchaGreen
        : ratio > 0.25
          ? GAME_CONFIG.palette.warningAmber
          : GAME_CONFIG.palette.berryRed;
    g.fillStyle(barColor, 1);
    g.fillRoundedRect(10, h - 16, Math.max(4, (w - 20) * ratio), 8, 4);

    return card;
  }
}
