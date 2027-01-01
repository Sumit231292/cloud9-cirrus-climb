import { LOGICAL_H, LOGICAL_W } from "./constants";
import { layerForAltitude } from "./scoring";
import type { Floater, Particle, Target } from "./types";

export interface View {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  time: number;
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawSky(view: View, altitude: number, scroll: number): void {
  const { ctx, w, h, time } = view;
  const layer = layerForAltitude(altitude);
  const next = layerForAltitude(altitude + 400);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, layer.skyTop);
  g.addColorStop(1, layer.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const sunY = 140 + Math.min(220, altitude * 0.02);
  const sun = ctx.createRadialGradient(w * 0.78, sunY, 10, w * 0.78, sunY, 180);
  sun.addColorStop(0, altitude > 6800 ? "rgba(210,230,255,0.55)" : "rgba(255,244,200,0.9)");
  sun.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  if (altitude > 3600) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (altitude - 3600) / 2800);
    for (let i = 0; i < 70; i += 1) {
      const x = ((i * 137 + scroll * 0.15) % w + w) % w;
      const y = ((i * 89) % (h * 0.7)) + 20;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + i));
      ctx.fillStyle = `rgba(255,255,255,${twinkle})`;
      ctx.beginPath();
      ctx.arc(x, y, i % 7 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawCloudBand(ctx, w, h, scroll * 0.25, 0.18, 0.55, altitude);
  drawCloudBand(ctx, w, h, scroll * 0.5, 0.32, 0.8, altitude);
  drawCloudBand(ctx, w, h, scroll * 0.9, 0.55, 1, altitude);

  if (next.name !== layer.name) {
    ctx.fillStyle = "rgba(255,255,255,0.03)";
    ctx.fillRect(0, 0, w, h);
  }
}

function drawCloudBand(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scroll: number,
  yFactor: number,
  alpha: number,
  altitude: number,
): void {
  const fade = Math.max(0.1, 1 - altitude / 12000);
  ctx.save();
  ctx.globalAlpha = alpha * fade * 0.42;
  for (let i = 0; i < 6; i += 1) {
    const x = ((i * 310 - scroll) % (w + 280)) - 80;
    const y = h * yFactor + Math.sin(i * 1.7 + scroll * 0.01) * 18;
    drawCloud(ctx, x, y, 70 + (i % 3) * 18, "rgba(214,236,255,0.9)");
  }
  ctx.restore();
}

export function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.arc(x - r * 0.55, y + r * 0.08, r * 0.46, 0, Math.PI * 2);
  ctx.arc(x + r * 0.58, y + r * 0.1, r * 0.5, 0, Math.PI * 2);
  ctx.arc(x - r * 0.18, y - r * 0.32, r * 0.4, 0, Math.PI * 2);
  ctx.arc(x + r * 0.22, y - r * 0.28, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
}

export function drawTarget(ctx: CanvasRenderingContext2D, target: Target, now: number): void {
  const age = now - target.born;
  const life = Math.max(0, 1 - age / target.lifetime);
  const pop = Math.min(1, age / 0.12);
  const pulse = 1 + Math.sin(now * 6 + target.wobble) * 0.04;
  const r = target.radius * pop * pulse;
  const x = target.x + Math.sin(now * 1.6 + target.wobble) * 6;
  const y = target.y + Math.cos(now * 1.3 + target.spin) * 5;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.35 + life * 0.65;

  if (target.kind === "puff") {
    ctx.shadowColor = "rgba(255,255,255,0.95)";
    ctx.shadowBlur = 28;
    drawCloud(ctx, 0, 0, r * 1.08, "#ffffff");
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#7af0ff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.stroke();
  } else if (target.kind === "gleam") {
    ctx.rotate(now * 1.4 + target.spin);
    ctx.fillStyle = "#ffe58a";
    ctx.shadowColor = "#ffe58a";
    ctx.shadowBlur = 22;
    star(ctx, 0, 0, 5, r, r * 0.45);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff8d6";
    star(ctx, 0, 0, 5, r * 0.45, r * 0.18);
    ctx.fill();
  } else if (target.kind === "halo") {
    ctx.strokeStyle = "#9af7ff";
    ctx.shadowColor = "#9af7ff";
    ctx.shadowBlur = 20;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, now, now + Math.PI * 1.4);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.shadowColor = "rgba(90,60,140,0.7)";
    ctx.shadowBlur = 16;
    drawCloud(ctx, 0, 0, r, "#6b5a86");
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#d7c4ff";
    ctx.font = `700 ${Math.round(r * 0.7)}px Outfit, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", 0, 2);
  }

  ctx.restore();

  ctx.save();
  ctx.strokeStyle = target.kind === "storm" ? "rgba(255,140,180,0.7)" : "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * life);
  ctx.stroke();
  ctx.restore();
}

function star(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  points: number,
  outer: number,
  inner: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const rad = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / points) * i - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (p.kind === "ring") {
      ctx.strokeStyle = `hsla(${p.hue}, 90%, 75%, ${a})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.4 - a), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = `hsla(${p.hue}, 90%, 78%, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawFloaters(ctx: CanvasRenderingContext2D, floaters: Floater[]): void {
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "700 28px Outfit, sans-serif";
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

export function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.save();
  ctx.fillStyle = "rgba(6, 24, 52, 0.72)";
  ctx.strokeStyle = "rgba(186, 226, 255, 0.35)";
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function button(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  hot: boolean,
  accent = false,
  fontSize = 28,
): void {
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = accent
    ? hot
      ? "#ffe58a"
      : "#f0c14d"
    : hot
      ? "rgba(255,255,255,0.22)"
      : "rgba(255,255,255,0.12)";
  ctx.fill();
  ctx.strokeStyle = accent ? "#fff3c4" : "rgba(210,236,255,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = accent ? "#123056" : "#f4fbff";
  ctx.font = `700 ${fontSize}px Outfit, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  ctx.textBaseline = "alphabetic";
}

export function hitRect(px: number, py: number, x: number, y: number, w: number, h: number): boolean {
  return px >= x && py >= y && px <= x + w && py <= y + h;
}

export function drawLogoMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  drawCloud(ctx, 0, 8, 34, "#f4fbff");
  ctx.fillStyle = "#ffe58a";
  star(ctx, 26, -16, 5, 10, 4);
  ctx.fill();
  ctx.restore();
}

export { LOGICAL_H, LOGICAL_W };
