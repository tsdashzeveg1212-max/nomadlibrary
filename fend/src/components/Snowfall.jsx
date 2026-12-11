import { useEffect, useRef } from "react";

const random = (min, max) => min + Math.random() * (max - min);

// Талст цасыг 1 удаа зурж санах ойд хадгалах (Гүйцэтгэлийг 10x хурдасгана)
function createCrystalSprite(size, pixelRatio) {
  const canvas = document.createElement("canvas");
  const padding = size * 3.5;
  const dim = Math.ceil(padding * 2 * pixelRatio);
  canvas.width = dim;
  canvas.height = dim;

  const ctx = canvas.getContext("2d");
  ctx.scale(pixelRatio, pixelRatio);
  ctx.translate(padding, padding);

  const length = size * 2.6;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
  ctx.shadowColor = "rgba(120, 180, 230, 0.65)"; // Light mode дээр харагдах зөөлөн хүрээ
  ctx.shadowBlur = 3;
  ctx.lineWidth = Math.max(0.7, size * 0.22);
  ctx.lineCap = "round";

  for (let arm = 0; arm < 6; arm += 1) {
    const angle = (Math.PI * 2 * arm) / 6;
    const endX = Math.cos(angle) * length;
    const endY = Math.sin(angle) * length;
    const branchX = Math.cos(angle) * length * 0.6;
    const branchY = Math.sin(angle) * length * 0.6;
    const branchLength = length * 0.34;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(endX, endY);
    ctx.moveTo(branchX, branchY);
    ctx.lineTo(
      branchX - Math.cos(angle - 0.68) * branchLength,
      branchY - Math.sin(angle - 0.68) * branchLength,
    );
    ctx.moveTo(branchX, branchY);
    ctx.lineTo(
      branchX - Math.cos(angle + 0.68) * branchLength,
      branchY - Math.sin(angle + 0.68) * branchLength,
    );
    ctx.stroke();
  }

  return { canvas, offset: padding };
}

// Гэрэлтдэг бөөрөнхий цасыг 1 удаа зурж санах ойд хадгалах
function createGlowSprite(size, pixelRatio) {
  const canvas = document.createElement("canvas");
  const padding = size * 2.5;
  const dim = Math.ceil(padding * 2 * pixelRatio);
  canvas.width = dim;
  canvas.height = dim;

  const ctx = canvas.getContext("2d");
  ctx.scale(pixelRatio, pixelRatio);

  const glow = ctx.createRadialGradient(
    padding - size * 0.2,
    padding - size * 0.2,
    0,
    padding,
    padding,
    size * 2,
  );
  glow.addColorStop(0, "rgba(255, 255, 255, 1)");
  glow.addColorStop(0.45, "rgba(215, 238, 255, 0.85)");
  glow.addColorStop(0.8, "rgba(150, 198, 235, 0.25)");
  glow.addColorStop(1, "rgba(150, 198, 235, 0)");

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(padding, padding, size * 2, 0, Math.PI * 2);
  ctx.fill();

  return { canvas, offset: padding };
}

function createFlake(width, height, sprites) {
  const depth = Math.random();
  const radius = 1 + depth * 2.8;
  const isCrystal = radius > 2.4 && Math.random() > 0.5;

  return {
    x: Math.random() * width,
    y: Math.random() * height,
    radius,
    depth,
    speed: 0.35 + depth * 1.15,
    drift: random(-0.25, 0.25),
    phase: Math.random() * Math.PI * 2,
    spinSpeed: random(-0.0006, 0.0006),
    crystal: isCrystal,
    sprite: isCrystal ? sprites.crystal : sprites.glow,
    scale: radius / 2.5,
    opacity: 0.35 + depth * 0.6,
  };
}

export default function Snowfall() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!canvas || !context || reducedMotion.matches) return undefined;

    let width = 0;
    let height = 0;
    let flakes = [];
    let animationFrame = 0;
    let previousFrame = 0;
    let paused = document.hidden;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      // Зурагнуудыг ганц удаа бэлтгэх
      const sprites = {
        crystal: createCrystalSprite(3.2, pixelRatio),
        glow: createGlowSprite(2.5, pixelRatio),
      };

      const count = width < 650 ? 32 : width < 1000 ? 48 : 65;
      flakes = Array.from({ length: count }, () =>
        createFlake(width, height, sprites),
      );
    };

    const render = (time) => {
      animationFrame = 0;
      if (paused) return;

      // ~40 FPS хязгаарлалт (илүү зөөлөн харагдахын зэрэгцээ процессор халаахгүй)
      if (time - previousFrame < 24) {
        animationFrame = window.requestAnimationFrame(render);
        return;
      }
      previousFrame = time;

      context.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        const sway = Math.sin(time * 0.0008 + flake.phase) * 0.5;
        flake.y += flake.speed;
        flake.x += flake.drift + sway * flake.depth;

        if (flake.y > height + 16) {
          flake.y = -16;
          flake.x = Math.random() * width;
        }
        if (flake.x < -16) flake.x = width + 16;
        if (flake.x > width + 16) flake.x = -16;

        const shimmer = 0.85 + Math.sin(time * 0.0015 + flake.phase) * 0.15;
        const { canvas: spriteCanvas, offset } = flake.sprite;
        const drawSize = offset * 2 * flake.scale;
        const drawOffset = offset * flake.scale;

        context.save();
        context.globalAlpha = flake.opacity * shimmer;
        context.translate(flake.x, flake.y);

        if (flake.crystal) {
          context.rotate(flake.phase + time * flake.spinSpeed);
        }

        context.drawImage(
          spriteCanvas,
          -drawOffset,
          -drawOffset,
          drawSize,
          drawSize,
        );
        context.restore();
      }

      animationFrame = window.requestAnimationFrame(render);
    };

    const start = () => {
      if (!paused && !animationFrame) {
        animationFrame = window.requestAnimationFrame(render);
      }
    };

    const onVisibilityChange = () => {
      paused = document.hidden;
      if (paused) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      } else {
        previousFrame = performance.now();
        start();
      }
    };

    resize();
    start();

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="snowfall"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 9999,
      }}
      aria-hidden="true"
    />
  );
}
