import Phaser from 'phaser';
import './style.css';
import { GAME_CONFIG } from './config/gameConfig';
import { BootScene } from './scenes/BootScene';
import { HomeScene } from './scenes/HomeScene';
import { ShiftSelectScene } from './scenes/ShiftSelectScene';
import { BaristaScene } from './scenes/BaristaScene';
import { WaiterScene } from './scenes/WaiterScene';
import { ResultScene } from './scenes/ResultScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: GAME_CONFIG.viewport.width,
  height: GAME_CONFIG.viewport.height,
  backgroundColor: GAME_CONFIG.palette.darkEspressoHex,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_CONFIG.viewport.width,
    height: GAME_CONFIG.viewport.height,
  },
  scene: [
    BootScene,
    HomeScene,
    ShiftSelectScene,
    BaristaScene,
    WaiterScene,
    ResultScene,
  ],
};

new Phaser.Game(config);
