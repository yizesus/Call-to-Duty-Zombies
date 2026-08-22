import React, { useRef } from 'react';
import { Crosshair, RotateCcw, Hand, Scissors, ArrowUp, Bomb, ChevronDown, MoveDown } from 'lucide-react';

interface MobileControlsProps {
  onMove: (dx: number, dy: number) => void;
  onLook: (dx: number, dy: number) => void;
  onFireDown: () => void;
  onFireUp: () => void;
  onAdsToggle: () => void;
  onReload: () => void;
  onInteract: () => void;
  onKnife: () => void;
  onJump: () => void;
  onGrenade: () => void;
  onCrouch?: () => void;
  onProne?: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  onMove,
  onLook,
  onFireDown,
  onFireUp,
  onAdsToggle,
  onReload,
  onInteract,
  onKnife,
  onJump,
  onGrenade,
  onCrouch,
  onProne,
}) => {
  const joystickRef = useRef<HTMLDivElement>(null);
  const lookAreaRef = useRef<HTMLDivElement>(null);
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);
  const lookTouchStartPos = useRef<{ x: number; y: number } | null>(null);

  const handleJoystickStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartPos.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleJoystickMove = (e: React.TouchEvent) => {
    if (!touchStartPos.current) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartPos.current.x;
    const dy = touch.clientY - touchStartPos.current.y;
    const maxRadius = 45;
    const normX = Math.max(-1, Math.min(1, dx / maxRadius));
    const normY = Math.max(-1, Math.min(1, dy / maxRadius));
    onMove(normX, normY);
  };

  const handleJoystickEnd = () => {
    touchStartPos.current = null;
    onMove(0, 0);
  };

  const handleLookStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    lookTouchStartPos.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleLookMove = (e: React.TouchEvent) => {
    if (!lookTouchStartPos.current) return;
    const touch = e.touches[0];
    const dx = touch.clientX - lookTouchStartPos.current.x;
    const dy = touch.clientY - lookTouchStartPos.current.y;
    onLook(dx * 1.5, dy * 1.5);
    lookTouchStartPos.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleLookEnd = () => {
    lookTouchStartPos.current = null;
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-20 md:hidden flex justify-between select-none p-4">
      {/* Left Virtual Joystick Area */}
      <div
        ref={joystickRef}
        onTouchStart={handleJoystickStart}
        onTouchMove={handleJoystickMove}
        onTouchEnd={handleJoystickEnd}
        className="pointer-events-auto w-36 h-36 rounded-full bg-zinc-900/40 border border-white/20 flex items-center justify-center self-end mb-16 backdrop-blur-xs"
      >
        <div className="w-12 h-12 rounded-full bg-white/40 shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
      </div>

      {/* Right Touch Look Area & Action Buttons */}
      <div
        ref={lookAreaRef}
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        className="pointer-events-auto w-1/2 h-full flex flex-col justify-end items-end gap-3 pb-8 pr-2"
      >
        <div className="flex gap-2 mb-2">
          {/* Prone Button */}
          {onProne && (
            <button
              onClick={onProne}
              className="w-10 h-10 rounded-full bg-zinc-900/90 border border-zinc-600 flex items-center justify-center text-zinc-300 active:scale-95 shadow-md text-xs font-bold"
              title="Prone"
            >
              <MoveDown className="w-4 h-4" />
            </button>
          )}

          {/* Crouch / Slide Button */}
          {onCrouch && (
            <button
              onClick={onCrouch}
              className="w-11 h-11 rounded-full bg-zinc-800/90 border border-cyan-500/60 flex items-center justify-center text-cyan-300 active:scale-95 shadow-md"
              title="Crouch / Slide"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          )}

          {/* Grenade Button */}
          <button
            onClick={onGrenade}
            className="w-11 h-11 rounded-full bg-emerald-950/80 border border-emerald-500/80 flex items-center justify-center text-emerald-300 active:scale-95 shadow-md"
          >
            <Bomb className="w-5 h-5" />
          </button>

          {/* Jump Button */}
          <button
            onClick={onJump}
            className="w-11 h-11 rounded-full bg-zinc-800/80 border border-zinc-500/80 flex items-center justify-center text-white active:scale-95 shadow-md"
          >
            <ArrowUp className="w-5 h-5" />
          </button>

          {/* Knife Button */}
          <button
            onClick={onKnife}
            className="w-11 h-11 rounded-full bg-zinc-800/80 border border-zinc-500/80 flex items-center justify-center text-white active:scale-95 shadow-md"
          >
            <Scissors className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-3 items-center">
          {/* Reload Button */}
          <button
            onClick={onReload}
            className="w-12 h-12 rounded-full bg-zinc-900/80 border border-zinc-500/80 flex items-center justify-center text-white active:scale-95 shadow-md"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          {/* Interact / Buy / Repair Button */}
          <button
            onClick={onInteract}
            className="w-14 h-14 rounded-full bg-amber-600/90 border border-amber-300 flex items-center justify-center text-white active:scale-95 shadow-lg font-bold text-xs"
          >
            <Hand className="w-6 h-6" />
          </button>

          {/* ADS Aim Button */}
          <button
            onClick={onAdsToggle}
            className="w-12 h-12 rounded-full bg-zinc-900/80 border border-cyan-500 flex items-center justify-center text-cyan-400 active:scale-95 shadow-md"
          >
            <Crosshair className="w-6 h-6" />
          </button>
        </div>

        {/* Primary Fire Trigger */}
        <button
          onTouchStart={onFireDown}
          onTouchEnd={onFireUp}
          className="w-20 h-20 rounded-full bg-red-600/90 border-2 border-white flex items-center justify-center text-white font-black text-sm tracking-wider active:scale-95 shadow-[0_0_20px_rgba(220,38,38,0.8)] mt-2"
        >
          FIRE
        </button>
      </div>
    </div>
  );
};
