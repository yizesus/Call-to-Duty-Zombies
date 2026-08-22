import React, { useState } from 'react';
import { GameSettings } from './types';
import { soundEngine } from './audio/SoundEngine';
import { GameCanvas } from './components/GameCanvas';
import { BO3ZombiesMenu } from './components/BO3ZombiesMenu';

export default function App() {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [settings, setSettings] = useState<GameSettings>({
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
  });

  const handleUpdateSettings = (newSettings: Partial<GameSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      soundEngine.setVolumes(updated.masterVolume, updated.sfxVolume, updated.musicVolume);
      soundEngine.setVoiceVolume(updated.voiceVolume);
      return updated;
    });
  };

  const handleStartGame = () => {
    soundEngine.init();
    soundEngine.setVolumes(settings.masterVolume, settings.sfxVolume, settings.musicVolume);
    soundEngine.setVoiceVolume(settings.voiceVolume);
    setIsPlaying(true);
  };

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
    <BO3ZombiesMenu
      settings={settings}
      onUpdateSettings={handleUpdateSettings}
      onStartGame={handleStartGame}
    />
  );
}
