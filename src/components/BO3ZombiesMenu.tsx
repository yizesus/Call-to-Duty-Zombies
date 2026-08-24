import React, { useEffect, useState } from 'react';
import { GameSettings } from '../types';
import { soundEngine } from '../audio/SoundEngine';
import { ForestCampfireCanvas } from './ForestCampfireCanvas';
import { WEAPONS_CATALOG } from '../game/weaponsData';
import { PERKS_CATALOG } from '../game/perksData';
import {
  Folder,
  Volume2,
  Sliders,
  Sparkles,
  Crosshair,
  Shield,
  Zap,
  Info,
  X,
  Check,
  Flame,
  Radio,
  ChevronRight,
  Eye,
  Award,
  CircleDot
} from 'lucide-react';

interface BO3ZombiesMenuProps {
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onStartGame: () => void;
}

type MenuModalType = 'none' | 'changeMap' | 'settings' | 'gobblegum' | 'weaponKits' | 'howToPlay';

interface MapInfo {
  id: string;
  name: string;
  subtitle: string;
  location: string;
  description: string;
  imageUrl: string;
  difficulty: 'Classic' | 'Normal' | 'Hardcore';
}

const AVAILABLE_MAPS: MapInfo[] = [
  {
    id: 'der_riese',
    name: 'DER RIESE / THE GIANT',
    subtitle: 'CLASSIC SURVIVAL',
    location: 'Breslau, Germany // Facility 4',
    description:
      'The research facility where Group 935 conducted Element 115 teleportation experiments. Features chalk wall weapons, the Mystery Box, electric traps, and the legendary Pack-a-Punch machine.',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80',
    difficulty: 'Classic',
  },
  {
    id: 'shadows_of_evil',
    name: 'SHADOWS OF EVIL',
    subtitle: 'NON-RANKED GAME',
    location: 'Morg City // 1940s Noir District',
    description:
      'A sprawling 1940s film-noir metropolis infected by Apothicon horrors. Unravel ancient rituals and harness beast mode transformations.',
    imageUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop&q=80',
    difficulty: 'Normal',
  },
  {
    id: 'nacht_der_untoten',
    name: 'NACHT DER UNTOTEN',
    subtitle: 'NIGHT OF THE UNDEAD',
    location: 'Airfield Ruins // 1945',
    description:
      'The original claustrophobic airfield bunker where the zombie apocalypse first began. Pure survival with no perks and raw gunplay.',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80',
    difficulty: 'Hardcore',
  },
];

interface GobblegumItem {
  name: string;
  type: 'Mega' | 'Classic' | 'Ultra-Rare Mega';
  color: string;
  iconColor: string;
  description: string;
  rounds: string;
}

const GOBBLEGUMS: GobblegumItem[] = [
  {
    name: 'Perkaholic',
    type: 'Ultra-Rare Mega',
    color: 'from-cyan-500 to-blue-600',
    iconColor: '#38bdf8',
    description: 'Gives the player all 5 Perk-a-Colas on the map immediately upon activation.',
    rounds: 'Auto-Activates',
  },
  {
    name: 'Alchemical Antithesis',
    type: 'Classic',
    color: 'from-emerald-500 to-green-600',
    iconColor: '#34d399',
    description: 'Every 10 points earned converts directly into 1 reserve bullet for your active weapon.',
    rounds: 'Active for 60 seconds (2 activations)',
  },
  {
    name: 'In Plain Sight',
    type: 'Classic',
    color: 'from-purple-500 to-indigo-600',
    iconColor: '#c084fc',
    description: 'Zombies completely ignore you for 10 seconds. Perfect for escaping corners and reviving.',
    rounds: '2 Activations',
  },
  {
    name: 'Self Medication',
    type: 'Ultra-Rare Mega',
    color: 'from-fuchsia-500 to-pink-600',
    iconColor: '#f472b6',
    description: 'Auto-revive with Ray Gun / Mustang & Sally on down. Getting a kill revives you with all perks kept.',
    rounds: '3 Downs',
  },
  {
    name: 'Power Vacuum',
    type: 'Ultra-Rare Mega',
    color: 'from-amber-400 to-orange-500',
    iconColor: '#fbbf24',
    description: 'Virtually every zombie killed drops a power-up (Nuke, Insta-Kill, Max Ammo, Double Points).',
    rounds: 'Lasts 4 full rounds',
  },
];

export const BO3ZombiesMenu: React.FC<BO3ZombiesMenuProps> = ({
  settings,
  onUpdateSettings,
  onStartGame,
}) => {
  const [activeModal, setActiveModal] = useState<MenuModalType>('none');
  const [selectedMap, setSelectedMap] = useState<MapInfo>(() => {
    return AVAILABLE_MAPS.find((m) => m.id === settings.selectedMap) || AVAILABLE_MAPS[0];
  });
  const [hoveredButton, setHoveredButton] = useState<string | null>('start');
  const [playerName] = useState<string>('GH_OS_T_141');

  useEffect(() => {
    const match = AVAILABLE_MAPS.find((m) => m.id === settings.selectedMap);
    if (match) {
      setSelectedMap(match);
    }
  }, [settings.selectedMap]);

  useEffect(() => {
    soundEngine.startMenuTheme();
    return () => soundEngine.stopMenuTheme();
  }, []);

  const playHover = () => {
    soundEngine.playMenuHover();
  };

  const playSelect = () => {
    soundEngine.playMenuSelect();
  };

  const playBack = () => {
    soundEngine.playMenuBack();
  };

  const handleStart = () => {
    playSelect();
    soundEngine.stopMenuTheme();
    onStartGame();
  };

  const openModal = (modal: MenuModalType) => {
    playSelect();
    setActiveModal(modal);
  };

  const closeModal = () => {
    playBack();
    setActiveModal('none');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#030712] text-white select-none font-sans">
      {/* 1. Atmospheric BO3 Forest Campfire Canvas Background */}
      <ForestCampfireCanvas />

      {/* 2. Top-Right BO3 Build Header */}
      <div className="absolute top-3 right-6 z-30 font-mono text-[10px] text-zinc-500 tracking-wider">
        100.2.12.12.4.0
      </div>

      {/* 3. Main HUD Overlay & Menu Container */}
      <div className="relative z-20 w-full h-full p-6 sm:p-10 flex flex-col justify-between">
        {/* TOP SECTION: Title & Header + Top-Right Player Lobby Bar */}
        <div className="flex items-start justify-between">
          {/* Top-Left: Folder Icon + PRIVATE GAME Header */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xs bg-slate-900/80 border border-cyan-500/40 flex items-center justify-center shadow-[0_0_10px_rgba(56,189,248,0.3)]">
              <Folder className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-wider uppercase text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] font-sans">
                PRIVATE GAME
              </h1>
              <div className="h-0.5 w-16 bg-cyan-400 mt-0.5 shadow-[0_0_8px_#38bdf8]" />
            </div>
          </div>

          {/* Top-Right: BO3 Player Lobby Card & Gobblegum Tray */}
          <div className="hidden md:flex flex-col items-end">
            <div className="bg-slate-900/80 border border-white/15 px-4 py-2 rounded-xs shadow-2xl backdrop-blur-md min-w-[280px]">
              {/* Lobby Status */}
              <div className="text-[11px] font-mono text-zinc-400 flex items-center justify-between border-b border-white/10 pb-1 mb-2">
                <span>1 Players (4 Max)</span>
                <span className="text-emerald-400 flex items-center gap-1 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  ONLINE
                </span>
              </div>

              {/* Player Row: Prestige + Gamertag */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-amber-400 font-bold font-mono text-sm">25</span>
                  <div className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-[10px] text-amber-300 font-bold">
                    ★
                  </div>
                  <span className="text-white font-bold tracking-wide text-sm">{playerName}</span>
                </div>

                {/* 5 Gobblegum Loadout Gumball Icons */}
                <div className="flex items-center gap-1.5">
                  {GOBBLEGUMS.map((gum, i) => (
                    <div
                      key={i}
                      title={`${gum.name} (${gum.type})`}
                      className={`w-6 h-6 rounded-full bg-gradient-to-br ${gum.color} border border-white/40 shadow-[0_0_6px_rgba(255,255,255,0.4)] flex items-center justify-center transform hover:scale-125 transition cursor-pointer`}
                      onClick={() => openModal('gobblegum')}
                    >
                      <CircleDot className="w-3.5 h-3.5 text-white/90" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Split Screen prompt */}
              <div className="text-[10px] text-zinc-500 font-mono text-right mt-1.5">
                Add controller For Split Screen
              </div>
            </div>
          </div>
        </div>

        {/* MIDDLE-LEFT: BO3 Left Menu Navigation Buttons */}
        <div className="flex flex-col gap-1.5 max-w-sm my-auto">
          {/* 1. START GAME */}
          <button
            onClick={handleStart}
            onMouseEnter={() => {
              setHoveredButton('start');
              playHover();
            }}
            className={`text-left px-4 py-2.5 font-bold tracking-widest text-sm sm:text-base uppercase transition-all flex items-center justify-between cursor-pointer group ${
              hoveredButton === 'start'
                ? 'bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white shadow-[0_0_15px_rgba(234,88,12,0.8)] border-l-4 border-white translate-x-2'
                : 'text-zinc-300 hover:text-white bg-black/40 hover:bg-black/60 border-l-4 border-transparent'
            }`}
          >
            <span>START GAME</span>
            <ChevronRight className={`w-4 h-4 transition ${hoveredButton === 'start' ? 'opacity-100 translate-x-1' : 'opacity-0'}`} />
          </button>

          {/* 2. CHANGE MAP */}
          <button
            onClick={() => openModal('changeMap')}
            onMouseEnter={() => {
              setHoveredButton('map');
              playHover();
            }}
            className={`text-left px-4 py-2 font-bold tracking-widest text-xs sm:text-sm uppercase transition-all flex items-center justify-between cursor-pointer group ${
              hoveredButton === 'map'
                ? 'bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white shadow-[0_0_15px_rgba(234,88,12,0.8)] border-l-4 border-white translate-x-2'
                : 'text-zinc-300 hover:text-white bg-black/40 hover:bg-black/60 border-l-4 border-transparent'
            }`}
          >
            <span>CHANGE MAP</span>
            <ChevronRight className={`w-4 h-4 transition ${hoveredButton === 'map' ? 'opacity-100 translate-x-1' : 'opacity-0'}`} />
          </button>

          {/* 3. CONFIGURE GAME RANKING / SETTINGS */}
          <button
            onClick={() => openModal('settings')}
            onMouseEnter={() => {
              setHoveredButton('settings');
              playHover();
            }}
            className={`text-left px-4 py-2 font-bold tracking-widest text-xs sm:text-sm uppercase transition-all flex items-center justify-between cursor-pointer group ${
              hoveredButton === 'settings'
                ? 'bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white shadow-[0_0_15px_rgba(234,88,12,0.8)] border-l-4 border-white translate-x-2'
                : 'text-zinc-300 hover:text-white bg-black/40 hover:bg-black/60 border-l-4 border-transparent'
            }`}
          >
            <span>CONFIGURE GAME SETTINGS</span>
            <ChevronRight className={`w-4 h-4 transition ${hoveredButton === 'settings' ? 'opacity-100 translate-x-1' : 'opacity-0'}`} />
          </button>

          {/* 4. GOBBLEGUM */}
          <button
            onClick={() => openModal('gobblegum')}
            onMouseEnter={() => {
              setHoveredButton('gobblegum');
              playHover();
            }}
            className={`text-left px-4 py-2 font-bold tracking-widest text-xs sm:text-sm uppercase transition-all flex items-center justify-between cursor-pointer group ${
              hoveredButton === 'gobblegum'
                ? 'bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white shadow-[0_0_15px_rgba(234,88,12,0.8)] border-l-4 border-white translate-x-2'
                : 'text-zinc-300 hover:text-white bg-black/40 hover:bg-black/60 border-l-4 border-transparent'
            }`}
          >
            <div className="flex items-center gap-2">
              <span>GOBBLEGUM</span>
              <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#38bdf8]" />
            </div>
            <ChevronRight className={`w-4 h-4 transition ${hoveredButton === 'gobblegum' ? 'opacity-100 translate-x-1' : 'opacity-0'}`} />
          </button>

          {/* 5. WEAPON KITS */}
          <button
            onClick={() => openModal('weaponKits')}
            onMouseEnter={() => {
              setHoveredButton('weaponKits');
              playHover();
            }}
            className={`text-left px-4 py-2 font-bold tracking-widest text-xs sm:text-sm uppercase transition-all flex items-center justify-between cursor-pointer group ${
              hoveredButton === 'weaponKits'
                ? 'bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white shadow-[0_0_15px_rgba(234,88,12,0.8)] border-l-4 border-white translate-x-2'
                : 'text-zinc-300 hover:text-white bg-black/40 hover:bg-black/60 border-l-4 border-transparent'
            }`}
          >
            <div className="flex items-center gap-2">
              <span>WEAPON KITS</span>
              <span className="w-2.5 h-2 rounded-xs bg-emerald-500 shadow-[0_0_6px_#10b981]" />
            </div>
            <ChevronRight className={`w-4 h-4 transition ${hoveredButton === 'weaponKits' ? 'opacity-100 translate-x-1' : 'opacity-0'}`} />
          </button>

          {/* 6. HOW TO PLAY & CONTROLS */}
          <button
            onClick={() => openModal('howToPlay')}
            onMouseEnter={() => {
              setHoveredButton('howToPlay');
              playHover();
            }}
            className={`text-left px-4 py-2 font-bold tracking-widest text-xs sm:text-sm uppercase transition-all flex items-center justify-between cursor-pointer group ${
              hoveredButton === 'howToPlay'
                ? 'bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white shadow-[0_0_15px_rgba(234,88,12,0.8)] border-l-4 border-white translate-x-2'
                : 'text-zinc-300 hover:text-white bg-black/40 hover:bg-black/60 border-l-4 border-transparent'
            }`}
          >
            <span>HOW TO PLAY & PERKS</span>
            <ChevronRight className={`w-4 h-4 transition ${hoveredButton === 'howToPlay' ? 'opacity-100 translate-x-1' : 'opacity-0'}`} />
          </button>

          {/* Party Leader Status Subtext */}
          <div className="mt-4 pt-2 border-t border-white/10 text-[11px] font-mono text-zinc-400 leading-tight">
            <div>You are Party Leader</div>
            <div className="text-zinc-500">Party Privacy: Open</div>
          </div>
        </div>

        {/* BOTTOM SECTION: Map Showcase Card (Left) & BO3 Control Badges (Bottom Bar) */}
        <div className="flex flex-col sm:flex-row items-end sm:items-end justify-between gap-4">
          {/* Bottom-Left: Map Showcase Card (Shadows of Evil / Der Riese card from screenshot) */}
          <div
            onClick={() => openModal('changeMap')}
            className="group relative w-64 sm:w-80 h-32 sm:h-36 rounded-xs overflow-hidden border border-white/20 hover:border-orange-500 transition-all shadow-2xl cursor-pointer bg-black/70"
          >
            {/* Map Art Thumbnail */}
            <img
              src={selectedMap.imageUrl}
              alt={selectedMap.name}
              className="w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-500 filter contrast-125"
            />

            {/* Gradient & Scanline effect */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none opacity-40" />

            {/* Map Badge Info Overlay */}
            <div className="absolute bottom-2 left-3 right-3 flex flex-col">
              <div className="text-white font-extrabold text-sm sm:text-base tracking-wider uppercase drop-shadow-md">
                {selectedMap.name}
              </div>
              <div className="text-orange-400 font-mono text-[10px] sm:text-xs font-bold tracking-widest uppercase flex items-center justify-between">
                <span>{selectedMap.subtitle}</span>
                <span className="text-zinc-400">{selectedMap.difficulty}</span>
              </div>
            </div>
          </div>

          {/* Bottom Controls / Status Bar (BO3 Console & PC Prompts) */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-zinc-400">
            <div className="text-[11px] text-zinc-500 mr-2">NAT TYPE: Open</div>

            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-blue-600/80 text-white text-[10px] font-bold flex items-center justify-center">
                ✕
              </span>
              <span>Select</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-red-600/80 text-white text-[10px] font-bold flex items-center justify-center">
                ○
              </span>
              <span>Back</span>
            </div>

            <button
              onClick={() => openModal('howToPlay')}
              className="bg-slate-900/90 border border-white/20 hover:border-white/40 px-2.5 py-1 rounded-xs flex items-center gap-1 text-[11px] text-zinc-300 hover:text-white transition cursor-pointer"
            >
              <span className="w-3.5 h-3.5 rounded-xs bg-zinc-700 text-[9px] flex items-center justify-center font-bold">
                Tab
              </span>
              <span>After Action Report</span>
            </button>

            <button
              onClick={() => openModal('settings')}
              className="bg-slate-900/90 border border-white/20 hover:border-white/40 px-2.5 py-1 rounded-xs flex items-center gap-1 text-[11px] text-zinc-300 hover:text-white transition cursor-pointer"
            >
              <span className="w-3.5 h-3.5 rounded-xs bg-zinc-700 text-[9px] flex items-center justify-center font-bold">
                O
              </span>
              <span>Menu</span>
            </button>

            <button
              onClick={() => openModal('gobblegum')}
              className="bg-slate-900/90 border border-emerald-500/40 hover:border-emerald-400 px-2.5 py-1 rounded-xs flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 transition cursor-pointer"
            >
              <span className="w-3.5 h-3.5 rounded-xs bg-emerald-900 text-[9px] flex items-center justify-center font-bold text-emerald-200">
                △
              </span>
              <span>Social</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==========================================
          MODALS & SUB-SCREENS
         ========================================== */}

      {/* 1. MAP SELECTION MODAL */}
      {activeModal === 'changeMap' && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl bg-slate-950 border border-white/20 rounded-xs shadow-2xl p-6 flex flex-col max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
              <div className="flex items-center gap-3">
                <Folder className="w-5 h-5 text-orange-400" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-wider uppercase text-white font-sans">
                  SELECT MAP // OPERATION PROTOCOL
                </h2>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-xs bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Map Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {AVAILABLE_MAPS.map((map) => {
                const isSelected = selectedMap.id === map.id;
                return (
                  <div
                    key={map.id}
                    onClick={() => {
                      setSelectedMap(map);
                      onUpdateSettings({ selectedMap: map.id as any });
                      playSelect();
                    }}
                    className={`relative rounded-xs overflow-hidden border transition-all cursor-pointer flex flex-col ${
                      isSelected
                        ? 'border-orange-500 shadow-[0_0_20px_rgba(234,88,12,0.6)] ring-2 ring-orange-500/50 scale-[1.02]'
                        : 'border-white/10 hover:border-white/40 bg-slate-900/60'
                    }`}
                  >
                    <div className="relative h-36 w-full overflow-hidden">
                      <img src={map.imageUrl} alt={map.name} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
                      {isSelected && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-xs bg-orange-600 text-[10px] font-bold tracking-widest text-white uppercase shadow-md flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          SELECTED
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-white font-bold text-base tracking-wider uppercase">{map.name}</div>
                        <div className="text-orange-400 text-xs font-mono font-semibold mb-2">{map.subtitle}</div>
                        <p className="text-zinc-400 text-xs leading-relaxed">{map.description}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
                        <span className="text-zinc-500">{map.location}</span>
                        <span
                          className={`font-bold ${
                            map.difficulty === 'Classic'
                              ? 'text-cyan-400'
                              : map.difficulty === 'Normal'
                              ? 'text-amber-400'
                              : 'text-red-400'
                          }`}
                        >
                          {map.difficulty}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Actions */}
            <div className="mt-6 pt-4 border-t border-white/10 flex justify-end gap-3">
              <button
                onClick={closeModal}
                className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm tracking-wider uppercase rounded-xs transition shadow-lg cursor-pointer"
              >
                CONFIRM SELECTION
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. GOBBLEGUM LOADOUT PACK MODAL */}
      {activeModal === 'gobblegum' && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl bg-slate-950 border border-white/20 rounded-xs shadow-2xl p-6 flex flex-col max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-cyan-400" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-wider uppercase text-white font-sans">
                  GOBBLEGUM PACK // ACTIVE LOADOUT
                </h2>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-xs bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-zinc-400 text-xs sm:text-sm font-mono mb-4 leading-relaxed">
              Dr. Monty’s Wonder Factory Gobblegums can be consumed during zombie encounters for extraordinary buffs, full perk loadouts, or point-to-ammo alchemy.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {GOBBLEGUMS.map((gum, idx) => (
                <div
                  key={idx}
                  className="bg-slate-900/70 border border-white/15 p-4 rounded-xs flex flex-col justify-between hover:border-cyan-400 transition group"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${gum.color} border-2 border-white flex items-center justify-center shadow-lg`}>
                        <CircleDot className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <div className="text-white font-bold text-sm tracking-wide">{gum.name}</div>
                        <div className="text-xs font-mono font-semibold" style={{ color: gum.iconColor }}>
                          {gum.type}
                        </div>
                      </div>
                    </div>
                    <p className="text-zinc-300 text-xs leading-relaxed mt-2">{gum.description}</p>
                  </div>

                  <div className="mt-4 pt-2 border-t border-white/10 text-[11px] font-mono text-zinc-400 flex items-center justify-between">
                    <span>USAGE</span>
                    <span className="text-cyan-300 font-semibold">{gum.rounds}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
              <button
                onClick={closeModal}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider rounded-xs cursor-pointer"
              >
                CLOSE PACK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. WEAPON KITS MODAL */}
      {activeModal === 'weaponKits' && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200">
          <div className="relative w-full max-w-5xl bg-slate-950 border border-white/20 rounded-xs shadow-2xl p-6 flex flex-col max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <Crosshair className="w-5 h-5 text-emerald-400" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-wider uppercase text-white font-sans">
                  WEAPON KITS // ARMORY & PACK-A-PUNCH
                </h2>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-xs bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.values(WEAPONS_CATALOG).map((w) => (
                <div
                  key={w.id}
                  className="bg-slate-900/80 border border-white/15 p-3.5 rounded-xs flex flex-col justify-between hover:border-emerald-400 transition"
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
                      <span className="text-white font-bold text-sm tracking-wider uppercase">{w.name}</span>
                      <span className="text-emerald-400 text-xs font-mono font-bold">{w.cost > 0 ? `${w.cost} PTS` : 'BOX / START'}</span>
                    </div>

                    <div className="text-xs text-zinc-400 space-y-1 font-mono">
                      <div className="flex justify-between">
                        <span>Damage:</span>
                        <span className="text-white font-bold">{w.damage}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Magazine / Reserve:</span>
                        <span className="text-cyan-300">{w.magazineSize} / {w.maxReserveAmmo}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Fire Rate:</span>
                        <span className="text-zinc-300">{Math.round(60 / w.fireRate)} RPM</span>
                      </div>
                    </div>

                    {/* PaP stats */}
                    <div className="mt-3 p-2 bg-purple-950/40 border border-purple-500/30 rounded-xs">
                      <div className="text-purple-300 font-bold text-[11px] tracking-wider uppercase flex items-center gap-1">
                        <Zap className="w-3 h-3 text-purple-400" />
                        <span>PaP: {w.papName}</span>
                      </div>
                      <div className="text-[10px] text-zinc-400 font-mono mt-1 flex justify-between">
                        <span>PaP Mag: {w.papMagazineSize}</span>
                        <span className="text-amber-300">Dmg x{Math.round(w.papDamage / w.damage)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
              <button
                onClick={closeModal}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider rounded-xs cursor-pointer"
              >
                RETURN TO LOBBY
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. CONFIGURE GAME SETTINGS MODAL */}
      {activeModal === 'settings' && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-slate-950 border border-white/20 rounded-xs shadow-2xl p-6 flex flex-col max-h-[90vh] overflow-y-auto font-mono">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
              <div className="flex items-center gap-3">
                <Sliders className="w-5 h-5 text-orange-400" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-wider uppercase text-white font-sans">
                  GAME SETTINGS // AUDIO & CONTROLS
                </h2>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-xs bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5 text-xs sm:text-sm">
              {/* Field of View */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-zinc-300">
                  <span>FIELD OF VIEW (FOV)</span>
                  <span className="text-orange-400 font-bold">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="105"
                  value={settings.fov}
                  onChange={(e) => onUpdateSettings({ fov: Number(e.target.value) })}
                  className="accent-orange-500 w-full"
                />
              </div>

              {/* Mouse Sensitivity */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-zinc-300">
                  <span>LOOK SENSITIVITY</span>
                  <span className="text-orange-400 font-bold">{Math.round(settings.mouseSensitivity * 10000) / 10}</span>
                </div>
                <input
                  type="range"
                  min="0.001"
                  max="0.006"
                  step="0.0002"
                  value={settings.mouseSensitivity}
                  onChange={(e) => onUpdateSettings({ mouseSensitivity: Number(e.target.value) })}
                  className="accent-orange-500 w-full"
                />
              </div>

              {/* Master Volume */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-zinc-300">
                  <span>MASTER VOLUME</span>
                  <span className="text-cyan-400 font-bold">{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.masterVolume}
                  onChange={(e) => onUpdateSettings({ masterVolume: Number(e.target.value) })}
                  className="accent-cyan-500 w-full"
                />
              </div>

              {/* SFX Volume */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-zinc-300">
                  <span>SFX & GUNFIRE VOLUME</span>
                  <span className="text-cyan-400 font-bold">{Math.round(settings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.sfxVolume}
                  onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                  className="accent-cyan-500 w-full"
                />
              </div>

              {/* Music Volume */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-zinc-300">
                  <span>MUSIC VOLUME</span>
                  <span className="text-cyan-400 font-bold">{Math.round(settings.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.musicVolume}
                  onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                  className="accent-cyan-500 w-full"
                />
              </div>

              {/* Voice Volume */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-zinc-300">
                  <span>VOICE ANNOUNCEMENTS</span>
                  <span className="text-cyan-400 font-bold">{Math.round(settings.voiceVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.voiceVolume}
                  onChange={(e) => onUpdateSettings({ voiceVolume: Number(e.target.value) })}
                  className="accent-cyan-500 w-full"
                />
              </div>

              {/* Toggles */}
              <div className="pt-4 border-t border-white/10 grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showCrosshair}
                    onChange={(e) => onUpdateSettings({ showCrosshair: e.target.checked })}
                    className="accent-orange-500 w-4 h-4 rounded-xs"
                  />
                  <span>Show Crosshair</span>
                </label>

                <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.bloodEffects}
                    onChange={(e) => onUpdateSettings({ bloodEffects: e.target.checked })}
                    className="accent-red-500 w-4 h-4 rounded-xs"
                  />
                  <span>Blood & Gore Splatter</span>
                </label>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-white/10 flex justify-end">
              <button
                onClick={closeModal}
                className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs uppercase tracking-wider rounded-xs cursor-pointer shadow-lg"
              >
                APPLY & SAVE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. HOW TO PLAY & PERKS GUIDE MODAL */}
      {activeModal === 'howToPlay' && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl bg-slate-950 border border-white/20 rounded-xs shadow-2xl p-6 flex flex-col max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <Info className="w-5 h-5 text-cyan-400" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-wider uppercase text-white font-sans">
                  TACTICAL SURVIVAL GUIDE // DER RIESE
                </h2>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-xs bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Controls Guide */}
            <div className="mb-6">
              <h3 className="text-sm font-bold tracking-wider uppercase text-orange-400 font-mono mb-3">
                COMBAT CONTROLS
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
                <div className="bg-slate-900 p-2.5 rounded-xs border border-white/10">
                  <div className="text-zinc-400">Movement:</div>
                  <div className="text-white font-bold">[W][A][S][D] / [SHIFT]</div>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xs border border-white/10">
                  <div className="text-zinc-400">Aim & Shoot:</div>
                  <div className="text-white font-bold">[Left / Right Click]</div>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xs border border-white/10">
                  <div className="text-zinc-400">Interact / Buy:</div>
                  <div className="text-white font-bold">[F] Key</div>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xs border border-white/10">
                  <div className="text-zinc-400">Reload / Knife:</div>
                  <div className="text-white font-bold">[R] / [V] Key</div>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xs border border-white/10">
                  <div className="text-zinc-400">Crouch / Slide:</div>
                  <div className="text-white font-bold">[C] / [CTRL] (Run+C = Slide)</div>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xs border border-white/10">
                  <div className="text-zinc-400">Prone / Dolphin Dive:</div>
                  <div className="text-white font-bold">[X] / [Z] (Run+X/Z = Dive)</div>
                </div>
              </div>
            </div>

            {/* Perk-a-Colas Guide */}
            <div>
              <h3 className="text-sm font-bold tracking-wider uppercase text-cyan-400 font-mono mb-3">
                PERK-A-COLA VENDING MACHINES
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.values(PERKS_CATALOG).map((p) => (
                  <div key={p.id} className="bg-slate-900/80 border border-white/10 p-3 rounded-xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xs flex items-center justify-center text-white font-bold text-xs" style={{ backgroundColor: p.color }}>
                      {p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-white font-bold text-xs uppercase flex items-center justify-between">
                        <span>{p.name}</span>
                        <span className="text-amber-400 font-mono">{p.cost} PTS</span>
                      </div>
                      <p className="text-zinc-400 text-[11px] mt-0.5 leading-tight">{p.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
              <button
                onClick={closeModal}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider rounded-xs cursor-pointer"
              >
                RETURN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
