import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { sound } from '../utils/sound';
import { createTactileButton, drawSpeakerVector } from '../utils/uiHelpers';

export class HomeScene extends Phaser.Scene {
  private guideModal: Phaser.GameObjects.Container | null = null;
  private guideSlideIndex = 0;

  constructor() {
    super({ key: 'HomeScene' });
  }

  public create(): void {
    const { width, height } = GAME_CONFIG.viewport;
    this.cameras.main.fadeIn(260, 44, 26, 17);

    // Background image
    this.add.image(width / 2, height / 2, 'bg_home').setDisplaySize(width, height);

    // Warm Wooden Signboard Plaque
    const plaque = this.add.graphics();
    plaque.fillStyle(GAME_CONFIG.palette.darkEspresso, 0.2);
    plaque.fillRoundedRect(46, 114, 456, 184, 26);
    plaque.fillStyle(GAME_CONFIG.palette.warmCream, 0.98);
    plaque.fillRoundedRect(42, 108, 456, 184, 26);
    plaque.lineStyle(5, GAME_CONFIG.palette.roastedOak, 1);
    plaque.strokeRoundedRect(42, 108, 456, 184, 26);

    // Header badge pill
    plaque.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
    plaque.fillRoundedRect(152, 92, 236, 36, 14);

    this.add
      .text(width / 2, 110, 'SOLO COFFE RUSH', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '15px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 172, 'BARISTA &\nWAITERS', {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '42px',
        fontStyle: 'bold',
        align: 'center',
        lineSpacing: -4,
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 260, 'Racik Di Bar & Antar Langsung Ke Meja', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '16px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.roastedOakHex,
      })
      .setOrigin(0.5);

    // Showcase Hero Props (real WebP barista assets sitting nicely in the window frame)
    const heroPanel = this.add.graphics();
    heroPanel.fillStyle(GAME_CONFIG.palette.oatMilk, 0.55);
    heroPanel.fillEllipse(width / 2, 468, 300, 56);

    const machine = this.add
      .image(width / 2 - 72, 455, 'espresso_machine_idle')
      .setOrigin(0.5, 1)
      .setDisplaySize(172, 172);
    const cup = this.add
      .image(width / 2 + 88, 468, 'cup_empty')
      .setOrigin(0.5, 1)
      .setDisplaySize(134, 134);
    const matcha = this.add
      .image(width / 2 + 16, 474, 'ing_matcha')
      .setOrigin(0.5, 1)
      .setDisplaySize(90, 90);

    this.tweens.add({
      targets: [cup, matcha],
      y: '-=6',
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: machine,
      scaleX: machine.scaleX * 1.02,
      scaleY: machine.scaleY * 0.99,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Primary CTA button (Mulai Main)
    createTactileButton(this, width / 2, 576, 336, 74, 'Mulai Main', {
      bgColor: GAME_CONFIG.palette.caramelAmber,
      shadowColor: GAME_CONFIG.palette.caramelAmberDark,
      fontSize: '28px',
      radius: 20,
      onClick: () => {
        this.scene.start('ShiftSelectScene');
      },
    });

    // Secondary buttons row: Cara Main + Suara
    createTactileButton(this, width / 2 - 88, 676, 162, 62, 'Cara Main', {
      bgColor: GAME_CONFIG.palette.warmCream,
      shadowColor: 0xd1bfa8,
      textColor: GAME_CONFIG.palette.darkEspressoHex,
      fontSize: '20px',
      radius: 16,
      onClick: () => {
        this.openGuideModal(0);
      },
    });

    // Mute/Unmute tactile button with vector speaker icon
    const muteBtn = createTactileButton(this, width / 2 + 88, 676, 162, 62, '', {
      bgColor: GAME_CONFIG.palette.warmCream,
      shadowColor: 0xd1bfa8,
      textColor: GAME_CONFIG.palette.darkEspressoHex,
      fontSize: '19px',
      radius: 16,
      onClick: () => {
        const muted = sound.toggleMute();
        refreshMuteVisual(muted);
      },
    });

    const speakerG = this.add.graphics();
    const muteLabel = this.add
      .text(18, 0, '', {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '19px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.darkEspressoHex,
      })
      .setOrigin(0.5);

    const refreshMuteVisual = (muted: boolean) => {
      speakerG.clear();
      drawSpeakerVector(speakerG, -55, 0, muted);
      muteLabel.setText(muted ? 'Suara Mati' : 'Suara Aktif');
    };
    refreshMuteVisual(sound.isMuted());
    muteBtn.container.add([speakerG, muteLabel]);

    // Footer prototype tag on wooden counter
    this.add
      .text(width / 2, 875, '', {
        fontFamily: GAME_CONFIG.typography.body,
        fontSize: '15px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.oatMilkHex,
      })
      .setOrigin(0.5);
  }

  private openGuideModal(slideIdx: number): void {
    this.guideSlideIndex = slideIdx;
    if (this.guideModal) {
      this.guideModal.destroy();
      this.guideModal = null;
    }

    const modal = this.add.container(0, 0).setDepth(900);
    const overlay = this.add
      .rectangle(270, 480, 540, 960, GAME_CONFIG.palette.darkEspresso, 0.76)
      .setInteractive();

    const card = this.add.graphics();
    card.fillStyle(GAME_CONFIG.palette.warmCream, 1);
    card.fillRoundedRect(38, 175, 464, 595, 24);
    card.lineStyle(4, GAME_CONFIG.palette.roastedOak, 1);
    card.strokeRoundedRect(38, 175, 464, 595, 24);

    // Header bar
    card.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
    card.fillRoundedRect(38, 175, 464, 68, { tl: 24, tr: 24, bl: 0, br: 0 });

    const slideTitle =
      slideIdx === 0 ? 'CARA MAIN (1/2): BARISTA' : 'CARA MAIN (2/2): WAITER';
    const headerTxt = this.add
      .text(270, 209, slideTitle, {
        fontFamily: GAME_CONFIG.typography.display,
        fontSize: '23px',
        fontStyle: 'bold',
        color: GAME_CONFIG.palette.warmCreamHex,
      })
      .setOrigin(0.5);

    modal.add([overlay, card, headerTxt]);

    if (slideIdx === 0) {
      // Visual demo icon strip using real barista assets
      const cupIcon = this.add
        .image(135, 345, 'cup_empty')
        .setDisplaySize(90, 90);
      const iceIcon = this.add
        .image(270, 345, 'ing_ice_bucket')
        .setDisplaySize(86, 86);
      const spoonIcon = this.add
        .image(405, 345, 'ing_spoon')
        .setDisplaySize(84, 84);
      modal.add([cupIcon, iceIcon, spoonIcon]);

      const steps = [
        {
          title: '1. Tuang Cairan (Tahan & Lepas)',
          desc: 'Tahan tombol bahan sampai level cairan masuk ke Zona Hijau, lalu lepas.',
        },
        {
          title: '2. Es Batu (Ketuk) & Aduk (Geser)',
          desc: 'Ketuk wadah es sesuai jumlah struk. Geser kiri-kanan di gelas untuk mengaduk.',
        },
        {
          title: '3. Kirim ke Counter (Geser Atas)',
          desc: 'Setelah selesai, geser gelas ke atas ke Counter untuk langsung jadi Waiter.',
        },
      ];

      steps.forEach((s, i) => {
        const sy = 425 + i * 82;
        card.fillStyle(GAME_CONFIG.palette.oatMilk, 0.72);
        card.fillRoundedRect(62, sy - 18, 416, 68, 14);

        const t1 = this.add.text(80, sy - 6, s.title, {
          fontFamily: GAME_CONFIG.typography.display,
          fontSize: '18px',
          fontStyle: 'bold',
          color: GAME_CONFIG.palette.darkEspressoHex,
        });
        const t2 = this.add.text(98, sy + 8, s.desc, {
          fontFamily: GAME_CONFIG.typography.body,
          fontSize: '16px',
          color: GAME_CONFIG.palette.roastedOakHex,
          wordWrap: { width: 382 },
        });
        modal.add([t1, t2]);
      });

      const btnNext = createTactileButton(this, 360, 718, 180, 56, 'Lanjut', {
        bgColor: GAME_CONFIG.palette.caramelAmber,
        shadowColor: GAME_CONFIG.palette.caramelAmberDark,
        fontSize: '20px',
        onClick: () => this.openGuideModal(1),
      });
      const btnClose = createTactileButton(this, 165, 718, 150, 56, 'Tutup', {
        bgColor: GAME_CONFIG.palette.oatMilk,
        shadowColor: 0xcab8a2,
        textColor: GAME_CONFIG.palette.darkEspressoHex,
        fontSize: '19px',
        onClick: () => {
          this.guideModal?.destroy();
          this.guideModal = null;
        },
      });
      modal.add([btnNext.container, btnClose.container]);
    } else {
      // Visual 3-lane vector illustration (zero emoji)
      const laneG = this.add.graphics();
      laneG.fillStyle(GAME_CONFIG.palette.oatMilk, 0.9);
      laneG.fillRoundedRect(88, 266, 364, 118, 16);
      laneG.lineStyle(3, GAME_CONFIG.palette.roastedOak, 0.7);
      laneG.lineBetween(210, 272, 185, 378);
      laneG.lineBetween(330, 272, 355, 378);
      // Left-Right directional vector arrows
      laneG.fillStyle(GAME_CONFIG.palette.caramelAmber, 1);
      laneG.fillTriangle(122, 325, 148, 308, 148, 342);
      laneG.fillTriangle(418, 325, 392, 308, 392, 342);
      // Center tray bar
      laneG.fillStyle(GAME_CONFIG.palette.roastedOak, 1);
      laneG.fillRoundedRect(220, 340, 100, 18, 8);
      laneG.fillStyle(GAME_CONFIG.palette.matchaGreen, 1);
      laneG.fillRoundedRect(230, 305, 80, 14, 6);
      modal.add(laneG);

      const steps = [
        {
          title: '1. Pindah 3 Jalur (Tap / Swipe)',
          desc: 'Ketuk sisi kiri/kanan layar atau geser kiri/kanan untuk menghindari rintangan.',
        },
        {
          title: '2. Jaga Keseimbangan Nampan',
          desc: 'Jangan zig-zag terlalu mendadak! Jalan lurus agar jarum kembali ke zona hijau.',
        },
        {
          title: '3. Waspada Rintangan Kafe',
          desc: 'Kursi membuat sedikit tumpah, Lantai Basah bikin licin, Pelanggan lewat menjatuhkan gelas!',
        },
      ];

      steps.forEach((s, i) => {
        const sy = 425 + i * 82;
        card.fillStyle(GAME_CONFIG.palette.oatMilk, 0.72);
        card.fillRoundedRect(62, sy - 18, 416, 68, 14);

        const t1 = this.add.text(80, sy - 6, s.title, {
          fontFamily: GAME_CONFIG.typography.display,
          fontSize: '16px',
          fontStyle: 'bold',
          color: GAME_CONFIG.palette.darkEspressoHex,
        });
        const t2 = this.add.text(98, sy + 8, s.desc, {
          fontFamily: GAME_CONFIG.typography.body,
          fontSize: '16px',
          color: GAME_CONFIG.palette.roastedOakHex,
          wordWrap: { width: 382 },
        });
        modal.add([t1, t2]);
      });

      const btnBack = createTactileButton(this, 165, 718, 150, 56, 'Kembali', {
        bgColor: GAME_CONFIG.palette.oatMilk,
        shadowColor: 0xcab8a2,
        textColor: GAME_CONFIG.palette.darkEspressoHex,
        fontSize: '19px',
        onClick: () => this.openGuideModal(0),
      });
      const btnDone = createTactileButton(this, 360, 718, 180, 56, 'Siap Main!', {
        bgColor: GAME_CONFIG.palette.matchaGreen,
        shadowColor: 0x2a662d,
        fontSize: '20px',
        onClick: () => {
          this.guideModal?.destroy();
          this.guideModal = null;
        },
      });
      modal.add([btnBack.container, btnDone.container]);
    }

    // Slide indicator dots
    const dots = this.add.graphics();
    for (let i = 0; i < 2; i++) {
      dots.fillStyle(
        i === this.guideSlideIndex
          ? GAME_CONFIG.palette.caramelAmber
          : GAME_CONFIG.palette.oatMilk,
        1
      );
      dots.fillCircle(258 + i * 24, 672, 6);
    }
    modal.add(dots);

    this.guideModal = modal;
  }
}
