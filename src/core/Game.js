import { gameConfig } from "../config/gameConfig.js";
import { Renderer } from "./Renderer.js";
import { GameLoop } from "./GameLoop.js";
import { InputManager } from "./InputManager.js";
import { SceneManager } from "./SceneManager.js";
import { AssetManager } from "./AssetManager.js";
import { BootScene } from "../scenes/BootScene.js";
import { PauseScene } from "../scenes/PauseScene.js";
import { PlayScene } from "../scenes/PlayScene.js";
import { GameOverScene } from "../scenes/GameOverScene.js";
import { AudioManager } from "./AudioManager.js";
import { SoundControls } from "../ui/SoundControls.js";
import { StorageManager } from "./StorageManager.js";
import { MenuScene, titleAsset } from "../scenes/MenuScene.js";
import { environmentConfig } from "../config/environmentConfig.js";
import { playerConfig } from "../config/playerConfig.js";
import { enemyConfig } from "../config/enemyConfig.js";
import { rampageAssets } from "../config/rampageConfig.js";
import { HUD } from "../ui/HUD.js";
import { renderDebug } from "../utils/debug.js";

/** Owns core services and their lifecycle; scenes supply update/render behavior. */
export class Game {
  constructor(canvas, config = gameConfig, environment = environmentConfig) {
    this.config = config;
    this.environmentConfig = environment;
    this.initialized = false;
    this.destroyed = false;
    this.initialization = null;
    this.renderer = new Renderer(canvas);
    this.input = new InputManager({ surface: canvas });
    this.storage = new StorageManager();
    this.audio = new AudioManager(this.storage);
    this.assets = new AssetManager();
    this.scenes = new SceneManager((scene) => {
      this.input.clear();
      this.input.setEnabled(Boolean(this.loop?.running && scene?.capturesInput));
    });
    this.loop = new GameLoop({
      ...config.loop,
      update: (deltaTime) => this.update(deltaTime),
      render: () => {
        // A frozen frame stays in the canvas while the DOM handles the overlay.
        const scene = this.scenes.current;
        const freeze = scene?.result || (scene?.paused && scene.player);
        if (!freeze || this.frozenFrame !== freeze || this.config.debug) this.render();
        this.frozenFrame = freeze;
      },
      onError: (error) => {
        this.stop();
        console.error("Falha durante a execução do jogo:", error);
      },
    });
    this.onBlur = () => {
      if (this.scenes.currentName === "play") this.scenes.current.setPaused(true);
    };
    this.onVisibilityChange = () => {
      this.audio.silence(document.hidden);
      if (document.hidden) this.onBlur();
      this.input.clear();
      this.loop.resetTiming();
    };
  }

  initialize() {
    if (this.destroyed) return Promise.reject(new Error("Cannot initialize a destroyed game."));
    if (!this.initialization) this.initialization = this.initializeCore();
    return this.initialization;
  }

  async initializeCore() {
    try {
      this.renderer.initialize(this.config.canvas);
      this.input.attach();
      window.addEventListener("blur", this.onBlur);
      document.addEventListener("visibilitychange", this.onVisibilityChange);
      const boot = new BootScene(this.assets, [
        ...this.environmentConfig.assets, ...playerConfig.assets, ...enemyConfig.assets,
        rampageAssets.frame, ...rampageAssets.portraits, titleAsset,
      ]);
      this.boot = boot;
      this.scenes.register("boot", boot);
      this.scenes.change("boot");
      this.render();
      await boot.load();
      if (this.destroyed) throw new Error("Game destroyed during initialization.");
      const canvas = this.renderer.canvas;
      canvas.tabIndex = -1;
      this.hud = new HUD(canvas, this.assets);
      const actions = {
        storage: this.storage,
        onRestart: () => {
          play.restart();
          this.input.setEnabled(this.loop.running);
          canvas.focus({ preventScroll: true });
        },
        onMenu: () => this.scenes.change("menu"),
      };
      const gameOver = new GameOverScene(this.hud.stage, actions);
      const play = new PlayScene(this.assets, this.environmentConfig, this.input, this.config.canvas, this.hud, {
        survival: { ...gameConfig.player, ...this.config.player },
        gameOver, audio: this.audio,
        waveDebug: this.config.waveDebug,
        onWavesComplete: (detail) => canvas.dispatchEvent(new CustomEvent("wavescomplete", { detail })),
        onVictory: (detail) => {
          this.input.setEnabled(false);
          canvas.dispatchEvent(new CustomEvent("victory", { detail }));
        },
        onPlayerDeath: (detail) => {
          this.input.setEnabled(false);
          canvas.dispatchEvent(new CustomEvent("playerdeath", { detail }));
        },
      });
      const boost = () => {
        if (!this.input.enabled || play.paused) return;
        canvas.focus({ preventScroll: true });
        this.input.pressed.add("turbo");
      };
      this.hud.turbo.onpointerdown = (event) => { event.preventDefault(); boost(); };
      this.hud.turbo.onclick = (event) => { if (!event.detail) boost(); };
      new PauseScene(this.hud, play, actions);
      this.scenes.register("play", play);
      this.scenes.register("menu", new MenuScene(this.hud.stage, this.assets.getImage("title"), this.storage, () => {
        this.scenes.change("play");
        canvas.focus({ preventScroll: true });
      }));
      this.soundControls = new SoundControls(this.hud.stage, this.audio);
      this.scenes.change("menu");
      this.initialized = true;
      this.render();
    } catch (error) {
      this.destroy();
      throw error;
    }
  }

  start() {
    if (!this.initialized || this.destroyed) throw new Error("Initialize the game before starting it.");
    this.audio.silence(document.hidden);
    this.loop.start();
    this.input.setEnabled(Boolean(this.scenes.current?.capturesInput));
  }

  stop() {
    this.audio.silence(true);
    this.loop.stop();
    this.input.setEnabled(false);
  }

  resume() { this.start(); }

  update(deltaTime) {
    try {
      this.scenes.update(deltaTime);
      if (!this.scenes.current?.paused && !document.hidden) this.audio.update();
    }
    finally { this.input.endFrame(); }
  }

  render() {
    // The title lives entirely in the DOM.
    if (this.scenes.currentName === "menu" && !this.config.debug) return;
    this.renderer.beginFrame();
    this.scenes.render(this.renderer);
    renderDebug(this);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stop();
    this.input.destroy();
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.scenes.clear();
    this.soundControls?.destroy();
    this.audio.destroy();
    this.hud?.destroy();
    this.initialized = false;
  }
}
