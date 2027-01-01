import "./style.css";
import { Game } from "./game/Game";

declare global {
  interface Window {
    __cirrus?: Game;
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.load("800 84px Outfit");
    await document.fonts.ready;
  } catch {
    /* fallback fonts still render */
  }
  const canvas = document.querySelector<HTMLCanvasElement>("#game");
  if (!canvas) throw new Error("Missing game canvas");
  const game = new Game(canvas);
  game.start();
  (window as unknown as { __cirrus?: Game }).__cirrus = game;
}

void boot();
