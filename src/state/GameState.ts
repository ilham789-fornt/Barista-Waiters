import {
  GAME_CONFIG,
  IngredientId,
  MenuId,
  ModifierId,
  RecipeStep,
  ShiftId,
  buildEffectiveSteps,
  getComboMultiplier,
} from '../config/gameConfig';

export interface LiquidLayer {
  ingredient: string;
  color: number;
  fromLevel: number;
  toLevel: number;
}

export interface OrderTicket {
  id: number;
  menuId: MenuId;
  tableNumber: number;
  modifier: ModifierId | null;
  steps: RecipeStep[];
  patienceRemainingSec: number;
  maxPatienceSec: number;
  customerVariant: number;
}

export interface DeliveryPayload {
  ticket: OrderTicket;
  baristaScore: number;
  baristaAccuracy: number;
  baristaGrade: 'Perfect' | 'Good' | 'Kurang Pas';
  layers: LiquidLayer[];
  iceCount: number;
  caramelCount: number;
  lemonCount: number;
  stirred: boolean;
}

export interface DeliveryOutcome {
  totalPoints: number;
  baristaScore: number;
  waiterScore: number;
  speedBonus: number;
  comboMult: number;
  comboAfter: number;
  waiterStatus: 'Utuh' | 'Sedikit Tumpah' | 'Jatuh';
  heartLost: boolean;
}

export interface TickEvents {
  walkedOutTickets: OrderTicket[];
  spawnedTicket: OrderTicket | null;
  ended: boolean;
}

class SessionState {
  public shiftId: ShiftId = 'pagi';
  public remainingSec = 120;
  public hearts: number | null = null;
  public maxHearts: number | null = null;
  public score = 0;
  public combo = 0;
  public maxCombo = 0;
  public tickets: OrderTicket[] = [];
  public activeDelivery: DeliveryPayload | null = null;
  public isPaused = false;
  public isFinished = false;
  public endReason: 'time_up' | 'no_hearts' | null = null;

  // Performance metrics for Result Screen
  public ordersDelivered = 0;
  public ordersDropped = 0;
  public ordersWalkedOut = 0;
  public baristaScoreTotal = 0;
  public waiterScoreTotal = 0;
  public baristaPerfectCount = 0;
  public baristaAccuracySum = 0;
  public baristaBrewCount = 0;
  public waiterSpillCount = 0;
  public speedBonusCount = 0;

  private nextTicketId = 1;
  private spawnCooldownSec = 0;
  private lastTableNumber = 0;

  public startShift(shiftId: ShiftId): void {
    const shift = GAME_CONFIG.shifts[shiftId];
    this.shiftId = shiftId;
    this.remainingSec = shift.durationSec;
    this.hearts = shift.hearts;
    this.maxHearts = shift.hearts;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.tickets = [];
    this.activeDelivery = null;
    this.isPaused = false;
    this.isFinished = false;
    this.endReason = null;

    this.ordersDelivered = 0;
    this.ordersDropped = 0;
    this.ordersWalkedOut = 0;
    this.baristaScoreTotal = 0;
    this.waiterScoreTotal = 0;
    this.baristaPerfectCount = 0;
    this.baristaAccuracySum = 0;
    this.baristaBrewCount = 0;
    this.waiterSpillCount = 0;
    this.speedBonusCount = 0;

    this.nextTicketId = 1;
    this.lastTableNumber = 0;
    this.spawnCooldownSec = shift.spawnIntervalSec * 0.65;

    // Spawn first ticket immediately so player starts brewing within 5 seconds
    this.spawnTicket();
  }

  public getShiftConfig() {
    return GAME_CONFIG.shifts[this.shiftId];
  }

  public getActiveBaristaTicket(): OrderTicket | null {
    return this.tickets.length > 0 ? this.tickets[0] : null;
  }

  public tick(deltaSec: number, inWaiterMode: boolean): TickEvents {
    const events: TickEvents = {
      walkedOutTickets: [],
      spawnedTicket: null,
      ended: false,
    };

    if (this.isPaused || this.isFinished) {
      return events;
    }

    // 1. Shift countdown (instant stop at 00:00, no overtime)
    this.remainingSec = Math.max(0, this.remainingSec - deltaSec);
    if (this.remainingSec <= 0) {
      this.isFinished = true;
      this.endReason = 'time_up';
      events.ended = true;
      return events;
    }

    // 2. Customer patience timers (0.85x speed for Solo)
    const patienceDecay = deltaSec * GAME_CONFIG.core.patienceSpeedMultiplier;
    const activeDeliveryId = inWaiterMode && this.activeDelivery ? this.activeDelivery.ticket.id : -1;

    for (let i = this.tickets.length - 1; i >= 0; i--) {
      const ticket = this.tickets[i];
      ticket.patienceRemainingSec = Math.max(0, ticket.patienceRemainingSec - patienceDecay);
      if (ticket.patienceRemainingSec <= 0 && ticket.id !== activeDeliveryId) {
        this.tickets.splice(i, 1);
        this.ordersWalkedOut += 1;
        this.combo = 0;
        events.walkedOutTickets.push(ticket);
        this.loseHeart();
      }
    }

    if (this.activeDelivery) {
      this.activeDelivery.ticket.patienceRemainingSec = Math.max(
        0,
        this.activeDelivery.ticket.patienceRemainingSec - patienceDecay
      );
    }

    if (this.isFinished) {
      events.ended = true;
      return events;
    }

    // 3. Spawn new tickets (paused while 3 slots are full)
    const totalActiveCount = this.tickets.length;
    if (totalActiveCount < GAME_CONFIG.core.maxActiveTickets) {
      this.spawnCooldownSec -= deltaSec;
      if (this.spawnCooldownSec <= 0 || (!inWaiterMode && totalActiveCount === 0)) {
        const spawned = this.spawnTicket();
        events.spawnedTicket = spawned;
        this.spawnCooldownSec = this.getShiftConfig().spawnIntervalSec;
      }
    } else if (!GAME_CONFIG.core.pauseSpawnWhenQueueFull) {
      this.spawnCooldownSec -= deltaSec;
    }

    return events;
  }

  public spawnTicket(): OrderTicket {
    const shift = this.getShiftConfig();
    const menuId =
      shift.allowedMenus[Math.floor(Math.random() * shift.allowedMenus.length)];

    let modifier: ModifierId | null = null;
    if (shift.enableModifiers && Math.random() < shift.modifierChance) {
      const hasIce = GAME_CONFIG.menus[menuId].steps.some((s) => s.ingredient === 'ice');
      const hasEspresso = GAME_CONFIG.menus[menuId].steps.some(
        (s) => s.ingredient === 'espresso'
      );
      const candidates: ModifierId[] = [];
      if (hasIce) candidates.push('less_ice');
      if (hasEspresso) candidates.push('extra_shot');
      if (candidates.length > 0) {
        modifier = candidates[Math.floor(Math.random() * candidates.length)];
      }
    }

    let tableNumber = Math.floor(Math.random() * GAME_CONFIG.core.tableCount) + 1;
    if (tableNumber === this.lastTableNumber) {
      tableNumber = (tableNumber % GAME_CONFIG.core.tableCount) + 1;
    }
    this.lastTableNumber = tableNumber;

    const ticket: OrderTicket = {
      id: this.nextTicketId++,
      menuId,
      tableNumber,
      modifier,
      steps: buildEffectiveSteps(menuId, modifier),
      patienceRemainingSec: GAME_CONFIG.core.baseCustomerPatienceSec,
      maxPatienceSec: GAME_CONFIG.core.baseCustomerPatienceSec,
      customerVariant: Math.floor(Math.random() * 3),
    };

    this.tickets.push(ticket);
    return ticket;
  }

  public beginDelivery(payload: DeliveryPayload): boolean {
    const idx = this.tickets.findIndex((t) => t.id === payload.ticket.id);
    if (idx !== -1) {
      this.tickets.splice(idx, 1);
    }

    this.baristaBrewCount += 1;
    this.baristaAccuracySum += payload.baristaAccuracy;
    if (payload.baristaGrade === 'Perfect') {
      this.baristaPerfectCount += 1;
    }

    let heartLost = false;
    if (payload.baristaAccuracy < GAME_CONFIG.core.wrongAccuracyHeartThreshold) {
      this.combo = 0;
      heartLost = this.loseHeart();
    }

    this.activeDelivery = payload;
    return heartLost;
  }

  public resolveDelivery(waiterStatus: 'Utuh' | 'Sedikit Tumpah' | 'Jatuh'): DeliveryOutcome {
    const delivery = this.activeDelivery;
    this.activeDelivery = null;

    if (!delivery) {
      return {
        totalPoints: 0,
        baristaScore: 0,
        waiterScore: 0,
        speedBonus: 0,
        comboMult: 1,
        comboAfter: this.combo,
        waiterStatus,
        heartLost: false,
      };
    }

    if (waiterStatus === 'Jatuh') {
      this.ordersDropped += 1;
      this.combo = 0;
      const heartLost = this.loseHeart();
      return {
        totalPoints: 0,
        baristaScore: delivery.baristaScore,
        waiterScore: GAME_CONFIG.scoring.waiter.dropped,
        speedBonus: 0,
        comboMult: 1,
        comboAfter: 0,
        waiterStatus,
        heartLost,
      };
    }

    const waiterScore =
      waiterStatus === 'Utuh'
        ? GAME_CONFIG.scoring.waiter.intact
        : GAME_CONFIG.scoring.waiter.spilled;

    if (waiterStatus === 'Sedikit Tumpah') {
      this.waiterSpillCount += 1;
    }

    const patienceRatio =
      delivery.ticket.patienceRemainingSec / delivery.ticket.maxPatienceSec;
    const speedBonus =
      patienceRatio > GAME_CONFIG.scoring.speedBonusMinPatienceRatio
        ? GAME_CONFIG.scoring.speedBonus
        : 0;
    if (speedBonus > 0) {
      this.speedBonusCount += 1;
    }

    const badBrew =
      delivery.baristaAccuracy < GAME_CONFIG.core.wrongAccuracyHeartThreshold;
    if (badBrew) {
      this.combo = 0;
    } else {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
    }

    const comboMult = getComboMultiplier(Math.max(1, this.combo));
    const totalPoints = Math.round(
      (delivery.baristaScore + waiterScore + speedBonus) * comboMult
    );

    this.score += totalPoints;
    this.baristaScoreTotal += delivery.baristaScore;
    this.waiterScoreTotal += waiterScore;
    this.ordersDelivered += 1;

    return {
      totalPoints,
      baristaScore: delivery.baristaScore,
      waiterScore,
      speedBonus,
      comboMult,
      comboAfter: this.combo,
      waiterStatus,
      heartLost: false,
    };
  }

  public loseHeart(): boolean {
    if (this.hearts === null) {
      return false;
    }
    this.hearts = Math.max(0, this.hearts - 1);
    if (this.hearts <= 0) {
      this.isFinished = true;
      this.endReason = 'no_hearts';
    }
    return true;
  }

  public computeStars(): number {
    if (this.endReason === 'no_hearts') {
      return 0;
    }
    const [s1, s2, s3] = this.getShiftConfig().starThresholds;
    if (this.score >= s3) return 3;
    if (this.score >= s2) return 2;
    if (this.score >= s1) return 1;
    return 0;
  }

  public computeBadge(): { title: string; subtitle: string; color: number } {
    if (this.endReason === 'no_hearts') {
      return {
        title: 'Butuh Istirahat',
        subtitle: 'Hati Kafe habis sebelum shift selesai',
        color: GAME_CONFIG.palette.berryRed,
      };
    }
    if (this.ordersDropped >= 2 || this.waiterSpillCount >= 3) {
      return {
        title: 'Raja Tumpah',
        subtitle: 'Kopi lebih banyak di lantai daripada di gelas',
        color: GAME_CONFIG.palette.warningAmber,
      };
    }
    const avgAcc =
      this.baristaBrewCount > 0 ? this.baristaAccuracySum / this.baristaBrewCount : 0;
    if (this.baristaPerfectCount >= 4 && avgAcc >= 0.85) {
      return {
        title: 'Barista Perfeksionis',
        subtitle: 'Takaran presisi nyaris tanpa cela',
        color: GAME_CONFIG.palette.matchaGreen,
      };
    }
    if (this.speedBonusCount >= 4 && this.ordersDropped === 0) {
      return {
        title: 'Pelayan Kilat',
        subtitle: 'Antar cepat, nampan selalu aman',
        color: GAME_CONFIG.palette.caramelAmber,
      };
    }
    if (this.maxCombo >= 5) {
      return {
        title: 'Penguasa Combo',
        subtitle: `Rekor ${this.maxCombo} pesanan beruntun tanpa gagal`,
        color: GAME_CONFIG.palette.caramelAmber,
      };
    }
    return {
      title: 'Karyawan Teladan',
      subtitle: 'Tetap tenang mengelola kafe seorang diri',
      color: GAME_CONFIG.palette.roastedOak,
    };
  }
}

export const gameState = new SessionState();
export type { IngredientId, MenuId, ModifierId, RecipeStep, ShiftId };
