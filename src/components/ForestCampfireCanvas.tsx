import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  maxAlpha: number;
  life: number;
  maxLife: number;
  color: string;
}

export const ForestCampfireCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Campfire position (bottom center-right area as seen in BO3 menu)
    const getCampfirePos = () => ({
      x: width * 0.38,
      y: height * 0.82,
    });

    // Particle pool
    const particles: Particle[] = [];
    const maxParticles = 90;

    const spawnParticle = (): Particle => {
      const camp = getCampfirePos();
      const spread = 26;
      return {
        x: camp.x + (Math.random() - 0.5) * spread,
        y: camp.y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.4) * 0.8 + 0.3, // drift right-up with wind
        vy: -(Math.random() * 2.2 + 1.2),
        size: Math.random() * 3.5 + 1.2,
        alpha: 0,
        maxAlpha: Math.random() * 0.8 + 0.2,
        life: 0,
        maxLife: Math.random() * 120 + 80,
        color: Math.random() > 0.3 ? '#ff7a00' : Math.random() > 0.5 ? '#ffb703' : '#fb8500',
      };
    };

    // Pre-populate particles
    for (let i = 0; i < maxParticles; i++) {
      const p = spawnParticle();
      p.life = Math.random() * p.maxLife;
      p.y -= Math.random() * (height * 0.5);
      particles.push(p);
    }

    // Fog layers
    const fogBlobs = Array.from({ length: 8 }).map((_, i) => ({
      x: Math.random() * width,
      y: height * (0.4 + (i / 8) * 0.5),
      radius: Math.random() * 300 + 200,
      speed: (Math.random() * 0.3 + 0.1) * (i % 2 === 0 ? 1 : -1),
      alpha: Math.random() * 0.08 + 0.04,
    }));

    // Glowing zombie eyes in forest
    const zombieEyes = [
      { xRatio: 0.18, yRatio: 0.48, blinkTimer: 0, color: '#38bdf8' },
      { xRatio: 0.41, yRatio: 0.42, blinkTimer: 120, color: '#38bdf8' },
      { xRatio: 0.58, yRatio: 0.38, blinkTimer: 60, color: '#38bdf8' },
      { xRatio: 0.78, yRatio: 0.44, blinkTimer: 190, color: '#f59e0b' },
    ];

    let time = 0;

    const render = () => {
      time += 0.02;
      const camp = getCampfirePos();

      // Clear dark blue night sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#020617'); // deep slate midnight
      skyGrad.addColorStop(0.35, '#071529');
      skyGrad.addColorStop(0.65, '#0c1f38'); // blue moonlight horizon
      skyGrad.addColorStop(1, '#050b14');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Moonlight rays from top right
      ctx.save();
      const moonGrad = ctx.createRadialGradient(width * 0.75, height * 0.1, 10, width * 0.75, height * 0.1, width * 0.7);
      moonGrad.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
      moonGrad.addColorStop(0.5, 'rgba(30, 58, 138, 0.08)');
      moonGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = moonGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // Distant Forest Layer (Silhouettes)
      ctx.fillStyle = '#050c18';
      const treeCount = Math.ceil(width / 50);
      for (let i = 0; i <= treeCount; i++) {
        const tx = i * 55;
        const th = height * 0.65 + Math.sin(i * 123) * 60;
        ctx.beginPath();
        ctx.moveTo(tx - 18, height * 0.75);
        ctx.lineTo(tx, height * 0.75 - th);
        ctx.lineTo(tx + 18, height * 0.75);
        ctx.fill();
      }

      // Midground Forest Layer (Dark pines)
      ctx.fillStyle = '#030712';
      for (let i = 0; i <= treeCount; i += 2) {
        const tx = i * 65 + 20;
        const th = height * 0.78 + Math.cos(i * 321) * 70;
        ctx.beginPath();
        ctx.moveTo(tx - 26, height * 0.85);
        ctx.lineTo(tx, height * 0.85 - th);
        ctx.lineTo(tx + 26, height * 0.85);
        ctx.fill();

        // Pine branches
        for (let b = 1; b <= 4; b++) {
          const by = height * 0.85 - th + (th / 4) * b;
          const bw = 18 + b * 9;
          ctx.beginPath();
          ctx.moveTo(tx - bw, by + 15);
          ctx.lineTo(tx, by);
          ctx.lineTo(tx + bw, by + 15);
          ctx.fill();
        }
      }

      // Glowing zombie eyes in distance
      zombieEyes.forEach((eye) => {
        eye.blinkTimer++;
        const isBlinking = eye.blinkTimer % 240 > 230;
        if (isBlinking) return;

        const ex = width * eye.xRatio;
        const ey = height * eye.yRatio;
        const eyeGlow = ctx.createRadialGradient(ex, ey, 1, ex, ey, 10);
        eyeGlow.addColorStop(0, eye.color);
        eyeGlow.addColorStop(0.5, 'rgba(56, 189, 248, 0.4)');
        eyeGlow.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = eyeGlow;
        ctx.beginPath();
        ctx.arc(ex - 4, ey, 2.5, 0, Math.PI * 2);
        ctx.arc(ex + 4, ey, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Drifting Misty Fog
      fogBlobs.forEach((fog) => {
        fog.x += fog.speed;
        if (fog.x < -fog.radius) fog.x = width + fog.radius;
        if (fog.x > width + fog.radius) fog.x = -fog.radius;

        const fogGrad = ctx.createRadialGradient(fog.x, fog.y, 10, fog.x, fog.y, fog.radius);
        fogGrad.addColorStop(0, `rgba(186, 230, 253, ${fog.alpha * (0.8 + Math.sin(time + fog.x) * 0.2)})`);
        fogGrad.addColorStop(0.6, `rgba(30, 58, 138, ${fog.alpha * 0.4})`);
        fogGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fogGrad;
        ctx.beginPath();
        ctx.arc(fog.x, fog.y, fog.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // Ground silhouette / Forest Hill
      ctx.fillStyle = '#020408';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.76);
      ctx.quadraticCurveTo(width * 0.35, height * 0.72, width * 0.6, height * 0.78);
      ctx.quadraticCurveTo(width * 0.85, height * 0.82, width, height * 0.75);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Campfire Flickering Radiant Light
      const flicker = Math.sin(time * 12) * 0.08 + Math.cos(time * 25) * 0.04 + 1.0;
      const fireRadius = (width * 0.28) * flicker;

      const fireGlow = ctx.createRadialGradient(camp.x, camp.y - 10, 5, camp.x, camp.y - 10, fireRadius);
      fireGlow.addColorStop(0, 'rgba(255, 183, 3, 0.45)');
      fireGlow.addColorStop(0.2, 'rgba(249, 115, 22, 0.28)');
      fireGlow.addColorStop(0.5, 'rgba(220, 38, 38, 0.12)');
      fireGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fireGlow;
      ctx.beginPath();
      ctx.arc(camp.x, camp.y - 10, fireRadius, 0, Math.PI * 2);
      ctx.fill();

      // Campfire logs silhouette & Core flames
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.ellipse(camp.x, camp.y + 4, 32, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fiery inner core
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let f = 0; f < 3; f++) {
        const fx = camp.x + (Math.random() - 0.5) * 12;
        const fy = camp.y - 10 - Math.random() * 25;
        const fSize = 14 + Math.random() * 10;
        const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, fSize);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.3, '#fde047');
        fg.addColorStop(0.7, '#ea580c');
        fg.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, fSize, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Survivor silhouette resting by fire (BO3 style)
      ctx.fillStyle = '#02040a';
      ctx.beginPath();
      // Body leaning forward
      ctx.ellipse(camp.x + 85, camp.y - 30, 24, 42, -Math.PI / 10, 0, Math.PI * 2);
      // Head
      ctx.arc(camp.x + 80, camp.y - 72, 12, 0, Math.PI * 2);
      // Arm holding twig towards fire
      ctx.moveTo(camp.x + 75, camp.y - 35);
      ctx.lineTo(camp.x + 20, camp.y - 5);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#02040a';
      ctx.stroke();
      ctx.fill();

      // Survivor rim highlight from fire
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(camp.x + 76, camp.y - 72, 12, Math.PI * 0.7, Math.PI * 1.3);
      ctx.stroke();

      // Floating Embers / Sparks Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life++;
        p.x += p.vx + Math.sin(time + p.y * 0.02) * 0.4;
        p.y += p.vy;

        // Fade in and out
        if (p.life < 20) {
          p.alpha = (p.life / 20) * p.maxAlpha;
        } else if (p.life > p.maxLife - 30) {
          p.alpha = ((p.maxLife - p.life) / 30) * p.maxAlpha;
        } else {
          p.alpha = p.maxAlpha;
        }

        if (p.life >= p.maxLife || p.y < -20) {
          particles[i] = spawnParticle();
          continue;
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Vignette effect around edges
      const vigGrad = ctx.createRadialGradient(width / 2, height / 2, width * 0.35, width / 2, height / 2, width * 0.75);
      vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
      vigGrad.addColorStop(1, 'rgba(0,0,0,0.75)');
      ctx.fillStyle = vigGrad;
      ctx.fillRect(0, 0, width, height);

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-0" />;
};
