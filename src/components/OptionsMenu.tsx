import React, { useState, useEffect } from 'react';
import { GameSettings, KeyBindings, ThemePreset } from '../types';
import { sounds } from '../utils/SoundManager';
import { ArrowLeft, Volume2, ShieldAlert, Monitor, Keyboard, Zap, Sparkles, RefreshCw, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface OptionsMenuProps {
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
  onBack: () => void;
}

export default function OptionsMenu({ settings, onSave, onBack }: OptionsMenuProps) {
  const [currentSettings, setCurrentSettings] = useState<GameSettings>({ ...settings });
  const [activeBindingField, setActiveBindingField] = useState<keyof KeyBindings | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Sound testing
  const playTestSound = () => {
    sounds.setVolume(currentSettings.soundVolume);
    sounds.playLaser();
  };

  useEffect(() => {
    sounds.setVolume(currentSettings.soundVolume);
  }, [currentSettings.soundVolume]);

  // Key Listener for manual binding
  useEffect(() => {
    if (!activeBindingField) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      sounds.playSelect();
      
      const key = e.key;
      let displayKey = key;
      if (key === ' ') displayKey = 'Space';
      
      // Update the binding field
      setCurrentSettings((prev) => ({
        ...prev,
        bindings: {
          ...prev.bindings,
          [activeBindingField]: displayKey,
        },
      }));
      setActiveBindingField(null);
      showToast(`Bound "${displayKey}" to ${activeBindingField.toUpperCase()}`);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeBindingField]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const applyPreset = (presetType: 'wasd' | 'arrows' | 'retro') => {
    sounds.playSelect();
    let bindings: KeyBindings;
    
    if (presetType === 'wasd') {
       bindings = {
        up: 'w',
        down: 's',
        left: 'a',
        right: 'd',
        shoot: 'p',
        dash: 'o',
      };
      showToast('Applied WASD Keyboard Preset');
    } else if (presetType === 'arrows') {
      bindings = {
        up: 'ArrowUp',
        down: 'ArrowDown',
        left: 'ArrowLeft',
        right: 'ArrowRight',
        shoot: 'p',
        dash: 'o',
      };
      showToast('Applied Arrow Keys + "P" & "O" Preset');
    } else {
      bindings = {
        up: 'i',
        down: 'k',
        left: 'j',
        right: 'l',
        shoot: 'p',
        dash: 'o',
      };
      showToast('Applied Retro Console (IJKL) Preset');
    }

    setCurrentSettings((prev) => ({
      ...prev,
      bindings,
    }));
  };

  const handleReset = () => {
    sounds.playSelect();
    const defaultSettings: GameSettings = {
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
    setCurrentSettings(defaultSettings);
    showToast('Reset to Default Settings');
  };

  const handleSave = () => {
    sounds.playCoin();
    onSave(currentSettings);
  };

  // Color mappings
  const themeClasses: Record<ThemePreset, { text: string; bg: string; border: string; accent: string; glow: string }> = {
    emerald: {
      text: 'text-emerald-400',
      bg: 'bg-emerald-950/40',
      border: 'border-emerald-500/50',
      accent: 'bg-emerald-500',
      glow: 'shadow-[0_0_15px_rgba(16,185,129,0.35)]',
    },
    magenta: {
      text: 'text-fuchsia-400',
      bg: 'bg-fuchsia-950/40',
      border: 'border-fuchsia-500/50',
      accent: 'bg-fuchsia-500',
      glow: 'shadow-[0_0_15px_rgba(217,70,239,0.35)]',
    },
    amber: {
      text: 'text-amber-400',
      bg: 'bg-amber-950/40',
      border: 'border-amber-500/50',
      accent: 'bg-amber-500',
      glow: 'shadow-[0_0_15px_rgba(245,158,11,0.35)]',
    },
    blue: {
      text: 'text-cyan-400',
      bg: 'bg-cyan-950/40',
      border: 'border-cyan-500/50',
      accent: 'bg-cyan-500',
      glow: 'shadow-[0_0_15px_rgba(6,182,212,0.35)]',
    },
  };

  const activeTheme = themeClasses[currentSettings.theme];

  return (
    <div className="relative min-h-screen bg-neutral-950 text-neutral-200 font-sans p-4 md:p-8 flex flex-col justify-center items-center overflow-y-auto">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-lg border ${activeTheme.bg} ${activeTheme.border} ${activeTheme.text} font-mono text-sm shadow-lg`}
            id="toast-notification"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className={`w-full max-w-4xl bg-neutral-900/90 rounded-2xl border-2 ${activeTheme.border} p-6 md:p-8 backdrop-blur-xl ${activeTheme.glow} relative`}
        id="options-panel"
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-8 border-b border-neutral-800 pb-4">
          <div className="flex items-center gap-3">
            <Keyboard className={`w-8 h-8 ${activeTheme.text}`} />
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-wider font-sans uppercase">
                Arcade Settings
              </h1>
              <p className="text-xs text-neutral-400 font-mono">Customize controls & system preferences</p>
            </div>
          </div>

          <button
            onClick={() => { sounds.playSelect(); onBack(); }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 hover:text-white transition-colors text-sm font-mono"
            id="back-button"
          >
            <ArrowLeft className="w-4 h-4" />
            BACK
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* LEFT COLUMN: CONTROL BINDINGS */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <Keyboard className={`w-5 h-5 ${activeTheme.text}`} />
              <h2 className="text-lg font-bold uppercase tracking-wide font-sans">
                Controls Customization
              </h2>
            </div>

            {/* Presets */}
            <div className="bg-neutral-950/60 p-4 rounded-xl border border-neutral-800/80">
              <span className="block text-xs font-mono text-neutral-400 mb-3 uppercase tracking-wider">
                Select Standard Presets
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => applyPreset('wasd')}
                  className="px-2 py-2 bg-neutral-900 border border-neutral-800 rounded-lg hover:border-neutral-600 font-mono text-xs text-neutral-300 transition-colors uppercase active:scale-95"
                  id="preset-wasd"
                >
                  WASD + Space
                </button>
                <button
                  onClick={() => applyPreset('arrows')}
                  className="px-2 py-2 bg-neutral-900 border border-neutral-800 rounded-lg hover:border-neutral-600 font-mono text-xs text-neutral-300 transition-colors uppercase active:scale-95"
                  id="preset-arrows"
                >
                  Arrows + G
                </button>
                <button
                  onClick={() => applyPreset('retro')}
                  className="px-2 py-2 bg-neutral-900 border border-neutral-800 rounded-lg hover:border-neutral-600 font-mono text-xs text-neutral-300 transition-colors uppercase active:scale-95"
                  id="preset-retro"
                >
                  Retro IJKL
                </button>
              </div>
            </div>

            {/* Keybind items */}
            <div className="space-y-2.5 bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50">
              <div className="grid grid-cols-2 gap-3">
                {Object.keys(currentSettings.bindings).map((field) => {
                  const keyField = field as keyof KeyBindings;
                  const value = currentSettings.bindings[keyField];
                  const isBindingThis = activeBindingField === keyField;

                  return (
                    <div key={keyField} className="flex flex-col gap-1">
                      <label className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                        {keyField === 'shoot' ? 'PUNCH / ATTACK' : keyField === 'dash' ? 'BURST ULTIMATE' : keyField}
                      </label>
                      <button
                        onClick={() => {
                          sounds.playSelect();
                          setActiveBindingField(isBindingThis ? null : keyField);
                        }}
                        className={`w-full py-2.5 px-3 rounded-lg border font-mono text-sm transition-all flex justify-between items-center ${
                          isBindingThis
                            ? `bg-neutral-800 ${activeTheme.border} text-white animate-pulse`
                            : 'bg-neutral-900/80 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                        }`}
                        id={`bind-${keyField}`}
                      >
                        <span className="capitalize">{keyField}</span>
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${isBindingThis ? activeTheme.text : 'bg-neutral-950 text-neutral-400 border border-neutral-800'}`}>
                          {isBindingThis ? 'PRESS...' : value}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
              <p className="text-[10px] text-neutral-500 font-mono mt-2 text-center">
                *Click a field and press any keyboard key to change it.
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: PREFERENCES */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <Monitor className={`w-5 h-5 ${activeTheme.text}`} />
              <h2 className="text-lg font-bold uppercase tracking-wide font-sans">
                Gameplay Settings
              </h2>
            </div>

            {/* Speed & Size Settings */}
            <div className="space-y-4 bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50">
              {/* Speed Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-neutral-400 uppercase tracking-wider">Character Movement Speed</span>
                  <span className={`${activeTheme.text} font-bold`}>{currentSettings.playerSpeed}x</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="12"
                  value={currentSettings.playerSpeed}
                  onChange={(e) => {
                    setCurrentSettings((prev) => ({
                      ...prev,
                      playerSpeed: parseInt(e.target.value),
                    }));
                  }}
                  className={`w-full accent-neutral-200 cursor-pointer h-1 bg-neutral-800 rounded-lg appearance-none`}
                  id="speed-slider"
                />
              </div>

              {/* Player Size Selection */}
              <div className="space-y-2">
                <span className="block text-xs font-mono text-neutral-400 uppercase tracking-wider">Player Sprite Size</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['sm', 'md', 'lg'] as const).map((size) => (
                    <button
                      key={size}
                      onClick={() => {
                        sounds.playSelect();
                        setCurrentSettings((prev) => ({ ...prev, playerSize: size }));
                      }}
                      className={`py-2 px-3 rounded-lg font-mono text-xs uppercase border transition-all ${
                        currentSettings.playerSize === size
                          ? `${activeTheme.text} ${activeTheme.border} bg-neutral-900`
                          : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                      }`}
                      id={`size-${size}`}
                    >
                      {size === 'sm' ? 'Small (32px)' : size === 'md' ? 'Medium (48px)' : 'Large (64px)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Audio & Video Toggles */}
            <div className="space-y-4 bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50">
              {/* Sound volume slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-neutral-400 uppercase tracking-wider flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" /> Sound FX Volume
                  </span>
                  <button
                    onClick={playTestSound}
                    className="text-[10px] bg-neutral-800 px-2 py-0.5 rounded border border-neutral-700 hover:bg-neutral-700 text-neutral-300"
                    id="sound-test"
                  >
                    TEST
                  </button>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={currentSettings.soundVolume}
                  onChange={(e) => {
                    setCurrentSettings((prev) => ({
                      ...prev,
                      soundVolume: parseFloat(e.target.value),
                    }));
                  }}
                  className="w-full accent-neutral-200 cursor-pointer h-1 bg-neutral-800 rounded-lg appearance-none"
                  id="volume-slider"
                />
              </div>

              {/* Themes Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-mono text-neutral-400 uppercase tracking-wider">Arcade Theme Color</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['emerald', 'magenta', 'amber', 'blue'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        sounds.playSelect();
                        setCurrentSettings((prev) => ({ ...prev, theme: t }));
                      }}
                      className={`py-1.5 px-1 rounded-lg text-[10px] font-mono uppercase border transition-all ${
                        currentSettings.theme === t
                          ? 'bg-neutral-900 border-white text-white'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                      }`}
                      id={`theme-${t}`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span className={`w-3 h-3 rounded-full ${
                          t === 'emerald' ? 'bg-emerald-500' : t === 'magenta' ? 'bg-fuchsia-500' : t === 'amber' ? 'bg-amber-500' : 'bg-cyan-500'
                        }`} />
                        <span>{t}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* CRT Shader Mode */}
              <div className="flex justify-between items-center pt-2 border-t border-neutral-800/50">
                <div className="flex flex-col">
                  <span className="text-xs font-mono text-neutral-200 uppercase tracking-wide">CRT Scanline Shader</span>
                  <span className="text-[10px] text-neutral-500 font-mono">Retro curved scanline filter</span>
                </div>
                <button
                  onClick={() => {
                    sounds.playSelect();
                    setCurrentSettings((prev) => ({ ...prev, crtEnabled: !prev.crtEnabled }));
                  }}
                  className={`w-14 h-7 rounded-full transition-colors relative flex items-center p-1 cursor-pointer ${
                    currentSettings.crtEnabled ? activeTheme.accent : 'bg-neutral-800'
                  }`}
                  id="crt-toggle"
                >
                  <div
                    className={`w-5 h-5 bg-neutral-950 rounded-full shadow-md transition-transform duration-200 ${
                      currentSettings.crtEnabled ? 'translate-x-7' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="flex justify-end gap-3 mt-8 pt-5 border-t border-neutral-800">
          <button
            onClick={handleReset}
            className="px-4 py-2 border border-neutral-800 bg-neutral-950 hover:bg-neutral-900 hover:border-neutral-700 rounded-lg text-xs font-mono uppercase tracking-wider text-neutral-400 hover:text-neutral-200 transition-colors flex items-center gap-2 active:scale-95"
            id="reset-settings"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            onClick={handleSave}
            className={`px-6 py-2.5 rounded-lg text-xs font-mono uppercase tracking-widest text-neutral-950 font-bold hover:brightness-110 active:scale-95 transition-all ${activeTheme.accent}`}
            id="save-settings"
          >
            SAVE CHANGES
          </button>
        </div>
      </motion.div>
    </div>
  );
}
