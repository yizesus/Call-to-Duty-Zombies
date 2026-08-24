import React, { useEffect, useState } from 'react';
import { GameSettings } from './types';
import { soundEngine } from './audio/SoundEngine';
import { GameCanvas } from './components/GameCanvas';
import { BO3ZombiesMenu } from './components/BO3ZombiesMenu';

const SETTINGS_STORAGE_KEY = 'cod_zombies_settings';

const DEFAULT_SETTINGS: GameSettings = {
  fov: 75,
  mouseSensitivity: 0.0022,
  masterVolume: 0.8,
  sfxVolume: 0.85,
  musicVolume: 0.65,
  voiceVolume: 0.8,
  showCrosshair: true,
  showMinimap: false,
  bloodEffects: true,
  bloom: true,
};

const loadSettings = (): GameSettings => {
  try {
    const saved = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export default function App() {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingSeconds, setLoadingSeconds] = useState<number>(5);
  const [settings, setSettings] = useState<GameSettings>(loadSettings);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage can be unavailable in private browsing or restricted contexts.
    }
  }, [settings]);

  const handleUpdateSettings = (newSettings: Partial<GameSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      soundEngine.setVolumes(updated.masterVolume, updated.sfxVolume, updated.musicVolume);
      soundEngine.setVoiceVolume(updated.voiceVolume);
      return updated;
    });
  };

  const handleStartGame = () => {
    if (isLoading) return;
    soundEngine.init();
    soundEngine.setVolumes(settings.masterVolume, settings.sfxVolume, settings.musicVolume);
    soundEngine.setVoiceVolume(settings.voiceVolume);
    setLoadingSeconds(5);
    setIsLoading(true);
  };

  useEffect(() => {
    if (!isLoading) return;

    const countdown = window.setInterval(() => {
      setLoadingSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    const loadComplete = window.setTimeout(() => {
      setIsLoading(false);
      setIsPlaying(true);
    }, 5000);

    return () => {
      window.clearInterval(countdown);
      window.clearTimeout(loadComplete);
    };
  }, [isLoading]);

  if (isPlaying) {
    return (
      <main className="w-screen h-screen overflow-hidden bg-black text-white select-none">
        <GameCanvas
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onReturnToMenu={() => setIsPlaying(false)}
        />
      </main>
    );
  }

  return (
    <>
      <BO3ZombiesMenu
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onStartGame={handleStartGame}
      />
      {isLoading && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 text-white">
          <div className="w-full max-w-md px-8 text-center font-mono">
            <div className="mb-3 text-xs tracking-[0.35em] text-orange-400">
              {settings.selectedMap === 'nacht_der_untoten'
                ? 'NACHT DER UNTOTEN // INITIALIZING'
                : 'DER RIESE // INITIALIZING'}
            </div>
            <div className="mb-6 text-3xl font-bold tracking-widest">LOADING MAP</div>
            <div className="h-1.5 overflow-hidden bg-zinc-800">
              <div
                className="h-full bg-orange-500 transition-all duration-1000"
                style={{ width: `${((5 - loadingSeconds) / 5) * 100}%` }}
              />
            </div>
            <div className="mt-3 text-xs tracking-widest text-zinc-500">{loadingSeconds} SECONDS REMAINING</div>
          </div>
        </div>
      )}
    </>
  );
}
