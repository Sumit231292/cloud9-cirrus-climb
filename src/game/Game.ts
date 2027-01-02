import { SkyAudio } from "./audio";
import {
  COMBO_WINDOW,
  DIFFICULTIES,
  GAME_TITLE,
  GAME_VERSION,
  IDLE_TO_ATTRACT_MS,
  LOGICAL_H,
  LOGICAL_W,
  MISS_COOLDOWN,
  STORAGE_DIFFICULTY,
  STORAGE_MUTE,
} from "./constants";
import { dailyKey, dailyModifierFor, dailySeed } from "./daily";
import {
  button,
  drawFloaters,
  drawLogoMark,
  drawParticles,
  drawSky,
  drawTarget,
  hitRect,
  panel,
} from "./draw";
import {
  filterBoard,
  insertEntry,
  isValidInitials,
  loadBoard,
  qualifies,
  resetBoard,
  saveBoard,
} from "./leaderboard";
import { rankTitle } from "./ranks";
import { createRng, randRange } from "./rng";
import {
  applyTime,
  decoyChance,
  formatAltitude,
  formatScore,
  gleamChance,
  haloChance,
  isComboMilestone,
  layerForAltitude,
  maxTargets,
  nextCombo,
  scoreHit,
  scoreMiss,
  scoreStorm,
  spawnInterval,
  targetLifetime,
  targetRadius,
} from "./scoring";
import type {
  DifficultyId,
  Floater,
  LeaderboardEntry,
  Particle,
  PlayMode,
  ScreenId,
  Target,
  TargetKind,
} from "./types";

interface ButtonHit {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: SkyAudio;
  private screen: ScreenId = "attract";
  private difficulty: DifficultyId = "gale";
  private mode: PlayMode = "standard";
  private boardTab: PlayMode = "standard";
  private muted = false;
  private time = 0;
  private lastTs = 0;
  private scroll = 0;
  private rng = createRng(Date.now());
  private targets: Target[] = [];
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private nextId = 1;
  private spawnTimer = 0;
  private score = 0;
  private altitude = 0;
  private combo = 0;
  private bestCombo = 0;
  private hits = 0;
  private misses = 0;
  private decoys = 0;
  private timeLeft = 50;
  private duration = 50;
  private comboTimer = 0;
  private missCooldown = 0;
  private countdown = 3;
  private countdownAcc = 0;
  private lastLayer = "Cloud Deck";
  private shake = 0;
  private buttons: ButtonHit[] = [];
  private pointer = { x: 0, y: 0, down: false };
  private hoverId: string | null = null;
  private idleAt = performance.now();
  private staffTaps = 0;
  private staffTapAt = 0;
  private initials = ["A", "A", "A"];
  private initialSlot = 0;
  private pendingRank: number | null = null;
  private lastRunQualified = false;
  private attractScore = 0;
  private attractCombo = 0;
  private ghost = { x: 800, y: 450, tx: 800, ty: 450 };
  private demoTimer = 0;
  private running = false;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;
  private dpr = 1;
  private qa = false;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is required");
    this.canvas = canvas;
    this.ctx = ctx;
    this.muted = localStorage.getItem(STORAGE_MUTE) === "1";
    const savedDiff = localStorage.getItem(STORAGE_DIFFICULTY);
    if (savedDiff === "breeze" || savedDiff === "gale" || savedDiff === "tempest") {
      this.difficulty = savedDiff;
    }
    this.audio = new SkyAudio(this.muted);
    this.qa = new URLSearchParams(window.location.search).get("qa") === "1";
    this.bind();
    this.resize();
  }

  debugSnapshot(): {
    screen: ScreenId;
    score: number;
    timeLeft: number;
    altitude: number;
    targets: Array<{ x: number; y: number; kind: string; radius: number }>;
    scale: number;
    offsetX: number;
    offsetY: number;
  } {
    return {
      screen: this.screen,
      score: this.score,
      timeLeft: this.timeLeft,
      altitude: this.altitude,
      targets: this.targets.map((t) => ({ x: t.x, y: t.y, kind: t.kind, radius: t.radius })),
      scale: this.scale,
      offsetX: this.offsetX,
      offsetY: this.offsetY,
    };
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    requestAnimationFrame((ts) => this.frame(ts));
  }

  private bind(): void {
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (e) => this.onKey(e));
    const down = (e: PointerEvent) => {
      e.preventDefault();
      this.canvas.setPointerCapture(e.pointerId);
      const p = this.toLogical(e.clientX, e.clientY);
      this.pointer = { ...p, down: true };
      this.idleAt = performance.now();
      void this.audio.unlock();
      this.audio.startMusic();
      this.onPointer(p.x, p.y);
    };
    this.canvas.addEventListener("pointerdown", down);
    this.canvas.addEventListener("pointermove", (e) => {
      const p = this.toLogical(e.clientX, e.clientY);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.hoverId = this.hitButton(p.x, p.y);
    });
    this.canvas.addEventListener("pointerup", () => {
      this.pointer.down = false;
    });
    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  private resize(): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    this.canvas.width = Math.floor(cssW * this.dpr);
    this.canvas.height = Math.floor(cssH * this.dpr);
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.scale = Math.min(cssW / LOGICAL_W, cssH / LOGICAL_H);
    this.offsetX = (cssW - LOGICAL_W * this.scale) / 2;
    this.offsetY = (cssH - LOGICAL_H * this.scale) / 2;
  }

  private toLogical(clientX: number, clientY: number): { x: number; y: number } {
    return {
      x: (clientX - this.offsetX) / this.scale,
      y: (clientY - this.offsetY) / this.scale,
    };
  }

  private frame(ts: number): void {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.time += dt;
    this.update(dt);
    this.draw();
    requestAnimationFrame((next) => this.frame(next));
  }

  private update(dt: number): void {
    this.scroll += dt * (40 + this.altitude * 0.02);
    this.audio.setAltitude(this.altitude);
    this.updateParticles(dt);
    this.shake = Math.max(0, this.shake - dt * 8);
    this.missCooldown = Math.max(0, this.missCooldown - dt);

    if (this.screen === "attract") {
      this.updateAttract(dt);
    } else if (this.screen === "countdown") {
      this.countdownAcc += dt;
      if (this.countdownAcc >= 0.7) {
        this.countdownAcc = 0;
        this.countdown -= 1;
        this.audio.playCountdown(this.countdown);
        if (this.countdown < 0) this.beginPlay();
      }
    } else if (this.screen === "playing") {
      this.updatePlay(dt);
    }

    if (
      this.screen !== "attract" &&
      this.screen !== "playing" &&
      this.screen !== "countdown" &&
      performance.now() - this.idleAt > IDLE_TO_ATTRACT_MS
    ) {
      this.goAttract();
    }
  }

  private updateAttract(dt: number): void {
    this.demoTimer -= dt;
    this.altitude = 400 + Math.sin(this.time * 0.25) * 300;
    if (this.targets.length < 3 && this.demoTimer <= 0) {
      this.spawnTarget(true);
      this.demoTimer = 0.55;
    }
    this.advanceTargets(dt, true);
    const live = this.targets.find((t) => t.kind !== "storm") ?? this.targets[0];
    if (live) {
      this.ghost.tx = live.x;
      this.ghost.ty = live.y;
    }
    this.ghost.x += (this.ghost.tx - this.ghost.x) * Math.min(1, dt * 6);
    this.ghost.y += (this.ghost.ty - this.ghost.y) * Math.min(1, dt * 6);
    if (live && Math.hypot(this.ghost.x - live.x, this.ghost.y - live.y) < 18) {
      this.popTarget(live, true);
      this.attractCombo += 1;
      this.attractScore += 80 + this.attractCombo * 10;
    }
    if (this.attractScore > 12000) {
      this.attractScore = 0;
      this.attractCombo = 0;
    }
  }

  private updatePlay(dt: number): void {
    this.timeLeft = applyTime(this.timeLeft, -dt);
    this.comboTimer -= dt;
    if (this.comboTimer <= 0 && this.combo > 0) this.combo = 0;
    this.spawnTimer -= dt;
    const cfg = this.activeConfig();
    const needsTarget = this.targets.length === 0;
    if ((this.spawnTimer <= 0 || needsTarget) && this.targets.length < maxTargets(this.altitude)) {
      this.spawnTarget(false);
      this.spawnTimer = spawnInterval(this.altitude, cfg.spawnScale);
    }
    this.advanceTargets(dt, false);
    const layer = layerForAltitude(this.altitude).name;
    if (layer !== this.lastLayer) {
      this.lastLayer = layer;
      this.audio.playLayer();
      this.float(LOGICAL_W / 2, 210, layer.toUpperCase(), "#ffe58a");
    }
    if (this.timeLeft <= 0) this.finishRun();
  }

  private advanceTargets(dt: number, demo: boolean): void {
    const now = this.time;
    const kept: Target[] = [];
    for (const t of this.targets) {
      if (now - t.born >= t.lifetime) {
        if (!demo && t.kind !== "storm" && this.screen === "playing") {
          this.combo = 0;
          this.audio.playExpire();
        }
        this.burst(t.x, t.y, t.kind === "storm" ? 280 : 200, 8);
      } else {
        kept.push(t);
      }
    }
    this.targets = kept;
    void dt;
  }

  private spawnTarget(demo: boolean): void {
    const cfg = this.activeConfig();
    const alt = demo ? 600 : this.altitude;
    const roll = this.rng();
    let kind: TargetKind = "puff";
    if (!demo && roll < decoyChance(alt, cfg.decoyBonus)) kind = "storm";
    else if (roll < decoyChance(alt, cfg.decoyBonus) + haloChance(alt)) kind = "halo";
    else if (this.rng() < gleamChance(alt, cfg.gleamBonus)) kind = "gleam";

    const radius = targetRadius(alt, cfg.radiusScale, kind) * (demo ? 1.05 : 1);
    const margin = 90 + radius;
    let x = 0;
    let y = 0;
    for (let i = 0; i < 12; i += 1) {
      x = randRange(this.rng, margin, LOGICAL_W - margin);
      y = randRange(this.rng, 150 + radius, LOGICAL_H - 80 - radius);
      if (this.targets.every((t) => Math.hypot(t.x - x, t.y - y) > t.radius + radius + 24)) break;
    }
    this.targets.push({
      id: this.nextId++,
      kind,
      x,
      y,
      radius,
      born: this.time,
      lifetime: targetLifetime(alt, cfg.lifetimeScale, kind) * (demo ? 1.4 : 1),
      wobble: this.rng() * Math.PI * 2,
      spin: this.rng() * Math.PI * 2,
    });
  }

  private activeConfig() {
    const diff = DIFFICULTIES[this.difficulty];
    if (this.mode !== "daily") {
      return {
        duration: diff.duration,
        radiusScale: diff.radiusScale,
        spawnScale: diff.spawnScale,
        decoyBonus: diff.decoyBonus,
        lifetimeScale: diff.lifetimeScale,
        gleamBonus: 0,
        comboWindow: COMBO_WINDOW,
      };
    }
    const daily = dailyModifierFor();
    return {
      duration: DIFFICULTIES.gale.duration + daily.durationBonus,
      radiusScale: daily.radiusScale,
      spawnScale: 1,
      decoyBonus: daily.decoyBonus,
      lifetimeScale: daily.lifetimeScale,
      gleamBonus: daily.gleamBonus,
      comboWindow: COMBO_WINDOW + daily.comboWindowBonus,
    };
  }

  private onPointer(x: number, y: number): void {
    const btn = this.hitButton(x, y);
    if (btn) {
      this.audio.playUi();
      this.handleButton(btn);
      return;
    }
    if (this.screen === "attract") {
      this.screen = "menu";
      return;
    }
    if (this.screen === "playing") {
      this.tryHit(x, y);
    }
  }

  private tryHit(x: number, y: number): void {
    let best: Target | null = null;
    let bestDist = Infinity;
    for (const t of this.targets) {
      const pad = t.radius + 14;
      const d = Math.hypot(t.x - x, t.y - y);
      if (d <= pad && d < bestDist) {
        best = t;
        bestDist = d;
      }
    }
    if (!best) {
      if (this.missCooldown > 0) return;
      this.missCooldown = MISS_COOLDOWN;
      const miss = scoreMiss();
      this.combo = 0;
      this.misses += 1;
      this.timeLeft = applyTime(this.timeLeft, miss.timeDelta);
      this.audio.playMiss();
      this.float(x, y, miss.label, "#ffb4c4");
      this.shake = 0.35;
      return;
    }
    this.popTarget(best, false);
  }

  private popTarget(target: Target, demo: boolean): void {
    this.targets = this.targets.filter((t) => t.id !== target.id);
    if (demo) {
      this.burst(target.x, target.y, 190, 12);
      return;
    }
    if (target.kind === "storm") {
      const storm = scoreStorm();
      this.combo = 0;
      this.decoys += 1;
      this.timeLeft = applyTime(this.timeLeft, storm.timeDelta);
      this.audio.playStorm();
      this.float(target.x, target.y, storm.label, "#e0c4ff");
      this.burst(target.x, target.y, 290, 18);
      this.shake = 0.7;
      return;
    }
    const remaining = 1 - (this.time - target.born) / target.lifetime;
    this.combo = nextCombo(this.combo, true);
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboTimer = this.activeConfig().comboWindow;
    const hit = scoreHit(target.kind, this.combo, remaining);
    this.score += hit.points;
    this.altitude += hit.altitudeGain;
    this.hits += 1;
    this.audio.playHit(this.combo);
    this.float(target.x, target.y - 10, `${hit.label}  x${hit.multiplier}`, "#fff4c2");
    if (isComboMilestone(this.combo)) {
      this.float(target.x, target.y - 44, `COMBO x${this.combo}!`, "#ffe58a");
    }
    this.burst(target.x, target.y, target.kind === "halo" ? 170 : 200, 16);
  }

  private finishRun(): void {
    this.screen = "ended";
    this.targets = [];
    const title = rankTitle(this.score, this.altitude);
    const board = this.currentBoardEntries();
    this.lastRunQualified = qualifies(board, this.score, this.altitude);
    this.audio.playEnd(title === "Sky's The Limit" || title === "Limit Breaker");
    this.idleAt = performance.now();
    if (this.lastRunQualified) {
      this.initials = ["A", "A", "A"];
      this.initialSlot = 0;
    }
  }

  private currentBoardEntries(): LeaderboardEntry[] {
    const all = loadBoard(localStorage);
    return filterBoard(all, this.mode, this.mode === "daily" ? dailyKey() : null);
  }

  private beginCountdown(): void {
    this.screen = "countdown";
    this.countdown = 3;
    this.countdownAcc = 0;
    this.audio.playCountdown(3);
    this.resetRunState();
  }

  private beginPlay(): void {
    this.screen = "playing";
    this.spawnTimer = 0.15;
    this.lastLayer = layerForAltitude(0).name;
    this.spawnTarget(false);
    this.spawnTarget(false);
    this.spawnTarget(false);
  }

  private resetRunState(): void {
    const cfg = this.activeConfig();
    this.score = 0;
    this.altitude = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.hits = 0;
    this.misses = 0;
    this.decoys = 0;
    this.duration = this.qa ? 12 : cfg.duration;
    this.timeLeft = this.duration;
    this.targets = [];
    this.particles = [];
    this.floaters = [];
    this.comboTimer = 0;
    this.rng =
      this.mode === "daily" ? createRng(dailySeed()) : createRng((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  }

  private goAttract(): void {
    this.screen = "attract";
    this.targets = [];
    this.altitude = 200;
    this.attractScore = 0;
    this.mode = "standard";
  }

  private handleButton(id: string): void {
    if (id === "mute") {
      this.muted = !this.muted;
      this.audio.setMuted(this.muted);
      localStorage.setItem(STORAGE_MUTE, this.muted ? "1" : "0");
      return;
    }
    if (id === "full") {
      if (!document.fullscreenElement) void document.documentElement.requestFullscreen();
      else void document.exitFullscreen();
      return;
    }
    if (id === "staff") {
      const now = performance.now();
      if (now - this.staffTapAt > 2500) this.staffTaps = 0;
      this.staffTapAt = now;
      this.staffTaps += 1;
      if (this.staffTaps >= 7) {
        this.staffTaps = 0;
        this.screen = "reset";
      }
      return;
    }
    if (id === "play") {
      this.mode = "standard";
      this.beginCountdown();
      return;
    }
    if (id === "daily") {
      this.mode = "daily";
      this.beginCountdown();
      return;
    }
    if (id.startsWith("diff:")) {
      const next = id.slice(5);
      if (next === "breeze" || next === "gale" || next === "tempest") {
        this.difficulty = next;
        localStorage.setItem(STORAGE_DIFFICULTY, next);
      }
      return;
    }
    if (id === "board") {
      this.boardTab = this.mode;
      this.screen = "board";
      return;
    }
    if (id === "board-standard") {
      this.boardTab = "standard";
      return;
    }
    if (id === "board-daily") {
      this.boardTab = "daily";
      return;
    }
    if (id === "menu") {
      this.screen = "menu";
      return;
    }
    if (id === "again") {
      this.beginCountdown();
      return;
    }
    if (id === "claim") {
      this.screen = "initials";
      return;
    }
    if (id === "skip-claim") {
      this.screen = "board";
      this.boardTab = this.mode;
      return;
    }
    if (id.startsWith("slot:")) {
      this.initialSlot = Number(id.slice(5));
      return;
    }
    if (id.startsWith("L:")) {
      const letter = id.slice(2);
      this.initials[this.initialSlot] = letter;
      this.initialSlot = Math.min(2, this.initialSlot + 1);
      return;
    }
    if (id === "save-initials") {
      this.saveInitials();
      return;
    }
    if (id === "reset-yes") {
      resetBoard(localStorage);
      this.screen = "attract";
      return;
    }
    if (id === "reset-no") {
      this.screen = "attract";
    }
  }

  private saveInitials(): void {
    const initials = this.initials.join("");
    if (!isValidInitials(initials)) return;
    const entry: LeaderboardEntry = {
      initials,
      score: this.score,
      altitude: Math.floor(this.altitude),
      rankTitle: rankTitle(this.score, this.altitude),
      mode: this.mode,
      difficulty: this.mode === "daily" ? "gale" : this.difficulty,
      dailyKey: this.mode === "daily" ? dailyKey() : null,
      at: Date.now(),
    };
    const all = loadBoard(localStorage);
    const same = filterBoard(all, this.mode, entry.dailyKey);
    const others = all.filter((row) => !same.includes(row));
    const inserted = insertEntry(same, entry);
    this.pendingRank = inserted.rank;
    saveBoard(localStorage, [...others, ...inserted.board]);
    this.boardTab = this.mode;
    this.screen = "board";
  }

  private onKey(e: KeyboardEvent): void {
    this.idleAt = performance.now();
    if (e.key === "m" || e.key === "M") {
      this.handleButton("mute");
      return;
    }
    if (e.key === "f" || e.key === "F") {
      this.handleButton("full");
      return;
    }
    if (this.screen === "attract" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      this.screen = "menu";
      return;
    }
    if (this.screen === "menu" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      this.handleButton("play");
      return;
    }
    if (this.screen === "ended" && (e.key === "Enter" || e.key === "r" || e.key === "R")) {
      this.handleButton(this.lastRunQualified ? "claim" : "again");
      return;
    }
    if (this.screen === "initials") {
      if (e.key === "Backspace") {
        this.initialSlot = Math.max(0, this.initialSlot - 1);
      } else if (e.key === "Enter") {
        this.saveInitials();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        this.initials[this.initialSlot] = e.key.toUpperCase();
        this.initialSlot = Math.min(2, this.initialSlot + 1);
      }
    }
    if (e.key === "Escape") this.goAttract();
  }

  private hitButton(x: number, y: number): string | null {
    for (let i = this.buttons.length - 1; i >= 0; i -= 1) {
      const b = this.buttons[i];
      if (b && hitRect(x, y, b.x, b.y, b.w, b.h)) return b.id;
    }
    return null;
  }

  private addButton(id: string, x: number, y: number, w: number, h: number): void {
    this.buttons.push({ id, x, y, w, h });
  }

  private float(x: number, y: number, text: string, color: string): void {
    this.floaters.push({ x, y, text, life: 1, color });
  }

  private burst(x: number, y: number, hue: number, n: number): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.35,
      maxLife: 0.35,
      size: 28,
      hue,
      kind: "ring",
    });
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 180;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.7,
        size: 3 + Math.random() * 5,
        hue: hue + Math.random() * 20,
        kind: Math.random() > 0.5 ? "spark" : "puff",
      });
    }
    if (this.particles.length > 220) this.particles.splice(0, this.particles.length - 220);
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.life -= dt * 0.9;
      f.y -= 36 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  private draw(): void {
    const ctx = this.ctx;
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const layer = layerForAltitude(this.altitude);
    const sky = ctx.createLinearGradient(0, 0, 0, cssH);
    sky.addColorStop(0, layer.skyTop);
    sky.addColorStop(1, layer.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
    ctx.beginPath();
    ctx.rect(0, 0, LOGICAL_W, LOGICAL_H);
    ctx.clip();

    const shakeX = this.shake ? (Math.random() - 0.5) * 10 * this.shake : 0;
    const shakeY = this.shake ? (Math.random() - 0.5) * 8 * this.shake : 0;
    ctx.translate(shakeX, shakeY);

    this.buttons = [];
    drawSky({ ctx, w: LOGICAL_W, h: LOGICAL_H, time: this.time }, this.altitude, this.scroll);

    if (this.screen === "attract") this.drawAttract();
    else if (this.screen === "menu") this.drawMenu();
    else if (this.screen === "countdown" || this.screen === "playing") this.drawPlay();
    else if (this.screen === "ended") this.drawEnded();
    else if (this.screen === "initials") this.drawInitials();
    else if (this.screen === "board") this.drawBoard();
    else if (this.screen === "reset") this.drawReset();

    this.drawChrome();
    ctx.restore();
  }

  private drawChrome(): void {
    const ctx = this.ctx;
    const playing = this.screen === "playing" || this.screen === "countdown";
    const muteY = playing ? LOGICAL_H - 70 : 22;
    const fullY = playing ? LOGICAL_H - 70 : 22;
    this.addButton("mute", 24, muteY, 118, 46);
    button(
      ctx,
      24,
      muteY,
      118,
      46,
      this.muted ? "MUTED" : "SOUND",
      this.hoverId === "mute",
      false,
      18,
    );
    this.addButton("full", 152, fullY, 118, 46);
    button(ctx, 152, fullY, 118, 46, "FULL", this.hoverId === "full", false, 18);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "600 16px Outfit, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`v${GAME_VERSION}`, playing ? LOGICAL_W - 92 : 28, LOGICAL_H - 22);
    this.addButton("staff", playing ? LOGICAL_W - 100 : 20, LOGICAL_H - 48, 90, 36);
  }

  private drawAttract(): void {
    const ctx = this.ctx;
    for (const t of this.targets) drawTarget(ctx, t, this.time);
    drawParticles(ctx, this.particles);

    panel(ctx, 360, 140, 880, 560);
    drawLogoMark(ctx, 800, 230, 1.6);
    ctx.fillStyle = "#f4fbff";
    ctx.textAlign = "center";
    ctx.font = "800 84px Outfit, sans-serif";
    ctx.fillText(GAME_TITLE.toUpperCase(), 800, 340);
    ctx.font = "600 28px Outfit, sans-serif";
    ctx.fillStyle = "#ffe58a";
    ctx.fillText("SKY'S THE LIMIT", 800, 384);
    ctx.fillStyle = "rgba(230,244,255,0.9)";
    ctx.font = "500 24px Outfit, sans-serif";
    ctx.fillText("Tap clouds. Keep the combo. Climb the sky.", 800, 430);

    const pulse = 0.82 + Math.sin(this.time * 3) * 0.18;
    ctx.save();
    ctx.globalAlpha = pulse;
    button(ctx, 560, 456, 480, 70, "TAP TO START", true, true, 30);
    ctx.restore();
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    const top = filterBoard(loadBoard(localStorage), "standard", null).slice(0, 3);
    ctx.font = "600 20px Outfit, sans-serif";
    ctx.fillStyle = "rgba(220,238,255,0.85)";
    if (top.length === 0) {
      ctx.fillText("Booth board is open — be the first name in the sky.", 800, 568);
    } else {
      ctx.fillText(
        top.map((e, i) => `${i + 1}. ${e.initials}  ${formatScore(e.score)}`).join("     "),
        800,
        568,
      );
    }
    ctx.font = "500 18px Outfit, sans-serif";
    ctx.fillStyle = "rgba(220,238,255,0.7)";
    ctx.fillText("Mouse or touch  ·  Misses and storm clouds cost time  ·  Instant restart", 800, 618);

    ctx.save();
    ctx.translate(this.ghost.x, this.ghost.y);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 22);
    ctx.lineTo(8, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "700 18px Outfit, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`DEMO  ${formatScore(this.attractScore)}`, LOGICAL_W - 36, 56);
  }

  private drawMenu(): void {
    const ctx = this.ctx;
    panel(ctx, 280, 120, 1040, 680);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f4fbff";
    ctx.font = "800 56px Outfit, sans-serif";
    ctx.fillText("CHOOSE YOUR SKY", 800, 190);
    ctx.font = "500 22px Outfit, sans-serif";
    ctx.fillStyle = "rgba(220,238,255,0.85)";
    ctx.fillText("One tap or click. Works on booth kiosks and tablets.", 800, 228);

    (["breeze", "gale", "tempest"] as DifficultyId[]).forEach((id, i) => {
      const x = 340 + i * 300;
      const selected = this.difficulty === id;
      this.addButton(`diff:${id}`, x, 260, 280, 120);
      panel(ctx, x, 260, 280, 120);
      if (selected) {
        ctx.strokeStyle = "#ffe58a";
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 4, 264, 272, 112);
      }
      ctx.fillStyle = selected ? "#ffe58a" : "#f4fbff";
      ctx.font = "800 30px Outfit, sans-serif";
      ctx.fillText(DIFFICULTIES[id].label.toUpperCase(), x + 140, 308);
      ctx.fillStyle = "rgba(220,238,255,0.8)";
      ctx.font = "500 16px Outfit, sans-serif";
      wrapText(ctx, DIFFICULTIES[id].blurb, x + 140, 338, 250, 20);
    });

    this.addButton("play", 430, 420, 340, 78);
    button(ctx, 430, 420, 340, 78, "START CLIMB", this.hoverId === "play", true);
    this.addButton("daily", 830, 420, 340, 78);
    button(ctx, 830, 420, 340, 78, "DAILY CHALLENGE", this.hoverId === "daily");

    const daily = dailyModifierFor();
    ctx.fillStyle = "rgba(220,238,255,0.85)";
    ctx.font = "500 20px Outfit, sans-serif";
    ctx.fillText(`Today: ${daily.name} — ${daily.blurb}`, 800, 530);

    this.addButton("board", 560, 570, 480, 70);
    button(ctx, 560, 570, 480, 70, "LEADERBOARD", this.hoverId === "board");

    ctx.fillStyle = "rgba(220,238,255,0.7)";
    ctx.font = "500 18px Outfit, sans-serif";
    ctx.fillText("Gold rings and stars pay more. Purple storm clouds are decoys.", 800, 680);
  }

  private drawPlay(): void {
    const ctx = this.ctx;
    for (const t of this.targets) drawTarget(ctx, t, this.time);
    drawParticles(ctx, this.particles);
    drawFloaters(ctx, this.floaters);

    panel(ctx, 340, 20, 250, 70);
    panel(ctx, 675, 20, 250, 70);
    panel(ctx, 1010, 20, 250, 70);
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(200,226,255,0.8)";
    ctx.font = "600 14px Outfit, sans-serif";
    ctx.fillText("SCORE", 465, 42);
    ctx.fillText("TIME", 800, 42);
    ctx.fillText("ALTITUDE", 1135, 42);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px Outfit, sans-serif";
    ctx.fillText(formatScore(this.score), 465, 74);
    ctx.fillStyle = this.timeLeft < 8 ? "#ffb4c4" : "#ffffff";
    ctx.fillText(this.timeLeft.toFixed(1), 800, 74);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(formatAltitude(this.altitude), 1135, 74);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffe58a";
    ctx.font = "800 26px Outfit, sans-serif";
    ctx.fillText(this.combo > 1 ? `COMBO x${this.combo}` : " ", 36, 120);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(230,244,255,0.85)";
    ctx.font = "600 20px Outfit, sans-serif";
    ctx.fillText(layerForAltitude(this.altitude).name.toUpperCase(), LOGICAL_W - 36, 118);

    const pct = Math.max(0, this.timeLeft / this.duration);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(340, 96, 920, 8);
    ctx.fillStyle = pct < 0.2 ? "#ff8aa0" : "#ffe58a";
    ctx.fillRect(340, 96, 920 * pct, 8);

    if (this.screen === "countdown") {
      ctx.fillStyle = "rgba(6,18,40,0.35)";
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 140px Outfit, sans-serif";
      ctx.fillText(this.countdown > 0 ? String(this.countdown) : "CLIMB", 800, 500);
    }
  }

  private drawEnded(): void {
    const ctx = this.ctx;
    drawParticles(ctx, this.particles);
    panel(ctx, 340, 130, 920, 680);
    const title = rankTitle(this.score, this.altitude);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe58a";
    ctx.font = "700 24px Outfit, sans-serif";
    ctx.fillText(this.mode === "daily" ? "DAILY CHALLENGE COMPLETE" : "CLIMB COMPLETE", 800, 180);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 52px Outfit, sans-serif";
    ctx.fillText(title.toUpperCase(), 800, 240);
    ctx.font = "800 72px Outfit, sans-serif";
    ctx.fillText(formatScore(this.score), 800, 330);
    ctx.font = "600 26px Outfit, sans-serif";
    ctx.fillStyle = "rgba(220,238,255,0.9)";
    ctx.fillText(
      `${formatAltitude(this.altitude)}   ·   best combo x${this.bestCombo}   ·   ${this.hits} hits`,
      800,
      380,
    );
    ctx.font = "500 20px Outfit, sans-serif";
    ctx.fillText(`${this.misses} misses    ${this.decoys} storms    ${layerForAltitude(this.altitude).name}`, 800, 416);

    if (this.lastRunQualified) {
      this.addButton("claim", 430, 470, 340, 74);
      button(ctx, 430, 470, 340, 74, "ENTER INITIALS", this.hoverId === "claim", true);
      this.addButton("skip-claim", 830, 470, 340, 74);
      button(ctx, 830, 470, 340, 74, "SKIP", this.hoverId === "skip-claim");
    } else {
      this.addButton("again", 430, 470, 340, 74);
      button(ctx, 430, 470, 340, 74, "CLIMB AGAIN", this.hoverId === "again", true);
      this.addButton("board", 830, 470, 340, 74);
      button(ctx, 830, 470, 340, 74, "LEADERBOARD", this.hoverId === "board");
    }
    this.addButton("again", 430, 570, 340, 70);
    button(ctx, 430, 570, 340, 70, "PLAY AGAIN", this.hoverId === "again", !this.lastRunQualified);
    this.addButton("menu", 830, 570, 340, 70);
    button(ctx, 830, 570, 340, 70, "MENU", this.hoverId === "menu");
    ctx.fillStyle = "rgba(220,238,255,0.7)";
    ctx.font = "500 18px Outfit, sans-serif";
    ctx.fillText("Press R or tap Play Again for an instant restart.", 800, 680);
  }

  private drawInitials(): void {
    const ctx = this.ctx;
    panel(ctx, 250, 110, 1100, 720);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 42px Outfit, sans-serif";
    ctx.fillText("NEW BOOTH SCORE", 800, 170);
    ctx.font = "600 22px Outfit, sans-serif";
    ctx.fillStyle = "#ffe58a";
    ctx.fillText(`${formatScore(this.score)}  ·  ${rankTitle(this.score, this.altitude)}`, 800, 208);

    for (let i = 0; i < 3; i += 1) {
      const x = 620 + i * 130;
      this.addButton(`slot:${i}`, x, 240, 100, 100);
      panel(ctx, x, 240, 100, 100);
      if (this.initialSlot === i) {
        ctx.strokeStyle = "#ffe58a";
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 3, 243, 94, 94);
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 52px Outfit, sans-serif";
      ctx.fillText(this.initials[i] ?? "A", x + 50, 308);
    }

    LETTERS.forEach((letter, i) => {
      const col = i % 13;
      const row = Math.floor(i / 13);
      const x = 300 + col * 78;
      const y = 380 + row * 78;
      this.addButton(`L:${letter}`, x, y, 70, 68);
      button(ctx, x, y, 70, 68, letter, this.hoverId === `L:${letter}`);
    });

    this.addButton("save-initials", 560, 560, 480, 74);
    button(ctx, 560, 560, 480, 74, "SAVE TO BOARD", this.hoverId === "save-initials", true);
  }

  private drawBoard(): void {
    const ctx = this.ctx;
    panel(ctx, 300, 110, 1000, 720);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px Outfit, sans-serif";
    ctx.fillText("BOOTH LEADERBOARD", 800, 170);

    this.addButton("board-standard", 430, 196, 240, 56);
    button(ctx, 430, 196, 240, 56, "STANDARD", this.hoverId === "board-standard", this.boardTab === "standard");
    this.addButton("board-daily", 930 - 240, 196, 240, 56);
    button(ctx, 690, 196, 240, 56, "TODAY", this.hoverId === "board-daily", this.boardTab === "daily");

    const rows = filterBoard(
      loadBoard(localStorage),
      this.boardTab,
      this.boardTab === "daily" ? dailyKey() : null,
    );
    ctx.textAlign = "left";
    ctx.font = "600 22px Outfit, sans-serif";
    if (rows.length === 0) {
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(220,238,255,0.8)";
      ctx.fillText("No scores yet. The sky is waiting.", 800, 420);
    } else {
      rows.forEach((row, i) => {
        const y = 280 + i * 46;
        const highlight = this.pendingRank === i + 1 && this.boardTab === this.mode;
        ctx.fillStyle = highlight ? "#ffe58a" : "#f4fbff";
        ctx.fillText(`${String(i + 1).padStart(2, "0")}`, 360, y);
        ctx.fillText(row.initials, 430, y);
        ctx.fillText(formatScore(row.score), 560, y);
        ctx.fillText(formatAltitude(row.altitude), 760, y);
        ctx.fillText(row.rankTitle, 960, y);
      });
    }

    this.addButton("again", 400, 740, 300, 64);
    button(ctx, 400, 740, 300, 64, "PLAY AGAIN", this.hoverId === "again", true);
    this.addButton("menu", 900, 740, 300, 64);
    button(ctx, 900, 740, 300, 64, "MENU", this.hoverId === "menu");
  }

  private drawReset(): void {
    const ctx = this.ctx;
    panel(ctx, 420, 280, 760, 320);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 36px Outfit, sans-serif";
    ctx.fillText("STAFF RESET", 800, 350);
    ctx.font = "500 22px Outfit, sans-serif";
    ctx.fillStyle = "rgba(220,238,255,0.9)";
    ctx.fillText("Clear the local top-10 board on this device?", 800, 400);
    this.addButton("reset-yes", 480, 450, 280, 70);
    button(ctx, 480, 450, 280, 70, "RESET BOARD", this.hoverId === "reset-yes", true);
    this.addButton("reset-no", 840, 450, 280, 70);
    button(ctx, 840, 450, 280, 70, "CANCEL", this.hoverId === "reset-no");
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}
