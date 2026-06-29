import React, { useEffect, useRef } from 'react';
import { GameSettings, ThemePreset } from '../types';
import { sounds } from '../utils/SoundManager';
import { Play, Settings, Keyboard, Shield, HelpCircle, Gamepad2, Info } from 'lucide-react';
import { motion } from 'motion/react';

interface MainMenuProps {
  settings: GameSettings;
  onPlay: () => void;
  onOpenOptions: () => void;
}

export default function MainMenu({ settings, onPlay, onOpenOptions }: MainMenuProps) {
  const menuStarsRef = useRef<HTMLCanvasElement>(null);

  // Background stars animation for main menu
  useEffect(() => {
    const canvas = menuStarsRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const stars: { x: number; y: number; size: number; alpha: number; speed: number }[] = [];
    for (let i = 0; i < 80; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        alpha: Math.random(),
        speed: Math.random() * 0.4 + 0.1,
      });
    }

    const animate = () => {
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw cosmic grid
      ctx.strokeStyle = settings.theme === 'emerald' ? 'rgba(16,185,129,0.04)' : 
                        settings.theme === 'magenta' ? 'rgba(217,70,239,0.04)' :
                        settings.theme === 'amber' ? 'rgba(245,158,11,0.04)' : 'rgba(6,182,212,0.04)';
      ctx.lineWidth = 1;
      const size = 60;
      for (let x = 0; x < canvas.width; x += size) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += size) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Draw twinkly stars
      ctx.fillStyle = 'white';
      stars.forEach(star => {
        star.alpha += star.speed * 0.05;
        if (star.alpha > 1 || star.alpha < 0) {
          star.speed = -star.speed;
        }
        ctx.globalAlpha = Math.max(0, Math.min(1, star.alpha));
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1.0;

      animId = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [settings.theme]);

  // Color configurations based on theme preset
  const themeColors: Record<ThemePreset, { text: string; bg: string; border: string; accent: string; glow: string; textGlow: string }> = {
    emerald: {
      text: 'text-emerald-400',
      bg: 'bg-emerald-950/30',
      border: 'border-emerald-500/50 hover:border-emerald-400',
      accent: 'bg-emerald-500 hover:bg-emerald-400 shadow-emerald-500/30',
      glow: 'shadow-[0_0_25px_rgba(16,185,129,0.25)]',
      textGlow: 'drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]',
    },
    magenta: {
      text: 'text-fuchsia-400',
      bg: 'bg-fuchsia-950/30',
      border: 'border-fuchsia-500/50 hover:border-fuchsia-400',
      accent: 'bg-fuchsia-500 hover:bg-fuchsia-400 shadow-fuchsia-500/30',
      glow: 'shadow-[0_0_25px_rgba(217,70,239,0.25)]',
      textGlow: 'drop-shadow-[0_0_10px_rgba(217,70,239,0.5)]',
    },
    amber: {
      text: 'text-amber-400',
      bg: 'bg-amber-950/30',
      border: 'border-amber-500/50 hover:border-amber-400',
      accent: 'bg-amber-500 hover:bg-amber-400 shadow-amber-500/30',
      glow: 'shadow-[0_0_25px_rgba(245,158,11,0.25)]',
      textGlow: 'drop-shadow-[0_0_10px_rgba(245,158,11,0.5)]',
    },
    blue: {
      text: 'text-cyan-400',
      bg: 'bg-cyan-950/30',
      border: 'border-cyan-500/50 hover:border-cyan-400',
      accent: 'bg-cyan-500 hover:bg-cyan-400 shadow-cyan-500/30',
      glow: 'shadow-[0_0_25px_rgba(6,182,212,0.25)]',
      textGlow: 'drop-shadow-[0_0_10px_rgba(6,182,212,0.5)]',
    },
  };

  const activeTheme = themeColors[settings.theme];

  const handleMenuPlay = () => {
    sounds.playCoin();
    onPlay();
  };

  const handleMenuOptions = () => {
    sounds.playSelect();
    onOpenOptions();
  };

  const playHoverSound = () => {
    sounds.playSelect();
  };

  return (
    <div className="relative w-full h-screen bg-neutral-950 overflow-hidden select-none flex flex-col justify-center items-center font-sans">
      {/* BACKGROUND TWINKLING STARS */}
      <canvas ref={menuStarsRef} className="absolute inset-0 z-0 pointer-events-none" />

      {/* CRT SCANLINE SHADER */}
      {settings.crtEnabled && (
        <div className="absolute inset-0 pointer-events-none z-30 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[size:100%_4px,6px_100%] opacity-50" />
      )}

      {/* VIEWPORT CONTROLLER CARD */}
      <div className="relative z-10 w-full max-w-lg px-4 flex flex-col items-center justify-center text-center">
        
        {/* LOGO CONTAINER */}
        <motion.div
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="mb-8 relative flex justify-center"
        >
          {/* Glowing backdrops for the logo */}
          <div className={`absolute -inset-4 rounded-full bg-current opacity-10 blur-xl ${activeTheme.text} animate-pulse`} />
          <img
            src="https://res.cloudinary.com/dsucg33fv/image/upload/v1782709347/logo_i8827v.png"
            alt="Game Logo"
            className={`max-w-[280px] md:max-w-[340px] h-auto object-contain relative z-10 filter ${activeTheme.textGlow}`}
            id="main-logo"
            referrerPolicy="no-referrer"
          />
        </motion.div>

        {/* FLOATING CHARACTER SPRITE PREVIEW */}
        <motion.div
          animate={{
            y: [0, -10, 0],
          }}
          transition={{
            repeat: Infinity,
            duration: 3,
            ease: "easeInOut"
          }}
          className="mb-8 flex flex-col items-center gap-1.5"
        >
          <div className="relative">
            <div className={`absolute -inset-3 rounded-full bg-white opacity-5 blur-md animate-pulse`} />
            <img
              src="https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/player.png"
              alt="Player Sprite"
              className="w-16 h-16 object-contain relative z-10 drop-shadow-[0_5px_15px_rgba(255,255,255,0.25)]"
              id="player-preview"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
            Player Character <span className={`${activeTheme.text} font-bold`}>Active</span>
          </span>
        </motion.div>

        {/* RETRO MENU CONTAINER */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className={`w-full ${activeTheme.bg} rounded-2xl border-2 ${activeTheme.border} p-6 backdrop-blur-md ${activeTheme.glow}`}
          id="menu-panel"
        >
          <div className="space-y-4">
            {/* Start Button */}
            <button
              onClick={handleMenuPlay}
              onMouseEnter={playHoverSound}
              className={`w-full py-4 rounded-xl text-neutral-950 font-sans font-black uppercase tracking-widest text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-98 ${activeTheme.accent}`}
              id="btn-play-game"
            >
              <Play className="w-5 h-5 fill-current" />
              START GAME
            </button>

            {/* Options Button */}
            <button
              onClick={handleMenuOptions}
              onMouseEnter={playHoverSound}
              className="w-full py-3.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-700 text-neutral-200 hover:text-white font-sans font-bold uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              id="btn-options"
            >
              <Settings className="w-4 h-4" />
              Options / Custom Controls
            </button>
          </div>

          {/* Quick HUD guide for buttons */}
          <div className="mt-6 pt-5 border-t border-neutral-800/80 flex justify-between items-center text-left text-[10px] font-mono text-neutral-400">
            <div>
              <span className="block text-white font-bold uppercase tracking-wide">Key Bindings</span>
              <span className="text-[9px] uppercase">Customized mappings loaded</span>
            </div>
            <div className="flex gap-2">
              <span className="px-2 py-0.5 bg-neutral-950 rounded border border-neutral-800 text-neutral-300 uppercase">
                UP: {settings.bindings.up}
              </span>
              <span className="px-2 py-0.5 bg-neutral-950 rounded border border-neutral-800 text-neutral-300 uppercase">
                ACTION: {settings.bindings.shoot}
              </span>
            </div>
          </div>
        </motion.div>

        {/* FOOTER CREDITS */}
        <div className="mt-8 flex justify-center items-center gap-2 text-[10px] font-mono text-neutral-500 uppercase tracking-wider">
          <Gamepad2 className="w-3.5 h-3.5 text-neutral-600 animate-bounce" />
          <span>HTML5 Canvas Engine</span>
          <span>•</span>
          <span>Web Audio API Synthesizer</span>
        </div>
      </div>
    </div>
  );
}
