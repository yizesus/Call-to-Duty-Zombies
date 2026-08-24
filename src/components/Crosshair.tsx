import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PlayerStats, WeaponSlot } from '../types';

interface CrosshairProps {
  stats: PlayerStats;
  currentWeaponSlot?: WeaponSlot;
  isTargetInCrosshair?: boolean;
  hitmarker: { active: boolean; isHeadshot: boolean; isKill?: boolean };
}

export const Crosshair: React.FC<CrosshairProps> = ({
  stats,
  currentWeaponSlot,
  isTargetInCrosshair = false,
  hitmarker,
}) => {
  // If player is knifing, suppress crosshair so melee animation is unobscured
  if (stats.isKnifing) {
    return (
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
        {renderHitmarker(hitmarker)}
      </div>
    );
  }

  const weapon = currentWeaponSlot?.weapon;
  const isPap = currentWeaponSlot?.isPackAPunched ?? false;
  const modelType = weapon?.modelType ?? 'pistol';
  const isRaygun = modelType === 'raygun';
  const isWunderwaffe = modelType === 'wonder';
  const isShotgun = modelType === 'shotgun';

  // Base spread in pixels mapped directly from weapon stats
  const weaponSpread = weapon?.spread ?? 0.02;
  const baseSpread = isShotgun
    ? 24
    : Math.max(9, Math.min(26, Math.round(weaponSpread * 600)));
  const papMult = isPap ? 0.80 : 1.0;

  // Stance Spread Multiplier
  let stanceMult = 1.0;
  if (stats.stance === 'prone' || stats.isProne) stanceMult = weapon?.proneRecoilMultiplier ?? 0.40;
  else if (stats.stance === 'crouch' || stats.isCrouching) stanceMult = weapon?.crouchRecoilMultiplier ?? 0.65;
  else if (stats.stance === 'slide' || stats.isSliding) stanceMult = 1.45;
  else if (stats.stance === 'dive' || stats.isDiving) stanceMult = 1.65;

  // Movement speed modifier (0 to 1+)
  const moveSpeed = stats.movementSpeed ?? (stats.isSprinting ? 6.5 : 0);
  const moveMult = 1.0 + Math.min(1.25, (moveSpeed / 6.0) * (stats.isSprinting ? 1.4 : 0.75));

  // In-air / Jump spread modifier
  const airMult = stats.isGrounded === false ? 2.2 : 1.0;

  // Firing recoil bloom spread expansion (0 to 1.8)
  const firingBloom = stats.firingBloom ?? 0;
  const maxBloomMult = weapon?.maxBloomSpread ?? 3.0;
  const bloomPixels = firingBloom * (baseSpread * (maxBloomMult - 1.0) * 0.85);

  // Reloading spread modifier
  const reloadMult = stats.isReloading ? 1.25 : 1.0;

  // Downed state
  const downedMult = stats.isDowned ? 1.3 : 1.0;

  // Calculate final dynamic gap in pixels from center
  const calculatedGap = Math.round(
    (baseSpread * papMult * stanceMult * moveMult * airMult * reloadMult * downedMult) + bloomPixels
  );

  // Aim Down Sights (ADS) State:
  // In Call of Duty Zombies, ADS smoothly hides hipfire bars so iron sights are crystal clear
  const isAiming = stats.isAiming && !stats.isDowned;

  // Red reticle cue when directly aiming at a zombie
  const isRedReticle = isTargetInCrosshair && !stats.isReloading;
  const reticleColorClass = isRedReticle
    ? 'text-red-500'
    : isPap
    ? 'text-purple-300'
    : 'text-white';

  const glowStyle = isRedReticle
    ? 'drop-shadow(0 0 4px rgba(239, 68, 68, 0.95)) drop-shadow(0 1px 2px rgba(0,0,0,0.9))'
    : isPap
    ? 'drop-shadow(0 0 3px rgba(192, 132, 252, 0.8)) drop-shadow(0 1px 2px rgba(0,0,0,0.9))'
    : 'drop-shadow(0 0 2px rgba(0, 0, 0, 0.95))';

  return (
    <div
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-0 h-0 flex items-center justify-center pointer-events-none select-none"
      style={{ filter: glowStyle }}
    >
      {/* 1. ADS Sight Center Indicator (Subtle precision dot locked to exact screen center when aiming) */}
      <AnimatePresence>
        {isAiming && (
          <motion.div
            key="ads-dot"
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 0.95, scale: 1.0 }}
            exit={{ opacity: 0, scale: 0.3 }}
            transition={{ duration: 0.1 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none"
          >
            {/* Center Micro Optic Dot */}
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                isRedReticle
                  ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,1)]'
                  : isPap
                  ? 'bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,1)]'
                  : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]'
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Hipfire Reticle (Visible when not ADS-ing, absolutely centered) */}
      <div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-all duration-75 ease-out ${
          isAiming ? 'opacity-0 scale-50 pointer-events-none' : 'opacity-100 scale-100'
        }`}
        style={{
          width: calculatedGap * 2 + 32,
          height: calculatedGap * 2 + 32,
        }}
      >
        {/* SHOTGUN RETICLE: 4 Corner Brackets + Center Bead */}
        {isShotgun && (
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Top-Left Bracket */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{
                top: `calc(50% - ${calculatedGap + 7}px)`,
                left: `calc(50% - ${calculatedGap + 7}px)`,
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" className={reticleColorClass}>
                <path
                  d="M11 2 C6 2 2 6 2 11"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </div>

            {/* Top-Right Bracket */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{
                top: `calc(50% - ${calculatedGap + 7}px)`,
                right: `calc(50% - ${calculatedGap + 7}px)`,
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" className={reticleColorClass}>
                <path
                  d="M1 2 C6 2 10 6 10 11"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </div>

            {/* Bottom-Left Bracket */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{
                bottom: `calc(50% - ${calculatedGap + 7}px)`,
                left: `calc(50% - ${calculatedGap + 7}px)`,
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" className={reticleColorClass}>
                <path
                  d="M11 10 C6 10 2 6 2 1"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </div>

            {/* Bottom-Right Bracket */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{
                bottom: `calc(50% - ${calculatedGap + 7}px)`,
                right: `calc(50% - ${calculatedGap + 7}px)`,
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" className={reticleColorClass}>
                <path
                  d="M1 10 C6 10 10 6 10 1"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </div>

            {/* Center Bead */}
            <div
              className={`w-1.5 h-1.5 rounded-full transition-colors duration-100 ${
                isRedReticle ? 'bg-red-500' : 'bg-white/90'
              }`}
            />
          </div>
        )}

        {/* RAY GUN RETICLE: Sci-Fi Tri-radar & Plasma Core */}
        {isRaygun && (
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Outer Subtle Targeting Circle */}
            <div
              className="absolute rounded-full border border-dashed transition-all duration-100 ease-out"
              style={{
                width: calculatedGap * 2 + 10,
                height: calculatedGap * 2 + 10,
                borderColor: isRedReticle
                  ? 'rgba(239, 68, 68, 0.65)'
                  : isPap
                  ? 'rgba(244, 63, 94, 0.5)'
                  : 'rgba(34, 197, 94, 0.45)',
              }}
            />

            {/* 3 Radar Ticks (Top, Bottom-Left, Bottom-Right) */}
            {/* Top Tick */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{ top: `calc(50% - ${calculatedGap + 8}px)` }}
            >
              <div
                className={`w-0.5 h-3 rounded-full ${
                  isRedReticle ? 'bg-red-500' : isPap ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
              />
            </div>

            {/* Bottom-Left Tick (Angle 210°) */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{
                top: `calc(50% + ${(calculatedGap + 4) * 0.5}px)`,
                left: `calc(50% - ${(calculatedGap + 4) * 0.866}px)`,
                transform: 'rotate(-30deg)',
              }}
            >
              <div
                className={`w-0.5 h-3 rounded-full ${
                  isRedReticle ? 'bg-red-500' : isPap ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
              />
            </div>

            {/* Bottom-Right Tick (Angle 330°) */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{
                top: `calc(50% + ${(calculatedGap + 4) * 0.5}px)`,
                right: `calc(50% - ${(calculatedGap + 4) * 0.866}px)`,
                transform: 'rotate(30deg)',
              }}
            >
              <div
                className={`w-0.5 h-3 rounded-full ${
                  isRedReticle ? 'bg-red-500' : isPap ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
              />
            </div>

            {/* Pulsing Plasma Core Bead */}
            <div
              className={`w-2 h-2 rounded-full animate-pulse transition-colors duration-100 ${
                isRedReticle
                  ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,1)]'
                  : isPap
                  ? 'bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,1)]'
                  : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]'
              }`}
            />
          </div>
        )}

        {/* WUNDERWAFFE DG-2 RETICLE: Tesla High-Voltage Arc Reticle */}
        {isWunderwaffe && (
          <div className="relative w-full h-full flex items-center justify-center">
            {/* 3 Electric Node Arrows */}
            {/* Top Node */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{ top: `calc(50% - ${calculatedGap + 9}px)` }}
            >
              <div
                className={`w-1 h-3 rounded-xs ${
                  isRedReticle ? 'bg-red-500' : isPap ? 'bg-amber-300' : 'bg-cyan-400'
                }`}
              />
            </div>

            {/* Left Electric Node */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{ left: `calc(50% - ${calculatedGap + 9}px)` }}
            >
              <div
                className={`h-1 w-3 rounded-xs ${
                  isRedReticle ? 'bg-red-500' : isPap ? 'bg-amber-300' : 'bg-cyan-400'
                }`}
              />
            </div>

            {/* Right Electric Node */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{ right: `calc(50% - ${calculatedGap + 9}px)` }}
            >
              <div
                className={`h-1 w-3 rounded-xs ${
                  isRedReticle ? 'bg-red-500' : isPap ? 'bg-amber-300' : 'bg-cyan-400'
                }`}
              />
            </div>

            {/* Bottom Electric Spark Node */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{ bottom: `calc(50% - ${calculatedGap + 9}px)` }}
            >
              <div
                className={`w-1 h-3 rounded-xs ${
                  isRedReticle ? 'bg-red-500' : isPap ? 'bg-amber-300' : 'bg-cyan-400'
                }`}
              />
            </div>

            {/* Center Electric Energy Spark */}
            <div
              className={`w-1.5 h-1.5 rounded-full transition-colors duration-100 ${
                isRedReticle
                  ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,1)]'
                  : isPap
                  ? 'bg-yellow-300 shadow-[0_0_8px_rgba(253,224,71,1)]'
                  : 'bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,1)]'
              }`}
            />
          </div>
        )}

        {/* STANDARD BALLISTIC WEAPONS (M1911, M14, MP40, STG44, Python, Galil, RPD) */}
        {!isShotgun && !isRaygun && !isWunderwaffe && (
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Top Bar */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{ top: `calc(50% - ${calculatedGap + 8}px)` }}
            >
              <div
                className={`w-[1.5px] h-[8px] rounded-[0.5px] transition-colors duration-100 ${
                  isRedReticle ? 'bg-red-500' : 'bg-white/95'
                }`}
              />
            </div>

            {/* Bottom Bar */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{ bottom: `calc(50% - ${calculatedGap + 8}px)` }}
            >
              <div
                className={`w-[1.5px] h-[8px] rounded-[0.5px] transition-colors duration-100 ${
                  isRedReticle ? 'bg-red-500' : 'bg-white/95'
                }`}
              />
            </div>

            {/* Left Bar */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{ left: `calc(50% - ${calculatedGap + 8}px)` }}
            >
              <div
                className={`h-[1.5px] w-[8px] rounded-[0.5px] transition-colors duration-100 ${
                  isRedReticle ? 'bg-red-500' : 'bg-white/95'
                }`}
              />
            </div>

            {/* Right Bar */}
            <div
              className="absolute transition-all duration-75 ease-out"
              style={{ right: `calc(50% - ${calculatedGap + 8}px)` }}
            >
              <div
                className={`h-[1.5px] w-[8px] rounded-[0.5px] transition-colors duration-100 ${
                  isRedReticle ? 'bg-red-500' : 'bg-white/95'
                }`}
              />
            </div>

            {/* Center Micro-Dot */}
            <div
              className={`w-[2px] h-[2px] rounded-full transition-colors duration-100 ${
                isRedReticle
                  ? 'bg-red-500 shadow-[0_0_4px_rgba(239,68,68,1)]'
                  : 'bg-white/90 shadow-[0_0_2px_rgba(0,0,0,0.8)]'
              }`}
            />
          </div>
        )}
      </div>

      {/* 3. Tactical Hitmarker Overlay (Authentic CoD 'X' with Kill / Headshot Feedback) */}
      {renderHitmarker(hitmarker)}
    </div>
  );
};

function renderHitmarker(hitmarker: { active: boolean; isHeadshot: boolean; isKill?: boolean }) {
  if (!hitmarker.active) return null;

  const isKill = hitmarker.isKill;
  const isHeadshot = hitmarker.isHeadshot;

  return (
    <div
      className={`absolute inset-0 flex items-center justify-center pointer-events-none animate-in fade-in zoom-in-75 duration-75 ${
        isKill || isHeadshot
          ? 'text-red-500 scale-125'
          : 'text-white scale-100'
      }`}
      style={{
        filter: isKill || isHeadshot
          ? 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.95)) drop-shadow(0 1px 3px rgba(0,0,0,0.9))'
          : 'drop-shadow(0 0 3px rgba(255, 255, 255, 0.9)) drop-shadow(0 1px 2px rgba(0,0,0,0.9))',
      }}
    >
      {/* 4 Diagonal Ticks forming the iconic CoD Hitmarker X */}
      {/* Top-Left Prong */}
      <div className="absolute w-2 h-0.5 bg-current -translate-x-2.5 -translate-y-2.5 rotate-45 rounded-[0.5px]" />
      {/* Top-Right Prong */}
      <div className="absolute w-2 h-0.5 bg-current translate-x-2.5 -translate-y-2.5 -rotate-45 rounded-[0.5px]" />
      {/* Bottom-Left Prong */}
      <div className="absolute w-2 h-0.5 bg-current -translate-x-2.5 translate-y-2.5 -rotate-45 rounded-[0.5px]" />
      {/* Bottom-Right Prong */}
      <div className="absolute w-2 h-0.5 bg-current translate-x-2.5 translate-y-2.5 rotate-45 rounded-[0.5px]" />

      {/* Fatal Kill Shockwave / Center Ring Indicator */}
      {isKill && (
        <div className="absolute w-3.5 h-3.5 rounded-full border border-red-500/80 animate-ping" />
      )}
    </div>
  );
}
