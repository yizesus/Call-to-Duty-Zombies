import React, { useState, useRef, useEffect } from 'react';
import { GameSettings } from '../types';
import { Play, RotateCcw, Volume2, Sliders, Keyboard, Terminal, Send, Trash2, HelpCircle, ChevronRight, Zap, Shield, Sparkles, LogOut } from 'lucide-react';

export interface CommandResult {
  success: boolean;
  message: string;
  type?: 'info' | 'success' | 'error' | 'warning';
}

interface LogEntry {
  id: string;
  type: 'system' | 'command' | 'success' | 'error' | 'warning' | 'info';
  text: string;
  timestamp: string;
}

interface PauseMenuProps {
  isOpen: boolean;
  onResume: () => void;
  onRestart: () => void;
  onQuitToMenu: () => void;
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onExecuteCommand: (command: string) => CommandResult;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  isOpen,
  onResume,
  onRestart,
  onQuitToMenu,
  settings,
  onUpdateSettings,
  onExecuteCommand,
}) => {
  const [activeTab, setActiveTab] = useState<'console' | 'settings' | 'keymap'>('console');
  const [commandInput, setCommandInput] = useState<string>('');
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init-1',
      type: 'system',
      text: 'DER RIESE OS // TACTICAL COMMAND CONSOLE v2.8',
      timestamp: '00:00:00',
    },
    {
      id: 'init-2',
      type: 'info',
      text: 'Type /skipround to skip round (or /skipround <number>). Type /help for all commands.',
      timestamp: '00:00:00',
    },
  ]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll terminal to bottom
  useEffect(() => {
    if (activeTab === 'console') {
      terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, activeTab]);

  // Focus input when opening console tab
  useEffect(() => {
    if (isOpen && activeTab === 'console') {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const getTimestamp = () => {
    const d = new Date();
    return d.toTimeString().split(' ')[0];
  };

  const handleRunCommand = (cmdToRun?: string) => {
    const rawCmd = (cmdToRun !== undefined ? cmdToRun : commandInput).trim();
    if (!rawCmd) return;

    const time = getTimestamp();

    // Log the entered command
    const newLogs: LogEntry[] = [
      ...logs,
      {
        id: `cmd-${Date.now()}-${Math.random()}`,
        type: 'command',
        text: rawCmd,
        timestamp: time,
      },
    ];

    // Handle internal /clear
    const cleanCmd = rawCmd.toLowerCase().trim();
    if (cleanCmd === '/clear' || cleanCmd === 'clear') {
      setLogs([
        {
          id: `clear-${Date.now()}`,
          type: 'system',
          text: 'Terminal screen cleared. Ready for input.',
          timestamp: time,
        },
      ]);
      setCommandInput('');
      setHistoryIndex(-1);
      return;
    }

    // Execute via engine
    const result = onExecuteCommand(rawCmd);

    newLogs.push({
      id: `res-${Date.now()}-${Math.random()}`,
      type: result.type || (result.success ? 'success' : 'error'),
      text: result.message,
      timestamp: time,
    });

    setLogs(newLogs);
    setCommandHistory((prev) => [...prev, rawCmd]);
    setHistoryIndex(-1);
    setCommandInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleRunCommand();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const nextIdx = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setCommandInput(commandHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;
      const nextIdx = historyIndex + 1;
      if (nextIdx >= commandHistory.length) {
        setHistoryIndex(-1);
        setCommandInput('');
      } else {
        setHistoryIndex(nextIdx);
        setCommandInput(commandHistory[nextIdx]);
      }
    }
  };

  const quickCommands = [
    { label: '/skipround', desc: 'Skip to next round', cmd: '/skipround', color: 'border-red-500/60 text-red-300 hover:bg-red-950/50' },
    { label: '/skipround 5', desc: 'Skip to round 5', cmd: '/skipround 5', color: 'border-red-500/60 text-red-300 hover:bg-red-950/50' },
    { label: '/skipround 10', desc: 'Skip to round 10', cmd: '/skipround 10', color: 'border-red-500/60 text-red-300 hover:bg-red-950/50' },
    { label: '/points 5000', desc: '+5000 points', cmd: '/points 5000', color: 'border-amber-500/60 text-amber-300 hover:bg-amber-950/50' },
    { label: '/maxammo', desc: 'Refill all ammo & frags', cmd: '/maxammo', color: 'border-cyan-500/60 text-cyan-300 hover:bg-cyan-950/50' },
    { label: '/god', desc: 'Toggle godmode', cmd: '/god', color: 'border-purple-500/60 text-purple-300 hover:bg-purple-950/50' },
    { label: '/give raygun', desc: 'Acquire Ray Gun', cmd: '/give raygun', color: 'border-emerald-500/60 text-emerald-300 hover:bg-emerald-950/50' },
    { label: '/give wunderwaffe', desc: 'Acquire Wonder Weapon', cmd: '/give wunderwaffe', color: 'border-emerald-500/60 text-emerald-300 hover:bg-emerald-950/50' },
    { label: '/pap', desc: 'Upgrade current weapon', cmd: '/pap', color: 'border-blue-500/60 text-blue-300 hover:bg-blue-950/50' },
    { label: '/allperks', desc: 'Unlock all perks', cmd: '/allperks', color: 'border-yellow-500/60 text-yellow-300 hover:bg-yellow-950/50' },
    { label: '/nuke', desc: 'Vaporize all zombies', cmd: '/nuke', color: 'border-red-600/60 text-red-400 hover:bg-red-950/50' },
    { label: '/dropall', desc: 'Drop all power-ups safely', cmd: '/dropall', color: 'border-emerald-500/60 text-emerald-300 hover:bg-emerald-950/50' },
    { label: '/power', desc: 'Turn on main power', cmd: '/power', color: 'border-yellow-500/60 text-yellow-300 hover:bg-yellow-950/50' },
    { label: '/openall', desc: 'Clear all debris & doors', cmd: '/openall', color: 'border-zinc-500/60 text-zinc-300 hover:bg-zinc-800/50' },
    { label: '/menu', desc: 'Return to Main Menu', cmd: '/menu', color: 'border-zinc-500/60 text-zinc-300 hover:bg-zinc-800/50' },
    { label: '/help', desc: 'View all commands', cmd: '/help', color: 'border-zinc-500/60 text-zinc-300 hover:bg-zinc-800/50' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md font-sans text-zinc-100 p-4">
      {/* Outer Tactical Border Frame */}
      <div className="absolute inset-0 pointer-events-none border-[24px] sm:border-[40px] border-black opacity-30" />

      <div className="w-full max-w-3xl bg-[#0a0a0a] border border-white/15 rounded-sm p-5 sm:p-7 shadow-[0_12px_48px_rgba(0,0,0,0.95)] flex flex-col gap-4 max-h-[90vh] overflow-y-auto font-mono">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-red-700 uppercase drop-shadow-[0_0_10px_rgba(185,28,28,0.8)] leading-none select-none"
              style={{ fontFamily: '"Courier New", Courier, monospace' }}
            >
              SIMULATION PAUSED
            </h2>
            <p className="text-xs text-zinc-400 tracking-widest uppercase mt-1">OPERATION DER RIESE // PROTOCOL SUSPENDED</p>
          </div>
          <button
            onClick={onResume}
            className="px-4 sm:px-5 py-2 bg-red-700 hover:bg-red-600 active:bg-red-800 text-white font-bold rounded-sm transition flex items-center gap-2 shadow-[0_0_15px_rgba(185,28,28,0.5)] cursor-pointer text-xs tracking-wider uppercase"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-2">
          <button
            onClick={() => setActiveTab('console')}
            className={`px-3.5 py-1.5 rounded-xs text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'console'
                ? 'bg-red-700/80 text-white border border-red-500 shadow-[0_0_10px_rgba(185,28,28,0.4)]'
                : 'bg-black/50 text-zinc-400 hover:text-white border border-white/10 hover:bg-white/5'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Developer Console</span>
            <span className="bg-red-950 text-red-300 text-[10px] px-1.5 py-0.2 rounded-xs border border-red-500/40">CLI</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3.5 py-1.5 rounded-xs text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-red-700/80 text-white border border-red-500 shadow-[0_0_10px_rgba(185,28,28,0.4)]'
                : 'bg-black/50 text-zinc-400 hover:text-white border border-white/10 hover:bg-white/5'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Audio & Controls</span>
          </button>

          <button
            onClick={() => setActiveTab('keymap')}
            className={`px-3.5 py-1.5 rounded-xs text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'keymap'
                ? 'bg-red-700/80 text-white border border-red-500 shadow-[0_0_10px_rgba(185,28,28,0.4)]'
                : 'bg-black/50 text-zinc-400 hover:text-white border border-white/10 hover:bg-white/5'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>Keymap Reference</span>
          </button>
        </div>

        {/* Tab 1: DEVELOPER CONSOLE */}
        {activeTab === 'console' && (
          <div className="flex flex-col gap-3">
            {/* Quick Command Bar */}
            <div className="flex flex-col gap-1.5 bg-black/60 p-2.5 rounded-sm border border-white/10">
              <div className="flex items-center justify-between text-[11px] text-zinc-400 uppercase tracking-wider">
                <span className="flex items-center gap-1.5 text-zinc-300 font-bold">
                  <Sparkles className="w-3 h-3 text-red-500" />
                  Quick Command Shortcuts
                </span>
                <span className="text-[10px] text-zinc-500">Click to execute</span>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {quickCommands.map((qc) => (
                  <button
                    key={qc.cmd}
                    onClick={() => handleRunCommand(qc.cmd)}
                    className={`px-2 py-1 text-[11px] rounded-xs border transition cursor-pointer bg-black/70 flex items-center gap-1 shadow-xs ${qc.color}`}
                    title={qc.desc}
                  >
                    <span>{qc.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Terminal Window */}
            <div className="bg-[#050505] border border-white/20 rounded-sm p-3.5 flex flex-col gap-2 h-64 sm:h-72 overflow-y-auto font-mono text-xs shadow-inner relative">
              {/* Scanline texture */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none opacity-40" />

              <div className="flex items-center justify-between border-b border-white/10 pb-1.5 text-[10px] text-zinc-500 uppercase tracking-widest">
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
                  ROOT SESSION ACTIVE
                </span>
                <button
                  onClick={() => setLogs([])}
                  className="text-zinc-500 hover:text-zinc-300 flex items-center gap-1 cursor-pointer transition"
                  title="Clear Console Output"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              </div>

              {/* Log messages */}
              <div className="flex flex-col gap-1.5 z-10">
                {logs.map((log) => {
                  let textColor = 'text-zinc-300';
                  let prefix = '';

                  if (log.type === 'system') {
                    textColor = 'text-zinc-400 font-bold';
                    prefix = 'SYS // ';
                  } else if (log.type === 'command') {
                    textColor = 'text-cyan-300 font-bold';
                    prefix = '> ';
                  } else if (log.type === 'success') {
                    textColor = 'text-emerald-400 font-semibold';
                    prefix = '✓ ';
                  } else if (log.type === 'error') {
                    textColor = 'text-red-400 font-semibold';
                    prefix = '✗ [ERROR] ';
                  } else if (log.type === 'warning') {
                    textColor = 'text-amber-400 font-semibold';
                    prefix = '⚠ [WARN] ';
                  } else if (log.type === 'info') {
                    textColor = 'text-yellow-300';
                    prefix = 'ℹ ';
                  }

                  return (
                    <div key={log.id} className="leading-relaxed break-words flex items-start gap-2">
                      <span className="text-zinc-600 text-[10px] select-none font-mono shrink-0">[{log.timestamp}]</span>
                      <span className={`${textColor} whitespace-pre-wrap`}>
                        {prefix}
                        {log.text}
                      </span>
                    </div>
                  );
                })}
                <div ref={terminalEndRef} />
              </div>
            </div>

            {/* Input Bar */}
            <div className="flex items-center gap-2 bg-black/80 border border-white/20 p-1.5 rounded-sm focus-within:border-red-500/80 transition">
              <div className="flex items-center gap-1.5 pl-2 text-red-500 font-bold text-xs select-none">
                <ChevronRight className="w-4 h-4" />
                <span>CMD:</span>
              </div>
              <input
                ref={inputRef}
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter command (e.g. /skipround, /points 5000, /help)..."
                className="w-full bg-transparent text-white placeholder-zinc-500 text-xs sm:text-sm font-mono outline-none py-1.5"
                autoComplete="off"
                spellCheck="false"
              />
              <button
                onClick={() => handleRunCommand()}
                disabled={!commandInput.trim()}
                className="px-4 py-1.5 bg-red-700 hover:bg-red-600 active:bg-red-800 disabled:opacity-40 disabled:hover:bg-red-700 text-white font-bold rounded-xs transition text-xs tracking-wider uppercase flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Run</span>
              </button>
            </div>

            <div className="text-[11px] text-zinc-400 flex items-center justify-between">
              <span>ProTip: Press <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded-xs border border-white/10 text-white text-[10px]">Enter</kbd> to execute, <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded-xs border border-white/10 text-white text-[10px]">↑/↓</kbd> for history</span>
              <span className="text-zinc-500">Commands: /skipround, /points, /give, /pap, /god, /maxammo, /dropall</span>
            </div>
          </div>
        )}

        {/* Tab 2: SETTINGS (Audio & Controls) */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Audio Controls */}
            <div className="bg-black/60 p-4 rounded-sm border border-white/10 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-yellow-500 text-xs font-bold tracking-wider uppercase">
                <Volume2 className="w-4 h-4" />
                <span>AUDIO BALANCING</span>
              </div>

              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Master Level</span>
                  <span className="text-white font-bold">{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.masterVolume}
                  onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value) })}
                  className="w-full accent-yellow-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Sound FX & Gunfire</span>
                  <span className="text-white font-bold">{Math.round(settings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.sfxVolume}
                  onChange={(e) => onUpdateSettings({ sfxVolume: parseFloat(e.target.value) })}
                  className="w-full accent-yellow-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Perk Jingles & Music</span>
                  <span className="text-white font-bold">{Math.round(settings.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.musicVolume}
                  onChange={(e) => onUpdateSettings({ musicVolume: parseFloat(e.target.value) })}
                  className="w-full accent-yellow-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Voice Announcements</span>
                  <span className="text-white font-bold">{Math.round(settings.voiceVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.voiceVolume}
                  onChange={(e) => onUpdateSettings({ voiceVolume: parseFloat(e.target.value) })}
                  className="w-full accent-yellow-500"
                />
              </div>
            </div>

            {/* Gameplay & Visual Controls */}
            <div className="bg-black/60 p-4 rounded-sm border border-white/10 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold tracking-wider uppercase">
                <Sliders className="w-4 h-4" />
                <span>CALIBRATION</span>
              </div>

              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Field of View (FOV)</span>
                  <span className="text-white font-bold">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min="70"
                  max="105"
                  step="1"
                  value={settings.fov}
                  onChange={(e) => onUpdateSettings({ fov: parseInt(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Mouse Sensitivity</span>
                  <span className="text-white font-bold">{Math.round(settings.mouseSensitivity * 2000)}</span>
                </div>
                <input
                  type="range"
                  min="0.001"
                  max="0.006"
                  step="0.0002"
                  value={settings.mouseSensitivity}
                  onChange={(e) => onUpdateSettings({ mouseSensitivity: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-300 pt-2 border-t border-white/10">
                <span>Tactical Radar Display</span>
                <input
                  type="checkbox"
                  checked={settings.showMinimap}
                  onChange={(e) => onUpdateSettings({ showMinimap: e.target.checked })}
                  className="accent-cyan-500 w-4 h-4 rounded-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: KEYMAP REFERENCE */}
        {activeTab === 'keymap' && (
          <div className="bg-black/60 p-4 rounded-sm border border-white/10 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Keyboard className="w-4 h-4" />
              <span>Tactical Keymap Reference</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[WASD]</span>: Movement
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[L-CLICK]</span>: Shoot
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[R-CLICK]</span>: Aim (ADS)
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[R]</span>: Reload Weapon
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[F]</span>: Buy / Repair / Interact
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[V]</span>: Knife Melee Slash
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[G / Q]</span>: Throw Frag Grenade
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[SHIFT]</span>: Tactical Sprint
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[C / CTRL]</span>: Crouch (Slide if running)
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[X / Z]</span>: Prone Stance (Dive if running)
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[SHIFT + C]</span>: Tactical Slide
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10 col-span-2 sm:col-span-2">
                <span className="text-red-400 font-bold">[SHIFT + X / Z]</span>: Dolphin Dive <span className="text-purple-400 font-semibold">(Nuclear Explosion with PhD Flopper)</span>
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[1, 2, Scroll]</span>: Switch Weapon
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[ESC / P]</span>: Pause & Console
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xs border border-white/10">
                <span className="text-red-400 font-bold">[SPACE]</span>: Jump / Slide-Jump
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <div className="flex items-center gap-2">
            <button
              onClick={onQuitToMenu}
              className="px-3.5 py-2 bg-zinc-900/90 hover:bg-zinc-800 active:bg-zinc-950 text-zinc-300 hover:text-white text-xs font-semibold rounded-sm transition flex items-center gap-2 cursor-pointer border border-white/15 uppercase tracking-wider"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400" />
              Return to Menu
            </button>
            <button
              onClick={onRestart}
              className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 active:bg-black text-zinc-300 text-xs font-semibold rounded-sm transition flex items-center gap-2 cursor-pointer border border-white/10 uppercase tracking-wider"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restart Mission
            </button>
          </div>
          <button
            onClick={onResume}
            className="px-6 py-2 bg-red-700 hover:bg-red-600 active:bg-red-800 text-white font-bold rounded-sm transition flex items-center gap-2 cursor-pointer text-xs uppercase tracking-wider shadow-[0_0_12px_rgba(185,28,28,0.5)]"
          >
            Return to Combat
          </button>
        </div>
      </div>
    </div>
  );
};
