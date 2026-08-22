import React, { useEffect, useState } from 'react';
import { PlayerStats } from '../types';
import { Skull, Trophy, RotateCcw, Target, ShieldAlert, LogOut } from 'lucide-react';

interface GameOverModalProps {
  isOpen: boolean;
  round: number;
  stats: PlayerStats;
  onRestart: () => void;
  onQuitToMenu?: () => void;
}

interface HighScore {
  round: number;
  kills: number;
  headshots: number;
  points: number;
  date: string;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  round,
  stats,
  onRestart,
  onQuitToMenu,
}) => {
  const [highScore, setHighScore] = useState<HighScore | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Load and update high scores from localStorage
    const saved = localStorage.getItem('cod_zombies_highscore');
    let prevBest: HighScore | null = saved ? JSON.parse(saved) : null;

    if (!prevBest || round > prevBest.round || (round === prevBest.round && stats.kills > prevBest.kills)) {
      prevBest = {
        round,
        kills: stats.kills,
        headshots: stats.headshots,
        points: stats.points,
        date: new Date().toLocaleDateString(),
      };
      localStorage.setItem('cod_zombies_highscore', JSON.stringify(prevBest));
    }
    setHighScore(prevBest);
  }, [isOpen, round, stats]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-lg font-sans text-zinc-100 p-4 animate-fade-in select-none">
      {/* Outer Tactical Border Frame */}
      <div className="absolute inset-0 pointer-events-none border-[24px] sm:border-[40px] border-black opacity-40" />

      <div className="w-full max-w-lg bg-[#0a0a0a] border border-white/15 rounded-sm p-6 sm:p-8 shadow-[0_12px_48px_rgba(0,0,0,0.95)] flex flex-col items-center text-center gap-6 font-mono">
        {/* Skull Icon Header */}
        <div className="w-16 h-16 rounded-full bg-red-950/60 border-2 border-red-700 flex items-center justify-center text-red-500 shadow-[0_0_20px_rgba(185,28,28,0.6)]">
          <Skull className="w-9 h-9 animate-pulse" />
        </div>

        {/* Title */}
        <div>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-red-700 uppercase drop-shadow-[0_0_12px_rgba(185,28,28,0.85)] leading-none select-none"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            CASUALTY REPORT
          </h1>
          <p className="text-zinc-400 text-xs mt-2 uppercase tracking-[0.25em]">
            SURVIVED // {round} {round === 1 ? 'ROUND' : 'ROUNDS'}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="w-full grid grid-cols-2 gap-3 text-left">
          <div className="bg-black/60 border border-white/10 p-3 rounded-sm flex items-center justify-between">
            <span className="text-[11px] text-zinc-400 flex items-center gap-1.5 uppercase tracking-wider">
              <Skull className="w-4 h-4 text-red-500" /> Kills
            </span>
            <span className="text-lg font-bold text-white font-mono">{stats.kills}</span>
          </div>

          <div className="bg-black/60 border border-white/10 p-3 rounded-sm flex items-center justify-between">
            <span className="text-[11px] text-zinc-400 flex items-center gap-1.5 uppercase tracking-wider">
              <Target className="w-4 h-4 text-yellow-500" /> Headshots
            </span>
            <span className="text-lg font-bold text-white font-mono">{stats.headshots}</span>
          </div>

          <div className="bg-black/60 border border-white/10 p-3 rounded-sm flex items-center justify-between">
            <span className="text-[11px] text-zinc-400 flex items-center gap-1.5 uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4 text-cyan-400" /> Downs
            </span>
            <span className="text-lg font-bold text-white font-mono">{stats.downs}</span>
          </div>

          <div className="bg-black/60 border border-white/10 p-3 rounded-sm flex items-center justify-between">
            <span className="text-[11px] text-zinc-400 flex items-center gap-1.5 uppercase tracking-wider">
              <Trophy className="w-4 h-4 text-yellow-500" /> Total Essence
            </span>
            <span className="text-lg font-bold text-yellow-500 font-mono">{stats.points.toLocaleString()}</span>
          </div>
        </div>

        {/* Record Best Banner */}
        {highScore && (
          <div className="w-full bg-black/60 border border-yellow-500/30 p-3 rounded-sm flex items-center justify-between text-xs text-yellow-400">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-yellow-500" />
              <span className="uppercase tracking-widest text-[10px]">RECORD RECORD:</span>
            </div>
            <span className="font-bold">ROUND {highScore.round} ({highScore.kills} Kills)</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="w-full flex flex-col sm:flex-row items-center gap-2.5">
          {onQuitToMenu && (
            <button
              onClick={onQuitToMenu}
              className="w-full sm:w-1/2 py-3.5 bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 text-zinc-300 hover:text-white font-semibold rounded-sm transition flex items-center justify-center gap-2 border border-white/15 cursor-pointer text-xs uppercase tracking-wider"
            >
              <LogOut className="w-4 h-4 text-red-400" />
              Main Menu
            </button>
          )}
          <button
            onClick={onRestart}
            className={`w-full ${onQuitToMenu ? 'sm:w-1/2' : ''} py-3.5 bg-red-700 hover:bg-red-600 active:bg-red-800 text-white font-bold rounded-sm transition flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(185,28,28,0.6)] cursor-pointer text-xs sm:text-sm uppercase tracking-widest`}
          >
            <RotateCcw className="w-4 h-4" />
            Redeploy
          </button>
        </div>
      </div>
    </div>
  );
};

