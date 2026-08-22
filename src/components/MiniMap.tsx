import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ZombieInstance } from '../types';

interface MiniMapProps {
  playerPos: THREE.Vector3;
  playerYaw: number;
  zombies: ZombieInstance[];
}

export const MiniMap: React.FC<MiniMapProps> = ({ playerPos, playerYaw, zombies }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const scale = 2.4; // Pixels per world unit

    // Clear background radar circle
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, width / 2 - 4, 0, Math.PI * 2);
    ctx.clip();

    // Dark radar background matching theme
    ctx.fillStyle = 'rgba(10, 10, 10, 0.9)';
    ctx.fillRect(0, 0, width, height);

    // Radar grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(centerX, centerY, (width / 2 - 4) * 0.33, 0, Math.PI * 2);
    ctx.arc(centerX, centerY, (width / 2 - 4) * 0.66, 0, Math.PI * 2);
    ctx.arc(centerX, centerY, width / 2 - 4, 0, Math.PI * 2);
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, height);
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    // Translate to center with player position
    const worldToRadar = (wx: number, wz: number) => {
      const dx = wx - playerPos.x;
      const dz = wz - playerPos.z;
      // Rotate with player yaw
      const rad = playerYaw;
      const rx = dx * Math.cos(rad) - dz * Math.sin(rad);
      const rz = dx * Math.sin(rad) + dz * Math.cos(rad);
      return {
        x: centerX + rx * scale,
        y: centerY + rz * scale,
      };
    };

    // Draw bunker walls
    ctx.strokeStyle = 'rgba(180, 180, 180, 0.35)';
    ctx.lineWidth = 2;

    const drawWallLine = (x1: number, z1: number, x2: number, z2: number) => {
      const p1 = worldToRadar(x1, z1);
      const p2 = worldToRadar(x2, z2);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    };

    // Spawn Room outline
    drawWallLine(-12, -12, 2.25, -12);
    drawWallLine(5.75, -12, 12, -12);
    drawWallLine(-12, 12, -4, 12);
    drawWallLine(4, 12, 12, 12);
    drawWallLine(12, -12, 12, -2);
    drawWallLine(12, 2, 12, 12);
    drawWallLine(-12, -12, -12, -2);
    drawWallLine(-12, 2, -12, 12);
    drawWallLine(-0.75, -2.75, 0.75, -2.75); // Pillar
    drawWallLine(0.75, -2.75, 0.75, -1.25);
    drawWallLine(0.75, -1.25, -0.75, -1.25);
    drawWallLine(-0.75, -1.25, -0.75, -2.75);

    // Courtyard outline
    drawWallLine(-18, 44, -2, 44);
    drawWallLine(2, 44, 18, 44);
    drawWallLine(18, 12, 18, 22);
    drawWallLine(18, 26, 18, 44);
    drawWallLine(-18, 12, -18, 28);
    drawWallLine(-18, 36, -18, 44);
    drawWallLine(12, 12, 18, 12); // SE Sealing Wall
    drawWallLine(-18, 12, -12, 12); // SW Sealing Wall
    drawWallLine(-9, 24, -3, 24); // Sandbag 1
    drawWallLine(5, 32, 11, 32); // Sandbag 2

    // Lab outline
    drawWallLine(-36, 44, -29, 44);
    drawWallLine(-25, 44, -18, 44);
    drawWallLine(-36, 16, -18, 16);
    drawWallLine(-36, 16, -36, 22);
    drawWallLine(-36, 26, -36, 44);

    // Balcony Walls
    drawWallLine(-18, -28, 6, -28);
    drawWallLine(-18, -28, -18, -12);
    drawWallLine(6, -28, 6, -12);
    drawWallLine(-18, -12, 2.25, -12); // Railing

    // Draw Zombies as Red Blips
    for (const z of zombies) {
      const p = worldToRadar(z.position.x, z.position.z);
      // Check if within radar circle
      const distFromCenter = Math.hypot(p.x - centerX, p.y - centerY);
      if (distFromCenter < width / 2 - 8) {
        ctx.fillStyle = z.isDog ? '#ea580c' : '#b91c1c';
        ctx.beginPath();
        ctx.arc(p.x, p.y, z.isDog ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw Player Indicator (White Arrow in Center)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - 6);
    ctx.lineTo(centerX - 4.5, centerY + 5);
    ctx.lineTo(centerX, centerY + 3);
    ctx.lineTo(centerX + 4.5, centerY + 5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Outer border ring
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, width / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();
  }, [playerPos, playerYaw, zombies]);

  return (
    <div className="absolute top-4 left-4 pointer-events-none select-none z-10 flex flex-col items-center">
      <canvas
        ref={canvasRef}
        width={130}
        height={130}
        className="rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.9)] border border-white/15"
      />
      <span className="text-[9px] text-zinc-400 font-mono tracking-[0.2em] uppercase mt-1">
        RADAR // ACTIVE
      </span>
    </div>
  );
};

