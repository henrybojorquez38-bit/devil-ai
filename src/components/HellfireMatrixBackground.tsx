import React, { useEffect, useRef } from 'react';

interface FlameParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  hue: number;
  zone: 'bottom' | 'left' | 'right' | 'ember';
}

export const HellfireMatrixBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let animationFrameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const fontSize = 15;
    let columns = Math.ceil(width / fontSize);
    let drops: number[] = [];
    let speeds: number[] = [];

    const initMatrix = () => {
      columns = Math.ceil(width / fontSize);
      drops = new Array(columns).fill(0).map(() => Math.random() * -60);
      speeds = new Array(columns).fill(0).map(() => 0.45 + Math.random() * 0.75);
    };
    initMatrix();

    // Heavy focus on Matrix numbers + hex/infernal glyphs
    const matrixChars = '012345678901234567890123456789ABCDEF666ΨΩΔ†‡';

    // Hellfire particle pool surrounding the Matrix rain
    const flames: FlameParticle[] = [];
    const maxFlames = 220;

    const spawnFlame = (forceZone?: FlameParticle['zone']): FlameParticle => {
      const r = Math.random();
      const zone: FlameParticle['zone'] =
        forceZone ||
        (r < 0.56 ? 'bottom' : r < 0.74 ? 'left' : r < 0.92 ? 'right' : 'ember');

      let x = 0;
      let y = 0;
      let vx = 0;
      let vy = 0;
      let radius = 18 + Math.random() * 38;
      let maxLife = 45 + Math.random() * 55;
      let hue = Math.random() * 26; // 0 (neon red) -> 26 (hellfire orange)

      if (zone === 'bottom') {
        x = Math.random() * width;
        y = height + 10 + Math.random() * 20;
        vx = (Math.random() - 0.5) * 1.4;
        vy = -(1.8 + Math.random() * 3.4);
        radius = 24 + Math.random() * 48;
      } else if (zone === 'left') {
        x = -10 + Math.random() * 55;
        y = height * (0.15 + Math.random() * 0.85);
        vx = 0.3 + Math.random() * 1.1;
        vy = -(2.0 + Math.random() * 3.2);
        radius = 18 + Math.random() * 36;
      } else if (zone === 'right') {
        x = width + 10 - Math.random() * 55;
        y = height * (0.15 + Math.random() * 0.85);
        vx = -(0.3 + Math.random() * 1.1);
        vy = -(2.0 + Math.random() * 3.2);
        radius = 18 + Math.random() * 36;
      } else {
        // Rising incandescent embers passing through the Matrix rain
        x = Math.random() * width;
        y = height + Math.random() * 30;
        vx = (Math.random() - 0.5) * 1.8;
        vy = -(2.6 + Math.random() * 4.5);
        radius = 1.6 + Math.random() * 3.2;
        maxLife = 80 + Math.random() * 110;
        hue = 8 + Math.random() * 32;
      }

      return { x, y, vx, vy, radius, life: 0, maxLife, hue, zone };
    };

    for (let i = 0; i < maxFlames; i++) {
      const p = spawnFlame();
      p.life = Math.random() * p.maxLife;
      flames.push(p);
    }

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initMatrix();
    };
    window.addEventListener('resize', handleResize);

    // Clear initial frame to deep abyss black-crimson
    ctx.fillStyle = '#050103';
    ctx.fillRect(0, 0, width, height);

    let tick = 0;

    const render = () => {
      tick++;

      // 1. Fade previous frame for neon red Matrix trails
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(7, 1, 4, 0.14)';
      ctx.fillRect(0, 0, width, height);

      // 2. Draw Neon Red Matrix Number Rain
      ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = 'top';

      for (let i = 0; i < columns; i++) {
        const yPos = Math.floor(drops[i]) * fontSize;

        if (yPos > -fontSize && yPos < height + fontSize) {
          const char = matrixChars[Math.floor(Math.random() * matrixChars.length)];
          const xPos = i * fontSize;

          // Bright glowing neon-red/white-hot lead glyph
          const isHotLead = Math.random() > 0.25;
          if (isHotLead) {
            ctx.shadowColor = '#ff002b';
            ctx.shadowBlur = 10;
            ctx.fillStyle = Math.random() > 0.65 ? '#ffd1d9' : '#ff1e42';
          } else {
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#b8001f';
          }

          ctx.fillText(char, xPos, yPos);
        }

        drops[i] += speeds[i];
        if (drops[i] * fontSize > height && Math.random() > 0.972) {
          drops[i] = Math.random() * -18;
          speeds[i] = 0.45 + Math.random() * 0.8;
        }
      }
      ctx.shadowBlur = 0;

      // 3. Surrounding Infernal Hellfire Perimeter & Rising Embers
      ctx.globalCompositeOperation = 'lighter';

      // Subtle roaring infernal bottom & side heat base
      const pulse = 0.85 + Math.sin(tick * 0.06) * 0.15;
      const bottomGrad = ctx.createLinearGradient(0, height, 0, height - 180);
      bottomGrad.addColorStop(0, `rgba(210, 12, 18, ${0.28 * pulse})`);
      bottomGrad.addColorStop(0.45, `rgba(255, 50, 0, ${0.12 * pulse})`);
      bottomGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bottomGrad;
      ctx.fillRect(0, height - 180, width, 180);

      const leftGrad = ctx.createLinearGradient(0, 0, 130, 0);
      leftGrad.addColorStop(0, `rgba(200, 10, 22, ${0.22 * pulse})`);
      leftGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = leftGrad;
      ctx.fillRect(0, 0, 130, height);

      const rightGrad = ctx.createLinearGradient(width, 0, width - 130, 0);
      rightGrad.addColorStop(0, `rgba(200, 10, 22, ${0.22 * pulse})`);
      rightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rightGrad;
      ctx.fillRect(width - 130, 0, 130, height);

      // Update and render volumetric flame tongues & rising hellfire sparks
      for (let i = 0; i < flames.length; i++) {
        const p = flames[i];
        p.life += 1;

        if (p.life >= p.maxLife || p.y < -60) {
          flames[i] = spawnFlame();
          continue;
        }

        // Turbulent upward flicker
        const wave = Math.sin(tick * 0.08 + i) * 0.45;
        p.x += p.vx + wave;
        p.y += p.vy;

        const progress = p.life / p.maxLife;
        const alpha = Math.sin(progress * Math.PI);

        if (p.zone === 'ember') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${p.hue}, 100%, 62%, ${alpha * 0.75})`;
          ctx.fill();
        } else {
          const currentRadius = p.radius * (1 - progress * 0.65);
          if (currentRadius <= 1) continue;

          const grad = ctx.createRadialGradient(
            p.x,
            p.y,
            0,
            p.x,
            p.y,
            currentRadius
          );
          grad.addColorStop(0, `hsla(${p.hue + 14}, 100%, 58%, ${alpha * 0.24})`);
          grad.addColorStop(0.45, `hsla(${p.hue}, 100%, 44%, ${alpha * 0.14})`);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, currentRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalCompositeOperation = 'source-over';
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#050103]">
      {/* Live Matrix Red Rain + Surrounding Hellfire Canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block opacity-90"
        aria-hidden="true"
      />
      {/* Scorching Infernal Rim & Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(8, 2, 5, 0.25) 35%, rgba(65, 0, 12, 0.42) 80%, rgba(160, 14, 0, 0.35) 100%)',
        }}
      />
      {/* Subtle bottom blazing embers glow */}
      <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-red-950/50 via-orange-950/15 to-transparent" />
    </div>
  );
};
