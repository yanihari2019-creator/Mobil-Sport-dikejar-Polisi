import { forwardRef, useEffect, useImperativeHandle, useRef, type PointerEvent } from 'react';
import type { DifficultyLevel, GameHudState } from '../types/game';
import { LEVEL_CONFIGS } from '../utils/mathGenerator';
import { soundEngine } from '../utils/soundEngine';

export interface RacingCanvasHandle {
  moveLeft: () => void;
  moveRight: () => void;
  applyAnswerOutcome: (isCorrect: boolean) => void;
  resetRun: (level: DifficultyLevel) => void;
}

interface RacingCanvasProps {
  level: DifficultyLevel;
  isRunning: boolean;
  onHitMysteryBox: () => void;
  onHudUpdate: (hud: GameHudState) => void;
  onGameEnd: (isWin: boolean, finalHud: GameHudState) => void;
}

interface MysteryBox {
  id: number;
  lane: number;
  y: number;
  active: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingBanner {
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface SceneryProp {
  side: -1 | 1;
  y: number;
  offsetX: number;
  radius: number;
  shade: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export const RacingCanvas = forwardRef<RacingCanvasHandle, RacingCanvasProps>(
  function RacingCanvas({ level, isRunning, onHitMysteryBox, onHudUpdate, onGameEnd }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    const isRunningRef = useRef(isRunning);
    isRunningRef.current = isRunning;

    const callbacksRef = useRef({ onHitMysteryBox, onHudUpdate, onGameEnd });
    callbacksRef.current = { onHitMysteryBox, onHudUpdate, onGameEnd };

    const stateRef = useRef({
      width: 900,
      height: 640,
      laneWidth: 112,
      level,
      ended: false,
      roadOffset: 0,
      boxTimer: 0,
      nextBoxId: 1,
      hudThrottle: 0,
      shakeTimer: 0,
      boostTimer: 0,
      brakeTimer: 0,
      player: {
        lane: 1,
        targetLane: 1,
        tilt: 0,
        speed: LEVEL_CONFIGS[level].initialSpeed,
        maxSpeed: LEVEL_CONFIGS[level].initialSpeed,
        score: 0,
        distance: 0,
        targetDistance: LEVEL_CONFIGS[level].targetDistance,
        correctAnswers: 0,
        totalAnswers: 0,
        streak: 0,
      },
      police: {
        lane: 1,
        yOffset: 240,
      },
      boxes: [] as MysteryBox[],
      particles: [] as Particle[],
      banner: null as FloatingBanner | null,
      scenery: [] as SceneryProp[],
    });

    const getRoadMetrics = () => {
      const s = stateRef.current;
      const maxRoadWidth = Math.min(s.width * 0.86, 420);
      const laneW = Math.max(76, Math.min(132, maxRoadWidth / 3));
      const roadW = laneW * 3;
      const roadX = (s.width - roadW) / 2;
      return { laneW, roadW, roadX };
    };

    const getPlayerY = () => {
      const s = stateRef.current;
      return Math.round(s.height * 0.62);
    };

    const buildHudSnapshot = (): GameHudState => {
      const s = stateRef.current;
      const maxOffset = Math.max(180, s.height - getPlayerY() - 56);
      const minCatch = 86;
      const ratio = Math.max(0, Math.min(1, (s.police.yOffset - minCatch) / (maxOffset - minCatch)));
      return {
        speed: Math.round(s.player.speed),
        maxSpeed: Math.round(s.player.maxSpeed),
        score: Math.floor(s.player.score),
        distance: Math.min(s.player.targetDistance, Math.floor(s.player.distance)),
        targetDistance: s.player.targetDistance,
        correctAnswers: s.player.correctAnswers,
        totalAnswers: s.player.totalAnswers,
        streak: s.player.streak,
        policeGapRatio: ratio,
      };
    };

    const spawnBurst = (x: number, y: number, color: string, count = 16) => {
      const s = stateRef.current;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const speed = 70 + Math.random() * 170;
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          size: 3 + Math.random() * 4,
          color,
        });
      }
    };

    const initScenery = (height: number) => {
      const props: SceneryProp[] = [];
      const shades = ['#14532d', '#166534', '#15803d', '#0f4a28'];
      for (let i = 0; i < 18; i++) {
        props.push({
          side: i % 2 === 0 ? -1 : 1,
          y: (i / 18) * (height + 160) - 80,
          offsetX: 34 + (i * 37) % 140,
          radius: 18 + (i % 4) * 7,
          shade: shades[i % shades.length],
        });
      }
      stateRef.current.scenery = props;
    };

    const resetRunInternal = (targetLevel: DifficultyLevel) => {
      const s = stateRef.current;
      const cfg = LEVEL_CONFIGS[targetLevel];
      s.level = targetLevel;
      s.ended = false;
      s.roadOffset = 0;
      s.boxTimer = 0.9; // First box arrives quickly so gameplay feels active right away
      s.shakeTimer = 0;
      s.boostTimer = 0;
      s.brakeTimer = 0;
      s.boxes = [];
      s.particles = [];
      s.banner = null;
      s.player = {
        lane: 1,
        targetLane: 1,
        tilt: 0,
        speed: cfg.initialSpeed,
        maxSpeed: cfg.initialSpeed,
        score: 0,
        distance: 0,
        targetDistance: cfg.targetDistance,
        correctAnswers: 0,
        totalAnswers: 0,
        streak: 0,
      };
      s.police = {
        lane: 1,
        yOffset: Math.max(175, Math.min(245, s.height * 0.34)),
      };
      initScenery(s.height);
      callbacksRef.current.onHudUpdate(buildHudSnapshot());
    };

    useImperativeHandle(ref, () => ({
      moveLeft() {
        if (!isRunningRef.current || stateRef.current.ended) return;
        const p = stateRef.current.player;
        if (p.targetLane > 0) {
          p.targetLane -= 1;
          soundEngine.playLaneSwitch();
        }
      },
      moveRight() {
        if (!isRunningRef.current || stateRef.current.ended) return;
        const p = stateRef.current.player;
        if (p.targetLane < 2) {
          p.targetLane += 1;
          soundEngine.playLaneSwitch();
        }
      },
      applyAnswerOutcome(isCorrect: boolean) {
        const s = stateRef.current;
        const { laneW, roadX } = getRoadMetrics();
        const playerX = roadX + s.player.lane * laneW + laneW / 2;
        const playerY = getPlayerY();

        s.player.totalAnswers += 1;
        if (isCorrect) {
          s.player.correctAnswers += 1;
          s.player.streak += 1;
          const streakBonus = Math.min(50, (s.player.streak - 1) * 15);
          s.player.speed = Math.min(250, s.player.speed + 32);
          s.player.maxSpeed = Math.max(s.player.maxSpeed, s.player.speed);
          s.player.score += 100 + streakBonus;
          s.police.yOffset += 110;
          s.boostTimer = 1.1;
          s.banner = {
            text: streakBonus > 0 ? `+32 km/jam · Bonus +${100 + streakBonus}` : '+32 km/jam · Nitro Aktif',
            color: '#34d399',
            life: 1.3,
            maxLife: 1.3,
          };
          spawnBurst(playerX, playerY + 34, '#38bdf8', 18);
        } else {
          s.player.streak = 0;
          s.player.speed = Math.max(48, s.player.speed - 38);
          s.police.yOffset -= 92;
          s.shakeTimer = 0.4;
          s.brakeTimer = 0.9;
          s.banner = {
            text: '-38 km/jam · Polisi Mendekat',
            color: '#fb7185',
            life: 1.3,
            maxLife: 1.3,
          };
          spawnBurst(playerX, playerY + 34, '#f43f5e', 14);
        }

        const maxOffset = Math.max(180, s.height - playerY - 56);
        if (s.police.yOffset > maxOffset) s.police.yOffset = maxOffset;

        callbacksRef.current.onHudUpdate(buildHudSnapshot());

        if (s.police.yOffset <= 86 && !s.ended) {
          s.ended = true;
          callbacksRef.current.onGameEnd(false, buildHudSnapshot());
        }
      },
      resetRun(targetLevel: DifficultyLevel) {
        resetRunInternal(targetLevel);
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const updateSize = () => {
        const rect = container.getBoundingClientRect();
        const w = Math.max(320, Math.floor(rect.width));
        const h = Math.max(420, Math.floor(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        stateRef.current.width = w;
        stateRef.current.height = h;
        if (stateRef.current.scenery.length === 0) {
          initScenery(h);
        }
      };

      updateSize();
      const observer = new ResizeObserver(updateSize);
      observer.observe(container);
      return () => observer.disconnect();
    }, []);

    useEffect(() => {
      let animId = 0;
      let lastTime = performance.now();

      const drawSportsCar = (
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        tilt: number,
        speed: number,
        boostTimer: number,
        brakeTimer: number,
        nowSec: number
      ) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);

        // Headlight beams forward
        const beamGrad = ctx.createLinearGradient(0, -40, 0, -135);
        beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.32)');
        beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-16, -38);
        ctx.lineTo(-34, -135);
        ctx.lineTo(-4, -135);
        ctx.lineTo(-8, -38);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(8, -38);
        ctx.lineTo(4, -135);
        ctx.lineTo(34, -135);
        ctx.lineTo(16, -38);
        ctx.closePath();
        ctx.fill();

        // Nitro flames when speeding or boosted
        if (speed > 135 || boostTimer > 0) {
          const flameLen = (boostTimer > 0 ? 34 : 18) + Math.sin(nowSec * 55) * 7;
          [-10, 10].forEach((ex) => {
            const flameGrad = ctx.createLinearGradient(ex, 40, ex, 40 + flameLen);
            flameGrad.addColorStop(0, '#38bdf8');
            flameGrad.addColorStop(0.55, '#f59e0b');
            flameGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
            ctx.fillStyle = flameGrad;
            ctx.beginPath();
            ctx.moveTo(ex - 4.5, 39);
            ctx.lineTo(ex, 39 + flameLen);
            ctx.lineTo(ex + 4.5, 39);
            ctx.closePath();
            ctx.fill();
          });
        }

        // Ground shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
        drawRoundedRect(ctx, -23, -38, 46, 84, 14);
        ctx.fill();

        // Tires
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, -25, -28, 7, 18, 3);
        ctx.fill();
        drawRoundedRect(ctx, 18, -28, 7, 18, 3);
        ctx.fill();
        drawRoundedRect(ctx, -25, 14, 7, 19, 3);
        ctx.fill();
        drawRoundedRect(ctx, 18, 14, 7, 19, 3);
        ctx.fill();

        // Main aerodynamic crimson body
        const bodyGrad = ctx.createLinearGradient(-22, 0, 22, 0);
        bodyGrad.addColorStop(0, '#be123c');
        bodyGrad.addColorStop(0.45, '#f43f5e');
        bodyGrad.addColorStop(1, '#9f1239');
        ctx.fillStyle = bodyGrad;
        drawRoundedRect(ctx, -21, -42, 42, 84, 14);
        ctx.fill();

        // Subtle crisp outline
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Twin white racing stripes
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(-6, -40, 4, 80);
        ctx.fillRect(2, -40, 4, 80);

        // Cabin & panoramic windshield
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, -15, -18, 30, 36, 9);
        ctx.fill();

        // Roof highlight
        ctx.fillStyle = '#e11d48';
        drawRoundedRect(ctx, -12, -5, 24, 17, 5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(-5, -5, 3.5, 17);
        ctx.fillRect(1.5, -5, 3.5, 17);

        // Windshield specular reflection
        ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.beginPath();
        ctx.moveTo(-12, -15);
        ctx.lineTo(12, -15);
        ctx.lineTo(9, -8);
        ctx.lineTo(-9, -8);
        ctx.closePath();
        ctx.fill();

        // Rear carbon wing spoiler
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, -22, 33, 44, 7, 3);
        ctx.fill();

        // Headlights
        ctx.fillStyle = '#fef08a';
        drawRoundedRect(ctx, -17, -41, 8, 4, 2);
        ctx.fill();
        drawRoundedRect(ctx, 9, -41, 8, 4, 2);
        ctx.fill();

        // Brake lights glow
        if (brakeTimer > 0) {
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 16;
          ctx.fillStyle = '#ff4d6d';
        } else {
          ctx.fillStyle = '#fca5a5';
        }
        drawRoundedRect(ctx, -17, 39, 9, 3.5, 1.5);
        ctx.fill();
        drawRoundedRect(ctx, 8, 39, 9, 3.5, 1.5);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();
      };

      const drawPoliceCar = (
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        tilt: number,
        nowSec: number
      ) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);

        const sirenPhase = Math.floor(nowSec * 8) % 2 === 0;

        // Siren light halo projecting on asphalt
        const sirenGrad = ctx.createRadialGradient(
          sirenPhase ? -12 : 12,
          -4,
          4,
          sirenPhase ? -12 : 12,
          -4,
          68
        );
        sirenGrad.addColorStop(
          0,
          sirenPhase ? 'rgba(239, 68, 68, 0.45)' : 'rgba(59, 130, 246, 0.48)'
        );
        sirenGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sirenGrad;
        ctx.beginPath();
        ctx.arc(sirenPhase ? -12 : 12, -4, 68, 0, Math.PI * 2);
        ctx.fill();

        // Headlight beams
        const beamGrad = ctx.createLinearGradient(0, -40, 0, -110);
        beamGrad.addColorStop(0, 'rgba(224, 242, 254, 0.25)');
        beamGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-16, -40);
        ctx.lineTo(-28, -110);
        ctx.lineTo(28, -110);
        ctx.lineTo(16, -40);
        ctx.closePath();
        ctx.fill();

        // Ground shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
        drawRoundedRect(ctx, -24, -40, 48, 86, 12);
        ctx.fill();

        // Tires
        ctx.fillStyle = '#090d16';
        drawRoundedRect(ctx, -26, -28, 7, 18, 3);
        ctx.fill();
        drawRoundedRect(ctx, 19, -28, 7, 18, 3);
        ctx.fill();
        drawRoundedRect(ctx, -26, 15, 7, 18, 3);
        ctx.fill();
        drawRoundedRect(ctx, 19, 15, 7, 18, 3);
        ctx.fill();

        // Front push bumper
        ctx.fillStyle = '#475569';
        drawRoundedRect(ctx, -16, -45, 32, 5, 2);
        ctx.fill();

        // Cruiser chassis (matte obsidian black)
        ctx.fillStyle = '#111827';
        drawRoundedRect(ctx, -22, -42, 44, 86, 11);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Crisp white middle doors & roof section
        ctx.fillStyle = '#f8fafc';
        drawRoundedRect(ctx, -21, -20, 42, 42, 4);
        ctx.fill();

        // Front & rear windshields
        ctx.fillStyle = '#1e293b';
        drawRoundedRect(ctx, -16, -21, 32, 12, 4);
        ctx.fill();
        drawRoundedRect(ctx, -15, 13, 30, 10, 4);
        ctx.fill();

        // Roof center & POLISI stencil
        ctx.fillStyle = '#f1f5f9';
        drawRoundedRect(ctx, -15, -9, 30, 22, 4);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.font = '700 8px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('POLISI', 0, 7);

        // Lightbar housing
        ctx.fillStyle = '#334155';
        drawRoundedRect(ctx, -15, -7, 30, 6, 2);
        ctx.fill();

        // Flashing left red / right blue beacons
        ctx.shadowBlur = sirenPhase ? 18 : 6;
        ctx.shadowColor = '#ef4444';
        ctx.fillStyle = sirenPhase ? '#ff3b3b' : '#7f1d1d';
        drawRoundedRect(ctx, -14, -6.5, 12, 5, 1.5);
        ctx.fill();

        ctx.shadowBlur = !sirenPhase ? 18 : 6;
        ctx.shadowColor = '#3b82f6';
        ctx.fillStyle = !sirenPhase ? '#3b82f6' : '#1e3a8a';
        drawRoundedRect(ctx, 2, -6.5, 12, 5, 1.5);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Headlights
        ctx.fillStyle = '#e0f2fe';
        drawRoundedRect(ctx, -18, -41, 8, 4, 2);
        ctx.fill();
        drawRoundedRect(ctx, 10, -41, 8, 4, 2);
        ctx.fill();

        ctx.restore();
      };

      const drawMysteryBox = (
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        nowSec: number
      ) => {
        const pulse = 1 + Math.sin(nowSec * 6.5) * 0.06;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(pulse, pulse);

        // Soft warm beacon aura
        const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 42);
        glow.addColorStop(0, 'rgba(250, 204, 21, 0.36)');
        glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.fill();

        // Ground shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
        drawRoundedRect(ctx, -26, -22, 52, 52, 11);
        ctx.fill();

        // Crate outer shell
        const grad = ctx.createLinearGradient(-26, -26, 26, 26);
        grad.addColorStop(0, '#fde047');
        grad.addColorStop(1, '#d97706');
        ctx.fillStyle = grad;
        drawRoundedRect(ctx, -26, -26, 52, 52, 11);
        ctx.fill();

        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Inner plate
        ctx.fillStyle = '#fef9c3';
        drawRoundedRect(ctx, -19, -19, 38, 38, 7);
        ctx.fill();

        // Crisp question mark
        ctx.fillStyle = '#78350f';
        ctx.font = '800 28px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, 2);

        ctx.restore();
      };

      const step = (now: number) => {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const nowSec = now / 1000;
        const s = stateRef.current;

        if (isRunningRef.current && !s.ended) {
          const cfg = LEVEL_CONFIGS[s.level];

          // Smooth lane steering + slight body roll
          const laneDiff = s.player.targetLane - s.player.lane;
          s.player.lane += laneDiff * Math.min(1, dt * 11);
          s.player.tilt = Math.max(-0.22, Math.min(0.22, laneDiff * 0.25));

          // Speed & progression (100 km/h ~ 75 m/s in arcade scale so 5000m takes ~55-75 seconds)
          const pixelsPerSec = s.player.speed * 4.6;
          s.roadOffset = (s.roadOffset + pixelsPerSec * dt) % 100;

          // Scroll roadside trees
          for (const prop of s.scenery) {
            prop.y += pixelsPerSec * dt;
            if (prop.y > s.height + 60) {
              prop.y = -60;
            }
          }

          s.player.distance += (s.player.speed * 0.72) * dt;
          s.player.score += s.player.speed * 0.14 * dt;

          // Subtle natural speed decay above cruising speed so answering boxes keeps nitro exciting
          if (s.player.speed > 105) {
            s.player.speed = Math.max(105, s.player.speed - 3.2 * dt);
          }

          // Police pursuit AI: creeps closer when player speed < 105 km/h
          const catchDelta = (105 - s.player.speed) * 1.15;
          s.police.yOffset -= catchDelta * dt;

          const playerY = getPlayerY();
          const maxOffset = Math.max(180, s.height - playerY - 56);
          if (s.police.yOffset > maxOffset) s.police.yOffset = maxOffset;

          // Police gently tracks player lane with realistic delay
          s.police.lane += (s.player.targetLane - s.police.lane) * Math.min(1, dt * 2.6);

          // Spawn mystery boxes
          s.boxTimer += dt;
          const dynamicInterval = Math.max(1.55, cfg.boxIntervalSeconds - (s.player.speed - 80) * 0.004);
          if (s.boxTimer >= dynamicInterval && s.player.distance < s.player.targetDistance - 240) {
            s.boxTimer = 0;
            // Pick a lane, biasing slightly toward reachable lanes
            const candidateLane = Math.floor(Math.random() * 3);
            const tooClose = s.boxes.some((b) => b.active && b.y < 140);
            if (!tooClose) {
              s.boxes.push({
                id: s.nextBoxId++,
                lane: candidateLane,
                y: -60,
                active: true,
              });
            }
          }

          // Update boxes & detect collision
          const { laneW, roadX } = getRoadMetrics();
          for (let i = s.boxes.length - 1; i >= 0; i--) {
            const box = s.boxes[i];
            box.y += pixelsPerSec * 0.92 * dt;

            if (box.active && Math.abs(box.y - playerY) < 52 && Math.abs(s.player.lane - box.lane) < 0.55) {
              box.active = false;
              const bx = roadX + box.lane * laneW + laneW / 2;
              spawnBurst(bx, box.y, '#facc15', 16);
              soundEngine.playBoxPickup();
              callbacksRef.current.onHitMysteryBox();
            }

            if (box.y > s.height + 90 || !box.active) {
              s.boxes.splice(i, 1);
            }
          }

          // Timers & particles
          if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
          if (s.boostTimer > 0) s.boostTimer = Math.max(0, s.boostTimer - dt);
          if (s.brakeTimer > 0) s.brakeTimer = Math.max(0, s.brakeTimer - dt);
          if (s.banner) {
            s.banner.life -= dt;
            if (s.banner.life <= 0) s.banner = null;
          }

          for (let i = s.particles.length - 1; i >= 0; i--) {
            const p = s.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) s.particles.splice(i, 1);
          }

          // Throttled HUD sync (~12Hz)
          s.hudThrottle += dt;
          if (s.hudThrottle >= 0.08) {
            s.hudThrottle = 0;
            callbacksRef.current.onHudUpdate(buildHudSnapshot());
          }

          // Check Win / Caught
          if (s.police.yOffset <= 86) {
            s.ended = true;
            callbacksRef.current.onGameEnd(false, buildHudSnapshot());
          } else if (s.player.distance >= s.player.targetDistance) {
            s.ended = true;
            s.player.distance = s.player.targetDistance;
            callbacksRef.current.onGameEnd(true, buildHudSnapshot());
          }
        }

        // --- RENDER ---
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          const { width, height } = s;
          const { laneW, roadW, roadX } = getRoadMetrics();
          const playerY = getPlayerY();

          ctx.save();
          if (s.shakeTimer > 0) {
            const intensity = s.shakeTimer * 18;
            ctx.translate((Math.random() - 0.5) * intensity, (Math.random() - 0.5) * intensity);
          }

          // Roadside terrain
          const grassGrad = ctx.createLinearGradient(0, 0, width, 0);
          grassGrad.addColorStop(0, '#0b2919');
          grassGrad.addColorStop(0.25, '#123d24');
          grassGrad.addColorStop(0.5, '#123d24');
          grassGrad.addColorStop(0.75, '#123d24');
          grassGrad.addColorStop(1, '#0b2919');
          ctx.fillStyle = grassGrad;
          ctx.fillRect(0, 0, width, height);

          // Subtle mowing stripes on shoulders
          ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
          for (let y = (s.roadOffset % 100) - 100; y < height; y += 100) {
            ctx.fillRect(0, y, roadX - 10, 50);
            ctx.fillRect(roadX + roadW + 10, y, width - (roadX + roadW + 10), 50);
          }

          // Trees on left and right banks
          for (const prop of s.scenery) {
            const tx =
              prop.side === -1
                ? roadX - 24 - prop.offsetX
                : roadX + roadW + 24 + prop.offsetX;
            if (tx < -40 || tx > width + 40) continue;

            // Shadow
            ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
            ctx.beginPath();
            ctx.arc(tx + 5, prop.y + 6, prop.radius, 0, Math.PI * 2);
            ctx.fill();

            // Canopy
            ctx.fillStyle = prop.shade;
            ctx.beginPath();
            ctx.arc(tx, prop.y, prop.radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(134, 239, 172, 0.14)';
            ctx.beginPath();
            ctx.arc(tx - prop.radius * 0.25, prop.y - prop.radius * 0.25, prop.radius * 0.52, 0, Math.PI * 2);
            ctx.fill();
          }

          // Gravel curbs
          ctx.fillStyle = '#334155';
          ctx.fillRect(roadX - 14, 0, 14, height);
          ctx.fillRect(roadX + roadW, 0, 14, height);

          // Main 3-lane highway asphalt
          const asphaltGrad = ctx.createLinearGradient(roadX, 0, roadX + roadW, 0);
          asphaltGrad.addColorStop(0, '#1e293b');
          asphaltGrad.addColorStop(0.5, '#273449');
          asphaltGrad.addColorStop(1, '#1e293b');
          ctx.fillStyle = asphaltGrad;
          ctx.fillRect(roadX, 0, roadW, height);

          // Subtle target lane guide glow
          ctx.fillStyle = 'rgba(248, 250, 252, 0.03)';
          ctx.fillRect(roadX + s.player.targetLane * laneW, 0, laneW, height);

          // Solid golden yellow edge lines
          ctx.fillStyle = '#facc15';
          ctx.fillRect(roadX + 2, 0, 4, height);
          ctx.fillRect(roadX + roadW - 6, 0, 4, height);

          // Dashed white lane dividers
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
          ctx.lineWidth = 4;
          ctx.setLineDash([36, 64]);
          for (let i = 1; i < 3; i++) {
            const lx = roadX + i * laneW;
            ctx.beginPath();
            ctx.moveTo(lx, s.roadOffset - 100);
            ctx.lineTo(lx, height + 40);
            ctx.stroke();
          }
          ctx.setLineDash([]);

          // Checkered finish line approaching within last 260m
          const remainingM = s.player.targetDistance - s.player.distance;
          if (remainingM < 260) {
            const finishY = playerY - remainingM * 3.1;
            if (finishY > -60 && finishY < height + 60) {
              const sq = 16;
              const cols = Math.ceil(roadW / sq);
              for (let r = 0; r < 2; r++) {
                for (let c = 0; c < cols; c++) {
                  ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
                  ctx.fillRect(roadX + c * sq, finishY + r * sq, Math.min(sq, roadX + roadW - (roadX + c * sq)), sq);
                }
              }
              ctx.fillStyle = '#facc15';
              ctx.font = '800 13px "Outfit", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('GARIS FINIS 5.000 m', roadX + roadW / 2, finishY - 12);
            }
          }

          // Mystery boxes
          for (const box of s.boxes) {
            if (!box.active) continue;
            const bx = roadX + box.lane * laneW + laneW / 2;
            drawMysteryBox(ctx, bx, box.y, nowSec);
          }

          // Speed lines at high velocity
          if (s.player.speed > 135) {
            const alpha = Math.min(0.42, (s.player.speed - 135) / 240);
            ctx.strokeStyle = `rgba(226, 232, 240, ${alpha})`;
            ctx.lineWidth = 2;
            for (let i = 0; i < 6; i++) {
              const sideX = i % 2 === 0 ? roadX + 12 + i * 6 : roadX + roadW - 12 - i * 6;
              const ly = ((nowSec * 900 + i * 170) % (height + 120)) - 80;
              ctx.beginPath();
              ctx.moveTo(sideX, ly);
              ctx.lineTo(sideX, ly + 52);
              ctx.stroke();
            }
          }

          // Player red sports car
          const playerX = roadX + s.player.lane * laneW + laneW / 2;
          drawSportsCar(
            ctx,
            playerX,
            playerY,
            s.player.tilt,
            s.player.speed,
            s.boostTimer,
            s.brakeTimer,
            nowSec
          );

          // Police patrol car
          const policeX = roadX + s.police.lane * laneW + laneW / 2;
          const policeY = playerY + s.police.yOffset;
          const policeTilt = Math.max(-0.16, Math.min(0.16, (s.player.targetLane - s.police.lane) * 0.22));
          drawPoliceCar(ctx, policeX, policeY, policeTilt, nowSec);

          // Particles
          for (const p of s.particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Subtle floating canvas feedback banner
          if (s.banner) {
            const progress = 1 - s.banner.life / s.banner.maxLife;
            const alpha = progress < 0.75 ? 1 : (1 - progress) / 0.25;
            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.font = '700 15px "Outfit", sans-serif';
            const textW = ctx.measureText(s.banner.text).width;
            const bw = textW + 28;
            const bx = width / 2 - bw / 2;
            const by = playerY - 96 - progress * 24;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            drawRoundedRect(ctx, bx, by, bw, 34, 8);
            ctx.fill();
            ctx.strokeStyle = s.banner.color;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = s.banner.color;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(s.banner.text, width / 2, by + 17);
            ctx.restore();
          }

          ctx.restore();
        }

        animId = requestAnimationFrame(step);
      };

      animId = requestAnimationFrame(step);
      return () => cancelAnimationFrame(animId);
    }, []);

    const handleCanvasPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
      if (!isRunningRef.current || stateRef.current.ended) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const p = stateRef.current.player;
      if (clickX < rect.width / 2) {
        if (p.targetLane > 0) {
          p.targetLane -= 1;
          soundEngine.playLaneSwitch();
        }
      } else {
        if (p.targetLane < 2) {
          p.targetLane += 1;
          soundEngine.playLaneSwitch();
        }
      }
    };

    return (
      <div
        ref={containerRef}
        className="relative w-full h-full select-none overflow-hidden bg-slate-950"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          className="block w-full h-full touch-none cursor-pointer"
        />
      </div>
    );
  }
);
