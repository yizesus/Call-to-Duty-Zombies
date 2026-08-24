import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PerkId, PlayerStats, PointNotification, PowerUpType, WeaponSlot } from '../types';
import { PERKS_CATALOG } from '../game/perksData';
import { Shield, Zap, Crosshair as CrosshairIcon, HeartPulse, Activity, Flame, User } from 'lucide-react';
import { Crosshair } from './Crosshair';

interface HUDProps {
  round: number;
  stats: PlayerStats;
  currentWeaponSlot?: WeaponSlot;
  interactPrompt: string | null;
  pointNotifications: PointNotification[];
  hitmarker: { active: boolean; isHeadshot: boolean; isKill?: boolean };
  nukeFlash: boolean;
  activePowerUps: Record<PowerUpType, number>;
  isDogRound: boolean;
  powerOn: boolean;
  ownedPerks?: PerkId[];
  isTargetInCrosshair?: boolean;
}

const PERK_ICONS: Record<PerkId, any> = {
  juggernog: Shield,
  speedcola: Zap,
  doubletap: CrosshairIcon,
  quickrevive: HeartPulse,
  staminup: Activity,
  phdflopper: Flame,
};

const TallyMarks = ({ round }: { round: number }) => {
  const c = "#b91c1c"; // text-red-700
  
  const getLines = () => {
    const lines = [];
    if (round >= 1) {
      lines.push(<path key="1a" d="M22,5 Q25,50 18,95" stroke={c} strokeWidth="8" strokeLinecap="square" fill="none" />);
      lines.push(<path key="1b" d="M20,10 Q22,50 16,85" stroke={c} strokeWidth="4" strokeLinecap="round" fill="none" />);
      lines.push(<path key="1c" d="M24,15 Q26,50 20,80" stroke={c} strokeWidth="3" strokeLinecap="round" fill="none" />);
    }
    if (round >= 2) {
      lines.push(<path key="2a" d="M42,8 Q40,50 45,92" stroke={c} strokeWidth="8" strokeLinecap="square" fill="none" />);
      lines.push(<path key="2b" d="M40,12 Q38,50 43,88" stroke={c} strokeWidth="4" strokeLinecap="round" fill="none" />);
    }
    if (round >= 3) {
      lines.push(<path key="3a" d="M62,6 Q65,45 60,94" stroke={c} strokeWidth="8" strokeLinecap="square" fill="none" />);
      lines.push(<path key="3b" d="M64,10 Q67,45 62,90" stroke={c} strokeWidth="5" strokeLinecap="round" fill="none" />);
    }
    if (round >= 4) {
      lines.push(<path key="4a" d="M82,12 Q80,55 85,90" stroke={c} strokeWidth="8" strokeLinecap="square" fill="none" />);
      lines.push(<path key="4b" d="M80,16 Q78,55 83,86" stroke={c} strokeWidth="4" strokeLinecap="round" fill="none" />);
    }
    if (round === 5) {
      lines.push(<path key="5a" d="M5,75 Q45,55 100,40" stroke={c} strokeWidth="10" strokeLinecap="square" fill="none" />);
      lines.push(<path key="5b" d="M8,70 Q45,50 97,35" stroke={c} strokeWidth="5" strokeLinecap="round" fill="none" />);
      lines.push(<path key="5c" d="M2,80 Q45,60 95,45" stroke={c} strokeWidth="3" strokeLinecap="round" fill="none" />);
    }
    return lines;
  };

  return (
    <svg width="52" height="52" viewBox="0 0 105 100" style={{ filter: 'drop-shadow(0px 0px 8px rgba(185,28,28,0.85))' }} className="shrink-0">
      {getLines()}
    </svg>
  );
};

export const HUD: React.FC<HUDProps> = ({
  round,
  stats,
  currentWeaponSlot,
  interactPrompt,
  pointNotifications,
  hitmarker,
  nukeFlash,
  activePowerUps,
  isDogRound,
  powerOn,
  ownedPerks,
  isTargetInCrosshair,
}) => {
  // Blood vignette intensity based on missing health
  const healthPercent = Math.max(0, stats.health / stats.maxHealth);
  const bloodOpacity = Math.max(0, (1 - healthPercent) * 0.9);

  // Format interactive prompt to highlight keycaps like [F], [G], [V]
  const renderFormattedPrompt = (text: string) => {
    const parts = text.split(/(\[[A-Z0-9\s]+\])/g);
    return parts.map((part, idx) => {
      if (part.startsWith('[') && part.endsWith(']')) {
        const key = part.slice(1, -1);
        return (
          <span key={idx} className="mx-1 px-2 py-0.5 bg-white text-black font-bold text-xs rounded-xs shadow-sm">
            {key}
          </span>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  // Bullet capacity indicator pips (up to 12 visible ticks)
  const maxPips = 12;
  const currentMag = currentWeaponSlot ? currentWeaponSlot.currentMag : 0;
  const magCapacity = currentWeaponSlot ? currentWeaponSlot.weapon.magazineSize : 1;
  const filledPips = Math.round((currentMag / magCapacity) * maxPips);

  return (
    <div className="pointer-events-none absolute inset-0 select-none overflow-hidden text-white" style={{ fontFamily: '"Teko", sans-serif' }}>
      <AnimatePresence>
        {nukeFlash && (
          <motion.div
            key="nuke-flash"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="absolute inset-0 z-50 bg-white"
          />
        )}
      </AnimatePresence>

      {stats.isDowned && (stats.downedTimer ?? 0) > 0 && (
        <div className="absolute top-8 sm:top-12 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center pointer-events-none">
          <div className="bg-black/85 backdrop-blur-md px-6 py-3 border border-red-500/50 rounded shadow-[0_0_30px_rgba(239,68,68,0.4)] flex flex-col items-center">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
              <div className="text-xl sm:text-2xl font-black tracking-[0.25em] text-red-500 uppercase">
                LAST STAND // DOWNED
              </div>
            </div>
            <div className="flex items-center gap-3 mt-1">
              <div className="text-3xl sm:text-4xl font-bold font-mono text-cyan-300">
                {Math.ceil(stats.downedTimer ?? 0)}s
              </div>
              <div className="flex flex-col text-left">
                <span className="text-[11px] font-black tracking-[0.2em] text-cyan-400 uppercase">
                  QUICK REVIVE ACTIVE
                </span>
                <span className="text-[10px] tracking-wider text-zinc-400 uppercase">
                  M1911 EQUIPPED • REVIVING SHORTLY
                </span>
              </div>
            </div>
            {/* Progress bar */}
            <div className="w-56 h-1.5 bg-zinc-800 rounded-full mt-2 overflow-hidden border border-zinc-700">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-100 ease-linear"
                style={{ width: `${Math.max(0, Math.min(100, (1 - (stats.downedTimer ?? 0) / 15) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 1. Blood Screen Overlay (Low Health Damage Vignette) */}
      <div
        className="absolute inset-0 transition-opacity duration-300 pointer-events-none z-10"
        style={{
          opacity: bloodOpacity,
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 35%, rgba(153,27,27,0.7) 80%, rgba(69,10,10,0.95) 100%)',
          boxShadow: stats.health < 40 ? 'inset 0 0 120px rgba(220,38,38,0.85)' : 'none',
        }}
      />

      {/* 2. Top-Left: Removed (Moved to Bottom-Left for BO3 Style) */}

      {/* 3. Top-Right: Tactical Objective Widget (Professional Polish) */}
      <div className="absolute top-8 sm:top-12 right-8 sm:right-12 z-20 text-right flex flex-col items-end">
        <div className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-1.5 ">
          OBJECTIVE
        </div>
        <div
          className={`text-sm font-medium border-r-2 ${
            powerOn ? 'border-emerald-500 text-emerald-400' : 'border-yellow-500 text-zinc-200'
          } pr-3 tracking-wide`}
        >
          {powerOn ? 'Power Grid Operational' : 'Power remains offline'}
        </div>
        <div className="text-[11px] text-zinc-400 mt-1 pr-3 ">
          {powerOn
            ? 'Pack-a-Punch & Perk Stations active'
            : 'Locate generator switch in Block C Lab'}
        </div>
      </div>

      {/* 4. Center Reticle & Dynamic Crosshair */}
      <Crosshair
        stats={stats}
        currentWeaponSlot={currentWeaponSlot}
        isTargetInCrosshair={isTargetInCrosshair}
        hitmarker={hitmarker}
      />

      {/* 5. Center-Bottom: Interactive Prompt Box (Professional Polish Style) */}
      {interactPrompt && (
        <div className="absolute bottom-1/3 left-1/2 -translate-x-1/2 z-30 text-center animate-fade-in">
          <div className="bg-black/75 backdrop-blur-md px-5 py-2.5 border border-white/15 rounded-sm shadow-[0_8px_32px_rgba(0,0,0,0.9)]">
            <div className="text-[9px] uppercase tracking-widest text-zinc-400 mb-0.5 font-semibold">
              Interactive
            </div>
            <div className="text-xs sm:text-sm font-medium text-zinc-100 flex items-center justify-center flex-wrap">
              {renderFormattedPrompt(interactPrompt)}
            </div>
          </div>
        </div>
      )}

      {/* 6. Bottom-Left: BO3 Style (Character, Score, Round, Perks) */}
      <div className="absolute bottom-16 sm:bottom-20 left-6 sm:left-8 z-20 flex flex-col gap-1.5">
        {/* Score & Character Portrait Row */}
        <div className="flex items-end gap-3 mb-1">
          {/* Character Portrait Placeholder */}
          <div className="w-10 h-10 bg-black/60 border border-white/30 rounded-sm shadow-md flex items-center justify-center overflow-hidden relative">
            <User className="w-6 h-6 text-white/50" />
            {/* Health Overlay Effect on Portrait */}
            <div 
              className="absolute inset-0 bg-red-600/30 transition-opacity duration-300" 
              style={{ opacity: 1 - Math.max(0, stats.health / stats.maxHealth) }}
            />
          </div>
          
          <div className="relative mb-1">
            <div className="flex flex-col">
              <div className="text-2xl sm:text-3xl font-semibold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] tracking-wide leading-none">
                {stats.points.toLocaleString()}
              </div>
              
              {/* Health Bar */}
              <div className="w-28 h-1 bg-black/80 border border-white/20 mt-1.5 rounded-full overflow-hidden shadow-sm relative">
                <div 
                  className="absolute inset-y-0 left-0 bg-red-600 transition-all duration-300 shadow-[0_0_8px_rgba(220,38,38,0.8)]"
                  style={{ width: `${Math.max(0, (stats.health / stats.maxHealth) * 100)}%` }}
                />
              </div>
            </div>
            
            {/* Floating Point Gains */}
            <div className="absolute -top-8 left-[4.5rem] w-48 h-20 pointer-events-none z-30">
              <AnimatePresence initial={false}>
              {pointNotifications.map((notif, index) => {
                const isPhd = notif.type === 'phd_flopper';
                const isHeadshot = notif.type === 'headshot_kill';
                const isKnife = notif.type === 'knife_kill';
                const isHit = notif.type === 'hit';
                return (
                  <motion.div
                    key={notif.id}
                    initial={{ opacity: 0, y: 8, x: 0, scale: 0.65 }}
                    animate={{
                      opacity: 1,
                      y: -18 - index * 4,
                      x: notif.id % 2 === 0 ? 0 : 12,
                      scale: 1.05,
                    }}
                    exit={{ opacity: 0, y: -42, scale: 1.2 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    style={{ top: `${index * 13}px` }}
                    className={`absolute left-0 font-mono font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] whitespace-nowrap flex items-center gap-1.5 ${
                      isPhd
                        ? 'text-fuchsia-400 text-sm sm:text-base font-black drop-shadow-[0_0_10px_rgba(217,70,239,0.8)]'
                        : isHeadshot
                        ? 'text-amber-300 text-sm sm:text-base font-extrabold'
                        : isKnife
                        ? 'text-amber-400 text-xs sm:text-sm font-bold'
                        : isHit
                        ? 'text-yellow-200/90 text-xs'
                        : 'text-yellow-300 text-xs sm:text-sm'
                    }`}
                  >
                    <span>+{notif.amount}</span>
                    {isPhd && (
                      <span className="text-[10px] tracking-wider uppercase px-1.5 py-0.2 rounded-xs bg-fuchsia-950/80 border border-fuchsia-400/50 text-fuchsia-300">
                        PHD BLAST
                      </span>
                    )}
                    {isHeadshot && (
                      <span className="text-[10px] tracking-wider uppercase bg-amber-500/25">
                      </span>
                    )}
                    {isKnife && (
                      <span className="text-[10px] tracking-wider uppercase bg-amber-500/25">
                      </span>
                    )}
                  </motion.div>
                );
              })}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Round Counter & Perks Row */}
        <div className="relative top-4 sm:top-5 flex items-center gap-3">
          <div className="flex items-center justify-center min-w-10 text-center h-9 sm:h-10 relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={round}
                initial={{ opacity: 0, scale: 1.8, filter: 'brightness(3) blur(6px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'brightness(1) blur(0px)' }}
                exit={{ opacity: 0, scale: 0.8, filter: 'blur(4px)' }}
                transition={{ duration: 0.8, ease: 'easeInOut' }}
                className="flex items-center justify-center"
              >
                {round <= 5 && !isDogRound ? (
                  <TallyMarks round={round} />
                ) : (
                  <div
                    className="text-[44px] sm:text-[52px] font-bold text-red-600 leading-none drop-shadow-[0_2px_6px_rgba(220,38,38,0.85)] select-none"
                    style={{ fontFamily: '"Road Rage", cursive' }}
                  >
                    {round}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex gap-1.5 items-center">
            {Array.from(PERKS_CATALOG ? Object.values(PERKS_CATALOG) : []).map((perk) => {
              const hasPerk = stats && ((ownedPerks && ownedPerks.includes(perk.id)) || (window as any).__playerPerks?.has(perk.id));
              if (!hasPerk) return null; // BO3 only shows perks you actually have
              const Icon = PERK_ICONS[perk.id as PerkId] || Shield;
              return (
                <div
                  key={perk.id}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-md border-2 flex items-center justify-center shadow-[0_0_10px_rgba(255,255,255,0.3)] animate-fade-in"
                  style={{
                    backgroundColor: perk.color,
                    borderColor: '#ffffff',
                  }}
                  title={perk.name}
                >
                  <Icon className="w-4 h-4 text-white" />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 7. Active Power-Ups (Center Bottom Row) */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        {activePowerUps.insta_kill > 0 && (
          <div className="bg-red-950/90 border border-red-500/80 text-red-300 px-3 py-1 rounded-sm text-[10px] sm:text-xs font-bold shadow-[0_0_14px_rgba(239,68,68,0.5)] flex items-center gap-2">
            <span>💀 INSTA-KILL</span>
            <span className="text-white">{Math.ceil(activePowerUps.insta_kill)}s</span>
          </div>
        )}
        {activePowerUps.double_points > 0 && (
          <div className="bg-amber-950/90 border border-amber-500/80 text-amber-300 px-3 py-1 rounded-sm text-[10px] sm:text-xs font-bold shadow-[0_0_14px_rgba(245,158,11,0.5)] flex items-center gap-2">
            <span>2️⃣ DOUBLE ESSENCE</span>
            <span className="text-white">{Math.ceil(activePowerUps.double_points)}s</span>
          </div>
        )}
        {activePowerUps.fire_sale > 0 && (
          <div className="bg-blue-950/90 border border-blue-500/80 text-blue-300 px-3 py-1 rounded-sm text-[10px] sm:text-xs font-bold shadow-[0_0_14px_rgba(59,130,246,0.5)] flex items-center gap-2">
            <span>🔥 FIRE SALE (10)</span>
            <span className="text-white">{Math.ceil(activePowerUps.fire_sale)}s</span>
          </div>
        )}
      </div>

      {/* 8. Bottom-Right: Weapon Arsenal (Ammo On Left, Grenades On Right, Above Weapon Name) */}
      {currentWeaponSlot && (
        <div className="absolute bottom-6 sm:bottom-8 right-6 sm:right-8 z-20 flex flex-col items-end gap-1.5">
          {/* Status Badges: Reloading / Stance */}
          <div className="flex justify-end items-center gap-1.5 w-full">
            {stats.isReloading && (
              <span className="text-[10px] sm:text-xs font-black tracking-widest px-2 py-0.5 rounded-xs border uppercase shadow-md animate-pulse border-amber-500/60 bg-amber-950/80 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.4)]">
                RELOADING...
              </span>
            )}
            {stats.stance && stats.stance !== 'stand' && (
              <span className={`text-[10px] sm:text-xs font-black tracking-widest px-2 py-0.5 rounded-xs border uppercase shadow-md animate-pulse ${
                stats.stance === 'dive'
                  ? 'border-amber-400/60 bg-amber-950/80 text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.4)]'
                  : stats.stance === 'slide'
                  ? 'border-cyan-400/40 bg-cyan-950/70 text-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.3)]'
                  : 'border-zinc-500/40 bg-zinc-900/80 text-zinc-300'
              }`}>
                {stats.stance === 'dive' ? 'DOLPHIN DIVE' : stats.stance === 'slide' ? 'SLIDING' : stats.stance === 'crouch' ? 'CROUCHED' : 'PRONE'}
              </span>
            )}
          </div>

          {/* Top Row: Ammo Counts (Mag / Reserve) on Left, Grenades on Right */}
          <div className="flex items-center gap-3.5 h-16 sm:h-20">
            {/* Ammo Readout */}
            <div className="flex items-baseline text-cyan-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] leading-none">
              <span
                className={`text-5xl sm:text-6xl font-bold tracking-tighter ${
                  currentWeaponSlot.currentMag === 0
                    ? 'text-red-500 animate-pulse'
                    : currentWeaponSlot.currentMag <= 3
                    ? 'text-amber-400'
                    : 'text-cyan-300'
                }`}
              >
                {currentWeaponSlot.currentMag}
              </span>
              
              <span className="text-2xl sm:text-3xl ml-1.5 font-semibold opacity-90 text-cyan-500 tracking-tight">
                {currentWeaponSlot.reserveAmmo}
              </span>
            </div>

            {/* Grenade Stash */}
            <div className="flex items-center justify-start gap-1">
              {Array.from({ length: stats.maxGrenades }).map((_, i) => (
                <div
                  key={i}
                  className={`w-2.5 h-4 sm:w-3 sm:h-4.5 rounded-xs transition-all ${
                    i < stats.grenades
                      ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                      : 'bg-black/40 border border-cyan-900/50'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Bottom Row: Weapon Name & Stance */}
          <div className="flex items-center gap-2">
            <div className="text-base sm:text-xl font-bold tracking-widest uppercase text-white drop-shadow-md leading-none text-right">
              {currentWeaponSlot.isPackAPunched
                ? currentWeaponSlot.weapon.papName
                : currentWeaponSlot.weapon.name}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

