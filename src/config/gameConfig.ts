export type ShiftId = 'pagi' | 'siang' | 'malam';
export type MenuId =
  | 'americano'
  | 'kopi_susu'
  | 'matcha'
  | 'caramel'
  | 'choco'
  | 'lemon_tea';
export type IngredientId =
  | 'espresso'
  | 'water'
  | 'milk'
  | 'gula_aren'
  | 'matcha'
  | 'caramel_syrup'
  | 'choco'
  | 'tea'
  | 'lemon'
  | 'ice'
  | 'spoon';
export type ModifierId = 'less_ice' | 'extra_shot';

export interface RecipeStep {
  type: 'pour' | 'tap' | 'swipe';
  ingredient: IngredientId;
  /** Target fill ratio (0..1) for 'pour' steps */
  targetLevel?: number;
  /** Required tap/swipe count for 'tap' or 'swipe' steps */
  count?: number;
  label: string;
}

export interface MenuDefinition {
  id: MenuId;
  name: string;
  shortName: string;
  accentColor: number;
  steps: RecipeStep[];
}

export interface ShiftDefinition {
  id: ShiftId;
  name: string;
  difficultyLabel: string;
  description: string;
  durationSec: number;
  hearts: number | null;
  spawnIntervalSec: number;
  waiterSpeed: number;
  obstacleSpawnCount: number;
  walkingCustomerChance: number;
  allowedMenus: MenuId[];
  enableModifiers: boolean;
  modifierChance: number;
  starThresholds: [number, number, number];
  playable: boolean;
}

export interface IngredientMeta {
  id: IngredientId;
  label: string;
  textureKey: string;
  activeTextureKey?: string;
  type: 'pour' | 'tap' | 'swipe';
  liquidColor?: number;
  badgeColor: number;
}

export const GAME_CONFIG = {
  viewport: {
    width: 540,
    height: 960,
    topBarHeight: 115,
    playAreaHeight: 605,
    thumbZoneHeight: 240,
  },

  palette: {
    warmCream: 0xfaf3e8,
    warmCreamHex: '#FAF3E8',
    roastedOak: 0x6f4e37,
    roastedOakHex: '#6F4E37',
    roastedOakDark: 0x4b3322,
    roastedOakDarkHex: '#4B3322',
    darkEspresso: 0x2c1a11,
    darkEspressoHex: '#2C1A11',
    caramelAmber: 0xd97724,
    caramelAmberHex: '#D97724',
    caramelAmberDark: 0xa65314,
    caramelAmberDarkHex: '#A65314',
    matchaGreen: 0x3e8e41,
    matchaGreenHex: '#3E8E41',
    matchaGreenLight: 0x6abf6e,
    matchaGreenLightHex: '#6ABF6E',
    berryRed: 0xd64545,
    berryRedHex: '#D64545',
    berryRedDark: 0x9e2b2b,
    berryRedDarkHex: '#9E2B2B',
    oatMilk: 0xe6d7c3,
    oatMilkHex: '#E6D7C3',
    warningAmber: 0xe39b23,
    warningAmberHex: '#E39B23',
    starGold: 0xf2b705,
    starGoldHex: '#F2B705',
    white: 0xffffff,
    whiteHex: '#FFFFFF',
  },

  typography: {
    display: "'Fredoka', 'Nunito', 'Segoe UI', 'Trebuchet MS', sans-serif",
    body: "'Nunito', 'Segoe UI', 'Trebuchet MS', sans-serif",
  },

  core: {
    autoTransition: true,
    transitionDurationMs: 600,
    maxActiveTickets: 3,
    pauseSpawnWhenQueueFull: true,
    baseCustomerPatienceSec: 30,
    patienceSpeedMultiplier: 0.85,
    baseWaiterWalkSec: 4.5,
    pourRatePerSec: 0.56,
    perfectTolerance: 0.06,
    goodTolerance: 0.13,
    wrongAccuracyHeartThreshold: 0.3,
    stirSwipesRequired: 4,
    minSwipeDistancePx: 38,
    counterSwipeUpMinPx: 48,
    tableCount: 6,
  },

  waiter: {
    horizonY: 318,
    bottomY: 960,
    playerZ: 0.76,
    horizonLaneX: [232, 270, 308] as [number, number, number],
    bottomLaneX: [64, 270, 476] as [number, number, number],
    laneSwitchTiltImpulse: 0.36,
    chairTiltImpulse: 0.68,
    wetFloorWobbleDurationSec: 1.5,
    wetFloorWobbleStrength: 0.78,
    balanceRecoveryRate: 0.82,
    spillThreshold: 0.76,
    dropThreshold: 0.98,
    customerWarningLeadSec: 1.0,
  },

  scoring: {
    barista: {
      perfect: 100,
      good: 70,
      poor: 20,
    },
    waiter: {
      intact: 100,
      spilled: 60,
      dropped: 0,
    },
    speedBonus: 30,
    speedBonusMinPatienceRatio: 0.5,
    comboSteps: [
      { minStreak: 5, mult: 2.0 },
      { minStreak: 3, mult: 1.5 },
      { minStreak: 1, mult: 1.0 },
    ],
  },

  ingredients: {
    espresso: {
      id: 'espresso',
      label: 'Espresso',
      textureKey: 'espresso_machine_idle',
      activeTextureKey: 'espresso_machine_brewing',
      type: 'pour',
      liquidColor: 0x3a1f12,
      badgeColor: 0x4e2b18,
    },
    water: {
      id: 'water',
      label: 'Air',
      textureKey: 'ing_water_pitcher',
      type: 'pour',
      liquidColor: 0xbfe3f4,
      badgeColor: 0x4b93b8,
    },
    milk: {
      id: 'milk',
      label: 'Susu',
      textureKey: 'ing_milk_pitcher',
      type: 'pour',
      liquidColor: 0xf6eedf,
      badgeColor: 0xc2ab8e,
    },
    gula_aren: {
      id: 'gula_aren',
      label: 'Gula Aren',
      textureKey: 'ing_gula_aren',
      type: 'pour',
      liquidColor: 0x9b4d1b,
      badgeColor: 0xa45420,
    },
    matcha: {
      id: 'matcha',
      label: 'Matcha',
      textureKey: 'ing_matcha',
      type: 'pour',
      liquidColor: 0x6ea64b,
      badgeColor: 0x4f8c35,
    },
    caramel_syrup: {
      id: 'caramel_syrup',
      label: 'Karamel',
      textureKey: 'ing_caramel',
      type: 'tap',
      badgeColor: 0xc9741f,
    },
    choco: {
      id: 'choco',
      label: 'Cokelat',
      textureKey: 'ing_choco',
      type: 'pour',
      liquidColor: 0x5c331e,
      badgeColor: 0x5c331e,
    },
    tea: {
      id: 'tea',
      label: 'Teh',
      textureKey: 'ing_tea',
      type: 'pour',
      liquidColor: 0xc96e20,
      badgeColor: 0xb85f1b,
    },
    lemon: {
      id: 'lemon',
      label: 'Lemon',
      textureKey: 'ing_lemon',
      type: 'tap',
      badgeColor: 0xe3b419,
    },
    ice: {
      id: 'ice',
      label: 'Es Batu',
      textureKey: 'ing_ice_bucket',
      type: 'tap',
      badgeColor: 0x5c9ab8,
    },
    spoon: {
      id: 'spoon',
      label: 'Aduk',
      textureKey: 'ing_spoon',
      type: 'swipe',
      badgeColor: 0x7b6a5d,
    },
  } as Record<IngredientId, IngredientMeta>,

  menus: {
    americano: {
      id: 'americano',
      name: 'Iced Americano',
      shortName: 'Americano',
      accentColor: 0x4a2c1d,
      steps: [
        { type: 'pour', ingredient: 'espresso', targetLevel: 0.3, label: 'Espresso 30%' },
        { type: 'pour', ingredient: 'water', targetLevel: 0.8, label: 'Air 80%' },
        { type: 'tap', ingredient: 'ice', count: 2, label: 'Es Batu 2x' },
      ],
    },
    kopi_susu: {
      id: 'kopi_susu',
      name: 'Es Kopi Susu',
      shortName: 'Kopi Susu',
      accentColor: 0x9b5a2e,
      steps: [
        { type: 'pour', ingredient: 'gula_aren', targetLevel: 0.2, label: 'Gula Aren 20%' },
        { type: 'pour', ingredient: 'milk', targetLevel: 0.7, label: 'Susu 70%' },
        { type: 'pour', ingredient: 'espresso', targetLevel: 0.9, label: 'Espresso 90%' },
        { type: 'tap', ingredient: 'ice', count: 2, label: 'Es Batu 2x' },
      ],
    },
    matcha: {
      id: 'matcha',
      name: 'Matcha Latte',
      shortName: 'Matcha',
      accentColor: 0x538c3e,
      steps: [
        { type: 'pour', ingredient: 'milk', targetLevel: 0.7, label: 'Susu 70%' },
        { type: 'pour', ingredient: 'matcha', targetLevel: 0.9, label: 'Matcha 90%' },
        { type: 'swipe', ingredient: 'spoon', count: 4, label: 'Aduk Gelas' },
      ],
    },
    caramel: {
      id: 'caramel',
      name: 'Caramel Macchiato',
      shortName: 'Caramel',
      accentColor: 0xc9741f,
      steps: [
        { type: 'pour', ingredient: 'milk', targetLevel: 0.7, label: 'Susu 70%' },
        { type: 'pour', ingredient: 'espresso', targetLevel: 0.9, label: 'Espresso 90%' },
        { type: 'tap', ingredient: 'caramel_syrup', count: 1, label: 'Sirup Karamel 1x' },
        { type: 'tap', ingredient: 'ice', count: 2, label: 'Es Batu 2x' },
      ],
    },
    choco: {
      id: 'choco',
      name: 'Signature Chocolate',
      shortName: 'Choco',
      accentColor: 0x5c331e,
      steps: [
        { type: 'pour', ingredient: 'choco', targetLevel: 0.4, label: 'Cokelat 40%' },
        { type: 'pour', ingredient: 'milk', targetLevel: 0.85, label: 'Susu 85%' },
        { type: 'swipe', ingredient: 'spoon', count: 4, label: 'Kocok Gelas' },
      ],
    },
    lemon_tea: {
      id: 'lemon_tea',
      name: 'Iced Lemon Tea',
      shortName: 'Lemon Tea',
      accentColor: 0xd17c22,
      steps: [
        { type: 'pour', ingredient: 'tea', targetLevel: 0.75, label: 'Teh 75%' },
        { type: 'tap', ingredient: 'lemon', count: 1, label: 'Irisan Lemon 1x' },
        { type: 'tap', ingredient: 'ice', count: 2, label: 'Es Batu 2x' },
        { type: 'swipe', ingredient: 'spoon', count: 4, label: 'Aduk Gelas' },
      ],
    },
  } as Record<MenuId, MenuDefinition>,

  shifts: {
    pagi: {
      id: 'pagi',
      name: 'Shift Pagi',
      difficultyLabel: 'SANTAI',
      description: '3 Menu Dasar • Tanpa Hati • Rintangan Ringan',
      durationSec: 120,
      hearts: null,
      spawnIntervalSec: 9.0,
      waiterSpeed: 1.0,
      obstacleSpawnCount: 3,
      walkingCustomerChance: 0.0,
      allowedMenus: ['americano', 'kopi_susu', 'matcha'],
      enableModifiers: false,
      modifierChance: 0,
      starThresholds: [800, 1400, 2000],
      playable: true,
    },
    siang: {
      id: 'siang',
      name: 'Shift Siang',
      difficultyLabel: 'NORMAL',
      description: '5 Menu • 4 Hati • Catatan Khusus & Pelanggan Lewat',
      durationSec: 135,
      hearts: 4,
      spawnIntervalSec: 6.5,
      waiterSpeed: 1.25,
      obstacleSpawnCount: 3,
      walkingCustomerChance: 0.45,
      allowedMenus: ['americano', 'kopi_susu', 'matcha', 'caramel', 'choco'],
      enableModifiers: true,
      modifierChance: 0.45,
      starThresholds: [1200, 2100, 3000],
      playable: true,
    },
    malam: {
      id: 'malam',
      name: 'Shift Malam',
      difficultyLabel: 'RUSH HOUR',
      description: '6 Menu Lengkap • 3 Hati • Cepat & Rintangan Padat',
      durationSec: 150,
      hearts: 3,
      spawnIntervalSec: 5.0,
      waiterSpeed: 1.5,
      obstacleSpawnCount: 4,
      walkingCustomerChance: 0.55,
      allowedMenus: ['americano', 'kopi_susu', 'matcha', 'caramel', 'choco', 'lemon_tea'],
      enableModifiers: true,
      modifierChance: 0.6,
      starThresholds: [1600, 2800, 4000],
      playable: true,
    },
  } as Record<ShiftId, ShiftDefinition>,
} as const;

export function getComboMultiplier(streak: number): number {
  for (const step of GAME_CONFIG.scoring.comboSteps) {
    if (streak >= step.minStreak) {
      return step.mult;
    }
  }
  return 1.0;
}

export function getModifierLabel(modifier: ModifierId | null): string | null {
  if (modifier === 'less_ice') return 'Less Ice';
  if (modifier === 'extra_shot') return 'Extra Shot';
  return null;
}

export function buildEffectiveSteps(menuId: MenuId, modifier: ModifierId | null): RecipeStep[] {
  const baseSteps = GAME_CONFIG.menus[menuId].steps;
  return baseSteps.map((step) => {
    const copy: RecipeStep = { ...step };
    if (modifier === 'less_ice' && copy.type === 'tap' && copy.ingredient === 'ice') {
      copy.count = 1;
      copy.label = 'Es Batu 1x';
    }
    if (modifier === 'extra_shot' && copy.type === 'pour' && copy.ingredient === 'espresso' && copy.targetLevel !== undefined) {
      copy.targetLevel = Math.min(0.95, Number((copy.targetLevel + 0.1).toFixed(2)));
      copy.label = `Espresso ${Math.round(copy.targetLevel * 100)}%`;
    }
    return copy;
  });
}
