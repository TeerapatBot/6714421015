import React, { useState, useEffect } from 'react';
import { GameSettings } from './types';
import MainMenu from './components/MainMenu';
import GameScreen from './components/GameScreen';
import OptionsMenu from './components/OptionsMenu';
import { sounds } from './utils/SoundManager';
import { AnimatePresence, motion } from 'motion/react';

// Default system configurations
const DEFAULT_SETTINGS: GameSettings = {
  bindings: {
    up: 'w',
    down: 's',
    left: 'a',
    right: 'd',
    shoot: 'p',
    dash: 'o',
  },
  playerSpeed: 6,
  playerSize: 'md',
  theme: 'emerald',
  crtEnabled: true,
  soundVolume: 0.5,
  vibrationEnabled: true,
};

export default function App() {
  const [screen, setScreen] = useState<'menu' | 'play' | 'options'>('menu');
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState<boolean>(true);

  // Load settings on bootup
  useEffect(() => {
    try {
      const stored = localStorage.getItem('retro_arcade_settings');
      if (stored) {
        const parsed = JSON.parse(stored) as GameSettings;
        // Merge with defaults to prevent crashes on schema changes
        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsed,
          bindings: {
            ...DEFAULT_SETTINGS.bindings,
            ...parsed.bindings,
          },
        });
      }
    } catch (e) {
      console.warn("Error loading settings from local storage:", e);
    } finally {
      // Small artificial load delay for nice arcade power-up experience
      const timer = setTimeout(() => {
        setLoading(false);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, []);

  // Save changes callback
  const handleSaveSettings = (newSettings: GameSettings) => {
    setSettings(newSettings);
    localStorage.setItem('retro_arcade_settings', JSON.stringify(newSettings));
    sounds.setVolume(newSettings.soundVolume);
    setScreen('menu'); // return to menu
  };

  // Color values for loading screen
  const loadingThemeColors = {
    emerald: 'text-emerald-400 border-emerald-500',
    magenta: 'text-fuchsia-400 border-fuchsia-500',
    amber: 'text-amber-400 border-amber-500',
    blue: 'text-cyan-400 border-cyan-500',
  }[settings.theme] || 'text-emerald-400 border-emerald-500';

  if (loading) {
    return (
      <div className="w-screen h-screen bg-neutral-950 flex flex-col justify-center items-center font-mono gap-4 select-none">
        <div className={`w-12 h-12 border-4 border-t-transparent rounded-full animate-spin ${loadingThemeColors}`} />
        <span className="text-xs text-neutral-400 tracking-widest uppercase animate-pulse">
          BOOTING RETRO SYSTEM...
        </span>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen bg-neutral-950 text-neutral-200 overflow-hidden relative">
      <AnimatePresence mode="wait">
        {screen === 'menu' && (
          <motion.div
            key="menu-screen"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.25 }}
            className="w-full h-full"
          >
            <MainMenu
              settings={settings}
              onPlay={() => setScreen('play')}
              onOpenOptions={() => setScreen('options')}
            />
          </motion.div>
        )}

        {screen === 'play' && (
          <motion.div
            key="play-screen"
            initial={{ opacity: 0, filter: 'blur(10px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full h-full"
          >
            <GameScreen
              settings={settings}
              onBack={() => setScreen('menu')}
            />
          </motion.div>
        )}

        {screen === 'options' && (
          <motion.div
            key="options-screen"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.25 }}
            className="w-full h-full"
          >
            <OptionsMenu
              settings={settings}
              onSave={handleSaveSettings}
              onBack={() => setScreen('menu')}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
