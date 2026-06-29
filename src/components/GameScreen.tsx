import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameSettings, PlayerStats, ThemePreset } from '../types';
import { sounds } from '../utils/SoundManager';
import { Trophy, Shield, Zap, RotateCcw, ArrowLeft, Play, Pause, Keyboard, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GameScreenProps {
  settings: GameSettings;
  onBack: () => void;
}

// Internal structures for 3D objects
interface Enemy3D {
  mesh: THREE.Mesh;
  vx: number;
  vz: number;
  radius: number;
  maxHealth: number;
  health: number;
  color: string;
  hitsTaken: number;
  damageBlinkTime: number;
  attackBlinkTime: number;
  isDefeated: boolean;
  defeatTime: number;
  frameIndex: number;
  animTime: number;
  facingLeft: boolean;
  individualTex: THREE.Texture;
}

interface Collectible3D {
  mesh: THREE.Mesh;
  type: 'coin' | 'energy' | 'shield';
  radius: number;
  pulseTime: number;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Shockwave3D {
  mesh: THREE.Mesh;
  radius: number;
  maxRadius: number;
  speed: number;
  opacity: number;
}

interface AttackSlash3D {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface Boss3D {
  mesh: THREE.Mesh;
  maxHealth: number;
  health: number;
  hitsTaken: number;
  damageBlinkTime: number;
  isDefeated: boolean;
  defeatTime: number;
  frameIndex: number;
  animTime: number;
  facingLeft: boolean;
  individualTex: THREE.Texture;
  state: 'idle' | 'dashing' | 'warning' | 'shooting';
  stateTimer: number;
  targetPos: THREE.Vector3;
  pulseScaleDir: number;
  scaleFactor: number;
  attackCooldown: number;
}

interface Fireball3D {
  mesh: THREE.Mesh;
  warningMesh: THREE.Mesh;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  progress: number;
  speed: number;
  radius: number;
}

interface WarpPortal3D {
  mesh: THREE.Mesh;
  radius: number;
  isActive: boolean;
}

interface Npc3D {
  mesh: THREE.Mesh;
  speed: number;
  frameIndex: number;
  animTime: number;
  individualTex: THREE.Texture;
  facingLeft: boolean;
  hasArrived: boolean;
}

export default function GameScreen({ settings, onBack }: GameScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // States
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [stats, setStats] = useState<PlayerStats>({
    score: 0,
    highScore: parseInt(localStorage.getItem('retro_arcade_highscore') || '0'),
    health: 5,
    energy: 100,
  });
  const [showHelp, setShowHelp] = useState<boolean>(true);

  // Boss & Portal States
  const [defeatedCount, setDefeatedCount] = useState<number>(0);
  const [bossSpawned, setBossSpawned] = useState<boolean>(false);
  const [bossHealth, setBossHealth] = useState<number | null>(null);
  const [bossMaxHealth] = useState<number>(100);
  const [isWarpActive, setIsWarpActive] = useState<boolean>(false);
  const [endingReached, setEndingReached] = useState<boolean>(false);
  const [dialogStep, setDialogStep] = useState<number>(0);
  const [endingFrame, setEndingFrame] = useState<number>(0);

  const dialogueLines = [
    {
      speaker: 'NPC',
      name: '👑 อัศวินพาลาดิน (Paladin NPC)',
      text: 'ยินดีด้วยนะผู้กล้า! ในที่สุดเจ้าก็ปราบราชาปีศาจผู้ชั่วร้ายลงได้สำเร็จ ข้าซาบซึ้งใจยิ่งนัก!',
    },
    {
      speaker: 'PLAYER',
      name: '⚡ ผู้กล้า (Player)',
      text: 'ฮะฮ่า! ขอบคุณมาก เจ้าปีศาจตึงมือทีเดียว แต่ก็ต้านทานพลังหมัดและแรงกระแทกของฉันไม่ไหวหรอก!',
    },
    {
      speaker: 'NPC',
      name: '👑 อัศวินพาลาดิน (Paladin NPC)',
      text: 'วิทยายุทธ์ ท่าชก และคลื่นกระแทกอัดพื้นของท่านช่างทรงอานุภาพวิเศษสุด! ดินแดนแห่งนี้ได้พบกับแสงสว่างอีกครั้ง!',
    },
    {
      speaker: 'PLAYER',
      name: '⚡ ผู้กล้า (Player)',
      text: 'ดีใจที่ได้ช่วยเหลือชาวเมืองนะ หวังว่าความสงบสุขและความสุขจะอยู่กับพวกคุณตลอดไป!',
    },
    {
      speaker: 'NPC',
      name: '👑 อัศวินพาลาดิน (Paladin NPC)',
      text: 'แน่นอนที่สุด! พวกเราจะสลักชื่อของท่านไว้บนแท่นศิลาจารึกเกียรติยศ และจะสรรเสริญความเก่งกาจนี้สืบไป!',
    },
    {
      speaker: 'PLAYER',
      name: '⚡ ผู้กล้า (Player)',
      text: 'ฮั่นแน่ เกรงใจจังเลยล่ะ! ขอบใจในน้ำใจอันแสนอบอุ่นและการสนับสนุนของชาวเมืองทุกคนนะ',
    },
    {
      speaker: 'NPC',
      name: '👑 อัศวินพาลาดิน (Paladin NPC)',
      text: 'และเพื่อเฉลิมฉลองชัยชนะครั้งประวัติศาสตร์นี้ ประตู Warp มิติเวทมนตร์ได้เปิดทางให้คุณเดินทางกลับสู่โลกของคุณได้อย่างปลอดภัยแล้ว!',
    },
    {
      speaker: 'PLAYER',
      name: '⚡ ผู้กล้า (Player)',
      text: 'ลาก่อนนะเพื่อนยาก! หากดินแดนนี้มีภัยพิบัติร้ายเข้ามาอีกเมื่อไหร่ อย่าลืมส่งสัญญาณเรียกฉันล่ะ! บ๊ายบาย!',
    }
  ];

  // References for game loop to avoid React render delay
  const statsRef = useRef<PlayerStats>({ ...stats });
  const isPlayingRef = useRef<boolean>(true);
  const isGameOverRef = useRef<boolean>(false);
  const keysPressed = useRef<Record<string, boolean>>({});

  const defeatedCountRef = useRef<number>(0);
  const bossSpawnedRef = useRef<boolean>(false);
  const bossRef = useRef<Boss3D | null>(null);
  const fireballsRef = useRef<Fireball3D[]>([]);
  const warpPortalRef = useRef<WarpPortal3D | null>(null);
  const npcRef = useRef<Npc3D | null>(null);
  const endingReachedRef = useRef<boolean>(false);
  const needSceneResetRef = useRef<boolean>(false);
  
  // Player state trackers
  const playerPos = useRef({ x: 0, y: 0, z: 0, vx: 0, vz: 0, facingLeft: false });
  const playerActionState = useRef<'idle' | 'walk' | 'attack' | 'dance'>('idle');
  const playerFrameIndex = useRef<number>(0);
  const playerAnimTime = useRef<number>(0);
  const lastAttackTime = useRef<number>(0);
  const lastUltimateTime = useRef<number>(0);
  const lastDamageTime = useRef<number>(0);

  // Sync refs with React state
  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    isGameOverRef.current = isGameOver;
  }, [isGameOver]);

  // Frame timer for the ending dialog sprite animations
  useEffect(() => {
    if (!endingReached) return;
    const interval = setInterval(() => {
      setEndingFrame((f) => (f + 1) % 4);
    }, 150);
    return () => clearInterval(interval);
  }, [endingReached]);

  // Handle customizable key listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const code = e.code.toLowerCase();
      
      keysPressed.current[key] = true;
      keysPressed.current[code] = true;
      if (e.key === ' ') keysPressed.current['space'] = true;

      // Prevent default scrolling for game keys
      const gameKeys = [
        'space', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
        'keyw', 'keya', 'keys', 'keyd', 'keyp', 'keyo',
        settings.bindings.up.toLowerCase(),
        settings.bindings.down.toLowerCase(),
        settings.bindings.left.toLowerCase(),
        settings.bindings.right.toLowerCase(),
        settings.bindings.shoot.toLowerCase(),
        settings.bindings.dash.toLowerCase(),
      ];
      if (gameKeys.includes(key) || gameKeys.includes(code)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const code = e.code.toLowerCase();
      keysPressed.current[key] = false;
      keysPressed.current[code] = false;
      if (e.key === ' ') keysPressed.current['space'] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [settings.bindings]);

  // Core 3D Three.js Engine Lifecycle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // --- 1. SETUP THREE.JS SCENE & RENDERER ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#030303');
    scene.fog = new THREE.FogExp2('#030303', 0.04);

    const camera = new THREE.PerspectiveCamera(
      45,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      100
    );
    // Position the camera above and behind the player looking down
    camera.position.set(0, 7.5, 11);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;

    // --- 2. LIGHTING SETUP ---
    const ambientLight = new THREE.AmbientLight('#ffffff', 0.5);
    scene.add(ambientLight);

    const themeColorHex = 
      settings.theme === 'emerald' ? '#10b981' : 
      settings.theme === 'magenta' ? '#d946ef' : 
      settings.theme === 'amber' ? '#f59e0b' : '#06b6d4';

    const directionalLight = new THREE.DirectionalLight('#ffffff', 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Glowing PointLight centered around the player
    const playerLight = new THREE.PointLight(themeColorHex, 1.8, 12);
    playerLight.position.set(0, 1, 0);
    scene.add(playerLight);

    // --- 3. GROUND SETUP (Tiled plane 50x50) ---
    const groundGeo = new THREE.PlaneGeometry(50, 50);
    const textureLoader = new THREE.TextureLoader();
    
    // Load requested custom ground texture
    const groundTex = textureLoader.load(
      'https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/ground_d1kjrx.png',
      (texture) => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        // Tile the ground texture small as requested
        texture.repeat.set(20, 20);
        texture.needsUpdate = true;
      }
    );

    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.85,
      metalness: 0.15,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Neon glowing grid slightly above ground for that hyper-retro feel
    const gridHelper = new THREE.GridHelper(50, 50, themeColorHex, '#262626');
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // --- 4. PLAYER 2D BILLBOARD SPRITE ---
    const playerTex = textureLoader.load(
      'https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/player.png',
      (tex) => {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.repeat.set(0.25, 0.25); // 4x4 frames
        tex.needsUpdate = true;
      }
    );

    // Sprite mesh using PlaneGeometry so we can rotate it on Y axis to face camera
    const playerSizeMultiplier = settings.playerSize === 'sm' ? 1.2 : settings.playerSize === 'md' ? 1.7 : 2.2;
    const playerGeo = new THREE.PlaneGeometry(playerSizeMultiplier, playerSizeMultiplier);
    const playerMat = new THREE.MeshBasicMaterial({
      map: playerTex,
      transparent: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });
    const playerMesh = new THREE.Mesh(playerGeo, playerMat);
    playerMesh.position.set(0, playerSizeMultiplier / 2, 0);
    scene.add(playerMesh);

    // Load Potion Item texture (256x256 single frame)
    const potionTex = textureLoader.load(
      'https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/potion.png',
      (tex) => {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.needsUpdate = true;
      }
    );

    const potionGeo = new THREE.PlaneGeometry(0.85, 0.85);
    const potionMat = new THREE.MeshBasicMaterial({
      map: potionTex,
      transparent: true,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
    });

    // Load Enemy texture (256x256px with 4 frames horizontally, 2 rows vertically)
    const enemyTex = textureLoader.load(
      'https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/enemy.png',
      (tex) => {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.repeat.set(0.25, 0.5); // 4 columns, 2 rows
        tex.needsUpdate = true;
      }
    );

    const enemyGeoShared = new THREE.PlaneGeometry(1.6, 1.6);

    // Load Boss texture (256x256px with 4 frames horizontally, 2 rows vertically)
    const bossTex = textureLoader.load(
      'https://res.cloudinary.com/dsucg33fv/image/upload/v1782709455/boss_e8jti1.png',
      (tex) => {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.repeat.set(0.25, 0.5); // 4 columns, 2 rows
        tex.needsUpdate = true;
      }
    );

    const bossGeo = new THREE.PlaneGeometry(3.2, 3.2);

    // Load NPC texture (256x256px with 4 frames horizontally, 2 rows vertically)
    const npcTex = textureLoader.load(
      'https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/npc1_pdraha.png',
      (tex) => {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.repeat.set(0.25, 0.5); // 4 columns, 2 rows
        tex.needsUpdate = true;
      }
    );

    const npcGeo = new THREE.PlaneGeometry(1.6, 1.6);

    // Dynamic arrays for 3D elements
    const enemies: Enemy3D[] = [];
    const collectibles: Collectible3D[] = [];
    const particles: Particle3D[] = [];
    const shockwaves: Shockwave3D[] = [];
    const slashes: AttackSlash3D[] = [];

    // Helper: Spawn 3D particles on hits or pick ups
    const spawnExplosion3D = (pos: THREE.Vector3, colorStr: string, count = 12) => {
      const pColor = new THREE.Color(colorStr);
      const pGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
      const pMat = new THREE.MeshBasicMaterial({ color: pColor, transparent: true });

      for (let i = 0; i < count; i++) {
        const pMesh = new THREE.Mesh(pGeo, pMat);
        pMesh.position.copy(pos);
        scene.add(pMesh);

        particles.push({
          mesh: pMesh,
          vx: (Math.random() - 0.5) * 5,
          vy: Math.random() * 4 + 1,
          vz: (Math.random() - 0.5) * 5,
          life: 1.0,
          maxLife: 25 + Math.random() * 15,
          color: colorStr,
        });
      }
    };

    // --- 5. INITIALIZE ENEMIES & COLLECTIBLES IN 3D SPACE ---
    // Spawn initial collectibles (potions using item.png)
    const spawnCollectible = () => {
      const mesh = new THREE.Mesh(potionGeo, potionMat);
      mesh.position.set(
        (Math.random() - 0.5) * 44,
        0.4,
        (Math.random() - 0.5) * 44
      );
      scene.add(mesh);

      collectibles.push({
        mesh,
        type: 'shield', // using 'shield' representation for the potion item
        radius: 0.55,
        pulseTime: Math.random() * 100,
      });
    };

    // Pre-populate field with collectibles
    for (let i = 0; i < 15; i++) {
      spawnCollectible();
    }

    // Spawn Enemy sprite billboards using enemy.png
    const spawnEnemy = () => {
      const colors = ['#f43f5e', '#d946ef', '#f59e0b', '#06b6d4'];
      const enemyColor = colors[Math.floor(Math.random() * colors.length)];
      
      const individualTex = enemyTex.clone();
      individualTex.needsUpdate = true;

      const enemyMat = new THREE.MeshStandardMaterial({
        map: individualTex,
        transparent: true,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        roughness: 0.2,
        metalness: 0.1,
      });

      const mesh = new THREE.Mesh(enemyGeoShared, enemyMat);
      // Spawn at the perimeter of the field (all directions / 360 degrees)
      const angle = Math.random() * Math.PI * 2;
      const spawnRadius = 24.2;
      const ex = Math.cos(angle) * spawnRadius;
      const ez = Math.sin(angle) * spawnRadius;

      mesh.position.set(ex, 0.8, ez); // height is 0.8 so its feet touch the floor
      scene.add(mesh);

      // Slow wandering speed vector
      const speed = Math.random() * 1.5 + 1.2;
      const moveAngle = Math.random() * Math.PI * 2;

      enemies.push({
        mesh,
        vx: Math.cos(moveAngle) * speed,
        vz: Math.sin(moveAngle) * speed,
        radius: 0.65,
        maxHealth: 100,
        health: 100,
        color: enemyColor,
        hitsTaken: 0,
        damageBlinkTime: 0,
        attackBlinkTime: 0,
        isDefeated: false,
        defeatTime: 0,
        frameIndex: Math.floor(Math.random() * 4),
        animTime: Math.random() * 0.2,
        facingLeft: Math.random() > 0.5,
        individualTex,
      });
    };

    // Pre-populate enemies
    for (let i = 0; i < 12; i++) {
      spawnEnemy();
    }

    // Randomized 1-3s spawning from all directions
    let spawnTimeoutId: any = null;
    const scheduleNextEnemySpawn = () => {
      if (isPlayingRef.current && !isGameOverRef.current) {
        if (enemies.length < 25) {
          spawnEnemy();
        }
        if (collectibles.length < 25 && Math.random() > 0.4) {
          spawnCollectible();
        }
      }
      const delay = 1000 + Math.random() * 2000; // 1 to 3 seconds
      spawnTimeoutId = setTimeout(scheduleNextEnemySpawn, delay);
    };
    scheduleNextEnemySpawn();

    // --- 6. CORE GAME ANIMATION LOOP ---
    const clock = new THREE.Clock();

    const animate = () => {
      const delta = Math.min(clock.getDelta(), 0.1); // Cap delta to prevent huge jumps

      if (needSceneResetRef.current) {
        needSceneResetRef.current = false;

        // Remove and dispose enemies
        enemies.forEach(e => {
          scene.remove(e.mesh);
          e.mesh.geometry.dispose();
          (e.mesh.material as THREE.Material).dispose();
        });
        enemies.length = 0;

        // Remove and dispose collectibles
        collectibles.forEach(c => {
          scene.remove(c.mesh);
          c.mesh.geometry.dispose();
          (c.mesh.material as THREE.Material).dispose();
        });
        collectibles.length = 0;

        // Remove and dispose fireballs
        fireballsRef.current.forEach(fb => {
          scene.remove(fb.mesh);
          scene.remove(fb.warningMesh);
          fb.mesh.geometry.dispose();
          (fb.mesh.material as THREE.Material).dispose();
          fb.warningMesh.geometry.dispose();
          (fb.warningMesh.material as THREE.Material).dispose();
        });
        fireballsRef.current = [];

        // Remove and dispose boss if exists
        if (bossRef.current) {
          scene.remove(bossRef.current.mesh);
          bossRef.current.mesh.geometry.dispose();
          (bossRef.current.mesh.material as THREE.Material).dispose();
          bossRef.current = null;
        }

        // Remove and dispose NPC if exists
        if (npcRef.current) {
          scene.remove(npcRef.current.mesh);
          npcRef.current.mesh.geometry.dispose();
          (npcRef.current.mesh.material as THREE.Material).dispose();
          npcRef.current = null;
        }

        // Remove and dispose portal if exists
        if (warpPortalRef.current) {
          scene.remove(warpPortalRef.current.mesh);
          warpPortalRef.current.mesh.geometry.dispose();
          (warpPortalRef.current.mesh.material as THREE.Material).dispose();
          warpPortalRef.current = null;
        }

        // Reset player position to center
        playerMesh.position.set(0, playerSizeMultiplier / 2, 0);
        playerPos.current = { x: 0, y: 0, z: 0, vx: 0, vz: 0, facingLeft: false };

        // Re-populate initial enemies
        for (let i = 0; i < 12; i++) {
          spawnEnemy();
        }
      }

      if (isPlayingRef.current && !isGameOverRef.current) {
        // Reusable enemy damage, double-hit, knockback, and defeat sequence function
        const damageEnemy = (enemy: Enemy3D, impactDirX: number) => {
          if (enemy.isDefeated) return;

          sounds.playHit();

          if (enemy.hitsTaken === 0) {
            // First hit: knock back opposite to the direction they were walking
            enemy.hitsTaken = 1;
            enemy.damageBlinkTime = 0.4;
            spawnExplosion3D(enemy.mesh.position, '#ffffff', 14);

            const speedLen = Math.hypot(enemy.vx, enemy.vz);
            if (speedLen > 0.1) {
              // Knock back backward relative to their movement direction
              enemy.mesh.position.x -= (enemy.vx / speedLen) * 3.5;
              enemy.mesh.position.z -= (enemy.vz / speedLen) * 3.5;
            } else {
              // Fallback to pushback along impact direction
              enemy.mesh.position.x += impactDirX * 3.0;
            }
          } else {
            // Second hit: defeated sequence (flash white, fly high out of bounds, spin, shrink, disappear)
            enemy.isDefeated = true;
            enemy.defeatTime = 0;
            // Launch velocity (fly up and outward)
            const angle = Math.atan2(enemy.mesh.position.z - playerMesh.position.z, enemy.mesh.position.x - playerMesh.position.x);
            enemy.vx = Math.cos(angle) * 15.0;
            enemy.vz = Math.sin(angle) * 15.0;
            spawnExplosion3D(enemy.mesh.position, '#ffffff', 24);
          }
        };

        const triggerBossSpawn = () => {
          if (bossSpawnedRef.current) return;
          bossSpawnedRef.current = true;
          setBossSpawned(true);
          setBossHealth(100);

          // Clone boss texture so it has its own offsets
          const individualTex = bossTex.clone();
          individualTex.needsUpdate = true;

          const bossMat = new THREE.MeshStandardMaterial({
            map: individualTex,
            transparent: true,
            alphaTest: 0.45,
            side: THREE.DoubleSide,
            roughness: 0.2,
            metalness: 0.1,
          });

          const mesh = new THREE.Mesh(bossGeo, bossMat);
          mesh.position.set(0, 5.0, -15); // Spawn in the upper middle area, floating
          scene.add(mesh);

          bossRef.current = {
            mesh,
            maxHealth: 100,
            health: 100,
            hitsTaken: 0,
            damageBlinkTime: 0,
            isDefeated: false,
            defeatTime: 0,
            frameIndex: 0,
            animTime: 0,
            facingLeft: false,
            individualTex,
            state: 'idle',
            stateTimer: 2.0, // starts idle for 2 seconds
            targetPos: new THREE.Vector3(0, 2.5, -15),
            pulseScaleDir: 1,
            scaleFactor: 1.0,
            attackCooldown: 1.5,
          };

          // Play dramatic entry alert
          sounds.playPowerup();
          spawnExplosion3D(mesh.position, '#ec4899', 35);
        };

        const damageBoss = (impactDirX: number) => {
          const boss = bossRef.current;
          if (!boss || boss.isDefeated) return;

          sounds.playHit();
          boss.damageBlinkTime = 0.4;
          spawnExplosion3D(boss.mesh.position, '#ffffff', 20);

          // Boss takes 10 HP per punch
          boss.health = Math.max(0, boss.health - 10);
          setBossHealth(boss.health);

          // Push boss slightly
          boss.mesh.position.x += impactDirX * 0.4;

          if (boss.health <= 0) {
            // Boss is defeated!
            boss.isDefeated = true;
            boss.defeatTime = 0;
            spawnExplosion3D(boss.mesh.position, '#ec4899', 40);
          }
        };

        const launchFireball = (startPos: THREE.Vector3) => {
          // Play sounds
          if (sounds.playLaser) {
            sounds.playLaser();
          } else if (sounds.playCoin) {
            sounds.playCoin();
          }

          // Fireball target: Player position + a bit of random offset to make it look scattered
          const targetX = playerMesh.position.x + (Math.random() - 0.5) * 5.0;
          const targetZ = playerMesh.position.z + (Math.random() - 0.5) * 5.0;

          // 1. Fireball mesh
          const fbGeo = new THREE.SphereGeometry(0.38, 12, 12);
          const fbMat = new THREE.MeshStandardMaterial({
            color: '#f97316',
            emissive: '#ef4444',
            emissiveIntensity: 2.0,
          });
          const fbMesh = new THREE.Mesh(fbGeo, fbMat);
          fbMesh.position.copy(startPos);
          scene.add(fbMesh);

          // 2. Red target warning circle on floor
          const ringGeo = new THREE.RingGeometry(0.65, 0.75, 16);
          const ringMat = new THREE.MeshBasicMaterial({
            color: '#f43f5e',
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.8,
          });
          const ringMesh = new THREE.Mesh(ringGeo, ringMat);
          ringMesh.rotation.x = -Math.PI / 2;
          ringMesh.position.set(targetX, 0.05, targetZ);
          scene.add(ringMesh);

          fireballsRef.current.push({
            mesh: fbMesh,
            warningMesh: ringMesh,
            startX: startPos.x,
            startZ: startPos.z,
            targetX,
            targetZ,
            progress: 0,
            speed: 1.1 + Math.random() * 0.3, // perfect speed giving dodge reaction window
            radius: 0.6,
          });
        };

        const spawnWarpPortal = (x: number, z: number) => {
          const portalGeo = new THREE.TorusGeometry(1.2, 0.15, 16, 100);
          const portalMat = new THREE.MeshStandardMaterial({
            color: '#8b5cf6',
            emissive: '#d946ef',
            emissiveIntensity: 3.0,
            roughness: 0.1,
          });
          const portalMesh = new THREE.Mesh(portalGeo, portalMat);
          portalMesh.position.set(x, 1.4, z);
          scene.add(portalMesh);

          warpPortalRef.current = {
            mesh: portalMesh,
            radius: 1.5,
            isActive: true,
          };

          setIsWarpActive(true);
          spawnExplosion3D(portalMesh.position, '#a855f7', 35);
        };

        const spawnNpc3D = (x: number, z: number) => {
          if (npcRef.current) return;
          const individualTex = npcTex.clone();
          individualTex.needsUpdate = true;
          const mat = new THREE.MeshStandardMaterial({
            map: individualTex,
            transparent: true,
            alphaTest: 0.45,
            side: THREE.DoubleSide,
            roughness: 0.2,
            metalness: 0.1,
          });
          const mesh = new THREE.Mesh(npcGeo, mat);
          // Spawn the NPC slightly offset so they can walk in towards the player
          mesh.position.set(x + 5.0, 0.8, z + 5.0);
          scene.add(mesh);

          npcRef.current = {
            mesh,
            speed: 3.0,
            frameIndex: 0,
            animTime: 0,
            individualTex,
            facingLeft: true,
            hasArrived: false,
          };

          spawnExplosion3D(mesh.position, '#a855f7', 15);
        };

        // --- A. PROCESS KEYBOARD CONTROLS FOR 8-DIRECTIONAL MOVEMENT ---
        let dx = 0;
        let dz = 0;

        const checkKey = (keyName: string) => {
          const lower = keyName.toLowerCase();
          return keysPressed.current[lower] || false;
        };

        // Custom keyboard mappings or default WASD / Arrow presets
        if (checkKey(settings.bindings.up) || checkKey('arrowup')) dz -= 1;
        if (checkKey(settings.bindings.down) || checkKey('arrowdown')) dz += 1;
        if (checkKey(settings.bindings.left) || checkKey('arrowleft')) dx -= 1;
        if (checkKey(settings.bindings.right) || checkKey('arrowright')) dx += 1;

        // Determine if walking state is active
        const isMoving = dx !== 0 || dz !== 0;

        // Set action row state
        // Row Indices: Idle = 3, Walk = 2, Attack = 1, Dance = 0
        let targetRow = 3; // Default Idle
        playerActionState.current = 'idle';

        if (isMoving) {
          playerActionState.current = 'walk';
          targetRow = 2;

          // Normalize vector for uniform speed in diagonals (8-directional)
          const len = Math.hypot(dx, dz);
          dx /= len;
          dz /= len;

          // Set direction for horizontal sprite flipping
          if (dx < 0) playerPos.current.facingLeft = true;
          if (dx > 0) playerPos.current.facingLeft = false;

          // Multiplier for movement speeds
          const moveSpeed = settings.playerSpeed * 0.9;
          playerPos.current.vx = dx * moveSpeed;
          playerPos.current.vz = dz * moveSpeed;
        } else {
          playerPos.current.vx = 0;
          playerPos.current.vz = 0;
        }

        // --- B. PUNCH / ATTACK TRIGGER (P KEY) ---
        const now = Date.now();
        if (checkKey(settings.bindings.shoot)) {
          if (now - lastAttackTime.current > 350) {
            lastAttackTime.current = now;
            sounds.playLaser(); // retro beep punch noise

            // Trigger Attack animation (Row 1)
            playerActionState.current = 'attack';
            playerFrameIndex.current = 0;

            // Spawn a crescent sword-slash visualizer in 3D right in front of the player
            const slashColor = new THREE.Color(themeColorHex);
            const slashGeo = new THREE.RingGeometry(0.6, 1.4, 16, 1, 0, Math.PI);
            const slashMat = new THREE.MeshBasicMaterial({
              color: slashColor,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.9,
            });
            const slashMesh = new THREE.Mesh(slashGeo, slashMat);
            
            // Offset slash in front of player
            const offsetDir = playerPos.current.facingLeft ? -1.2 : 1.2;
            slashMesh.position.set(
              playerMesh.position.x + offsetDir,
              playerMesh.position.y,
              playerMesh.position.z + 0.1
            );
            // Rotate flat relative to facing direction
            slashMesh.rotation.y = playerPos.current.facingLeft ? Math.PI : 0;
            scene.add(slashMesh);

            slashes.push({
              mesh: slashMesh,
              life: 1.0,
              maxLife: 10, // quickly vanishes
            });

            // HITBOX ATTACK COLLISION DETECTION
            const punchRadius = 2.0;
            const punchPos = new THREE.Vector3(
              playerMesh.position.x + offsetDir,
              playerMesh.position.y,
              playerMesh.position.z
            );

            enemies.forEach((enemy) => {
              const dist = punchPos.distanceTo(enemy.mesh.position);
              if (dist <= punchRadius + enemy.radius && !enemy.isDefeated) {
                damageEnemy(enemy, offsetDir);
              }
            });

            // Punch Boss check
            if (bossRef.current && !bossRef.current.isDefeated) {
              const dist = punchPos.distanceTo(bossRef.current.mesh.position);
              if (dist <= punchRadius + 1.6) {
                damageBoss(offsetDir);
              }
            }

            // Consume small energy
            setStats(prev => ({
              ...prev,
              energy: Math.max(0, prev.energy - 8),
            }));
          }
        }

        // --- C. SPECIAL SHOCKWAVE BURST SKILL (O KEY) ---
        if (checkKey(settings.bindings.dash)) {
          if (now - lastUltimateTime.current > 1200 && statsRef.current.energy >= 35) {
            lastUltimateTime.current = now;
            sounds.playPowerup(); // blast synthesizer sound
            sounds.playGameOver(); // deep sub bass effect

            // Force Dance animation row! (Row 0)
            playerActionState.current = 'dance';
            playerFrameIndex.current = 0;

            // Spawn circular expanding shockwave torus ring on the floor
            const ringGeo = new THREE.RingGeometry(0.1, 0.4, 32);
            const ringMat = new THREE.MeshBasicMaterial({
              color: themeColorHex,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 1.0,
            });
            const ringMesh = new THREE.Mesh(ringGeo, ringMat);
            // Position flat slightly above the floor
            ringMesh.position.copy(playerMesh.position);
            ringMesh.position.y = 0.05;
            ringMesh.rotation.x = -Math.PI / 2;
            scene.add(ringMesh);

            shockwaves.push({
              mesh: ringMesh,
              radius: 0.1,
              maxRadius: 7.5,
              speed: 15.0, // expands super fast
              opacity: 1.0,
            });

            // Trigger energy drain
            setStats(prev => ({
              ...prev,
              energy: Math.max(0, prev.energy - 35),
            }));

            // Sparkle rings
            for (let i = 0; i < 18; i++) {
              particles.push({
                mesh: new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), new THREE.MeshBasicMaterial({ color: themeColorHex })),
                vx: Math.cos((i / 18) * Math.PI * 2) * 6,
                vy: Math.random() * 2 + 1,
                vz: Math.sin((i / 18) * Math.PI * 2) * 6,
                life: 1.0,
                maxLife: 30,
                color: themeColorHex,
              });
              scene.add(particles[particles.length - 1].mesh);
              particles[particles.length - 1].mesh.position.copy(playerMesh.position);
            }
          }
        }

        // Override target anim row if punching or dancing
        if (playerActionState.current === 'attack') {
          targetRow = 1;
        } else if (playerActionState.current === 'dance') {
          targetRow = 0;
        }

        // --- D. UPDATE PLAYER PHYSICS POSITION ---
        playerMesh.position.x += playerPos.current.vx * delta;
        playerMesh.position.z += playerPos.current.vz * delta;

        // Boundary constraint - keep inside 50x50 arena (-24 to 24)
        const limit = 24.0;
        if (playerMesh.position.x < -limit) playerMesh.position.x = -limit;
        if (playerMesh.position.x > limit) playerMesh.position.x = limit;
        if (playerMesh.position.z < -limit) playerMesh.position.z = -limit;
        if (playerMesh.position.z > limit) playerMesh.position.z = limit;

        // Position the point light around the player
        playerLight.position.set(playerMesh.position.x, playerMesh.position.y + 0.5, playerMesh.position.z);

        // --- E. UPDATE 2D BILLBOARD SPRITE ANIMATION FRAMES ---
        // Increment frames based on delta
        playerAnimTime.current += delta;
        // Faster animation rate during attack
        const frameSpeed = playerActionState.current === 'attack' ? 14 : isMoving ? 8 : 4;
        
        if (playerAnimTime.current >= 1 / frameSpeed) {
          playerFrameIndex.current = (playerFrameIndex.current + 1) % 4;
          playerAnimTime.current = 0;
        }

        // Set the final offset on texture coordinates
        playerTex.offset.set(
          playerFrameIndex.current * 0.25,
          targetRow * 0.25
        );

        // Adjust horizontal scaling/flipping
        if (playerPos.current.facingLeft) {
          playerMesh.scale.x = -1;
        } else {
          playerMesh.scale.x = 1;
        }

        // Dynamic billboard Y alignment: make the flat plane face the camera rotation
        playerMesh.rotation.y = camera.rotation.y;

        // --- F. CAMERA FOLLOWING SYSTEM ---
        // Interpolate camera smoothly behind and above player position
        const camTargetX = playerMesh.position.x;
        const camTargetY = playerMesh.position.y + 6.5;
        const camTargetZ = playerMesh.position.z + 9.5;

        camera.position.x += (camTargetX - camera.position.x) * 0.08;
        camera.position.y += (camTargetY - camera.position.y) * 0.08;
        camera.position.z += (camTargetZ - camera.position.z) * 0.08;
        camera.lookAt(playerMesh.position.x, playerMesh.position.y, playerMesh.position.z);

        // --- G. UPDATE AND RENDER SHOCKWAVES ---
        shockwaves.forEach((sw, idx) => {
          sw.radius += sw.speed * delta;
          sw.opacity = Math.max(0, 1.0 - sw.radius / sw.maxRadius);
          
          sw.mesh.scale.setScalar(sw.radius);
          (sw.mesh.material as THREE.MeshBasicMaterial).opacity = sw.opacity;

          // DAMAGE DETECTION DURING EXPANDING SHOCKWAVE
          enemies.forEach((enemy) => {
            const dist = playerMesh.position.distanceTo(enemy.mesh.position);
            // If enemy is caught in the shockwave expanding rim
            if (Math.abs(dist - sw.radius) < 0.6 && !enemy.isDefeated) {
              const pushX = enemy.mesh.position.x > playerMesh.position.x ? 1.5 : -1.5;
              damageEnemy(enemy, pushX);
            }
          });

          // Shockwave Boss check
          if (bossRef.current && !bossRef.current.isDefeated) {
            const dist = playerMesh.position.distanceTo(bossRef.current.mesh.position);
            if (Math.abs(dist - sw.radius) < 0.8) {
              const pushX = bossRef.current.mesh.position.x > playerMesh.position.x ? 1.5 : -1.5;
              damageBoss(pushX);
            }
          }

          // Delete expired shockwave
          if (sw.radius >= sw.maxRadius) {
            scene.remove(sw.mesh);
            shockwaves.splice(idx, 1);
          }
        });

        // --- H. UPDATE AND RENDER SLASH VISUALIZERS ---
        slashes.forEach((slash, idx) => {
          slash.life -= delta * 6;
          (slash.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, slash.life);
          
          if (slash.life <= 0) {
            scene.remove(slash.mesh);
            slashes.splice(idx, 1);
          }
        });

        // --- I. UPDATE AND COLLIDE ENEMIES (Chasing Sprite AI) ---
        enemies.forEach((enemy, idx) => {
          if (enemy.isDefeated) {
            enemy.defeatTime += delta;
            
            // Defeat animation: fly upwards and outwards rapidly while spinning and shrinking!
            enemy.mesh.position.y += 12.0 * delta;
            enemy.mesh.position.x += enemy.vx * delta;
            enemy.mesh.position.z += enemy.vz * delta;

            enemy.mesh.rotation.y += 18.0 * delta;
            enemy.mesh.rotation.z += 10.0 * delta;

            const scaleVal = Math.max(0, 1.6 * (1.0 - enemy.defeatTime / 0.8));
            enemy.mesh.scale.set(scaleVal, scaleVal, scaleVal);

            // Rapid flashing white
            const flashState = Math.floor(enemy.defeatTime * 20) % 2 === 0;
            const mat = enemy.mesh.material as THREE.MeshStandardMaterial;
            if (flashState) {
              mat.color.set('#ffffff');
              mat.emissive.set('#ffffff');
              mat.emissiveIntensity = 2.0;
            } else {
              mat.color.set('#ffffff');
              mat.emissive.set('#000000');
              mat.emissiveIntensity = 0;
            }

            // Remove from scene when animation ends
            if (enemy.defeatTime >= 0.8) {
              scene.remove(enemy.mesh);
              enemies.splice(idx, 1);
              
              // Increment defeated count
              defeatedCountRef.current += 1;
              setDefeatedCount(defeatedCountRef.current);
              if (defeatedCountRef.current >= 10 && !bossSpawnedRef.current) {
                triggerBossSpawn();
              }
              
              setStats(prev => {
                const gained = 200;
                const newScore = prev.score + gained;
                const newHi = Math.max(newScore, prev.highScore);
                localStorage.setItem('retro_arcade_highscore', newHi.toString());
                return { ...prev, score: newScore, highScore: newHi };
              });
            }
            return; // Skip rest of movement/collision for defeated enemies
          }

          // 1. Chasing AI movement towards player
          const toPlayerX = playerMesh.position.x - enemy.mesh.position.x;
          const toPlayerZ = playerMesh.position.z - enemy.mesh.position.z;
          const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);

          let targetRow = 0; // standing/idle by default

          // Stop moving when close enough to strike/attack
          if (distToPlayer > 1.3) {
            const chaseSpeed = 1.8;
            enemy.vx = (toPlayerX / distToPlayer) * chaseSpeed;
            enemy.vz = (toPlayerZ / distToPlayer) * chaseSpeed;
            targetRow = 1; // Walk animation
          } else {
            enemy.vx = 0;
            enemy.vz = 0;
            targetRow = 0; // Stand/attack animation
            
            // Trigger attack blink red
            if (enemy.attackBlinkTime <= 0) {
              enemy.attackBlinkTime = 0.6; // duration of attack red pulse
            }
          }

          // Update physics position
          enemy.mesh.position.x += enemy.vx * delta;
          enemy.mesh.position.z += enemy.vz * delta;

          // Boundary constraints to stay inside the 50x50 field
          const enemyLimit = 24.2;
          if (enemy.mesh.position.x < -enemyLimit) enemy.mesh.position.x = -enemyLimit;
          if (enemy.mesh.position.x > enemyLimit) enemy.mesh.position.x = enemyLimit;
          if (enemy.mesh.position.z < -enemyLimit) enemy.mesh.position.z = -enemyLimit;
          if (enemy.mesh.position.z > enemyLimit) enemy.mesh.position.z = enemyLimit;

          // Face the camera like a proper 2.5D billboard
          enemy.mesh.rotation.y = camera.rotation.y;

          // Determine horizontal scaling/flipping (facing right as base, flip for left)
          if (enemy.vx !== 0) {
            enemy.facingLeft = enemy.vx < 0;
          } else if (toPlayerX !== 0) {
            enemy.facingLeft = toPlayerX < 0;
          }

          const baseScale = 1.6;
          if (enemy.facingLeft) {
            enemy.mesh.scale.x = -baseScale;
          } else {
            enemy.mesh.scale.x = baseScale;
          }
          enemy.mesh.scale.y = baseScale;

          // 2. Sprite frame animation
          enemy.animTime += delta;
          const frameSpeed = targetRow === 1 ? 8 : 4; // faster walking anim
          if (enemy.animTime >= 1 / frameSpeed) {
            enemy.frameIndex = (enemy.frameIndex + 1) % 4;
            enemy.animTime = 0;
          }

          // Set texture offsets on the individual texture clone
          const offsetY = (1 - targetRow) * 0.5;
          enemy.individualTex.offset.set(enemy.frameIndex * 0.25, offsetY);

          // 3. Blink / Glow rendering updates
          const mat = enemy.mesh.material as THREE.MeshStandardMaterial;
          if (enemy.damageBlinkTime > 0) {
            enemy.damageBlinkTime -= delta;
            // Bright white/red flash when damaged
            mat.color.set('#ff8888');
            mat.emissive.set('#ff0000');
            mat.emissiveIntensity = 2.0;
          } else if (enemy.attackBlinkTime > 0) {
            enemy.attackBlinkTime -= delta;
            // Pulsing red during attack
            const isRedFlash = Math.floor(enemy.attackBlinkTime * 12) % 2 === 0;
            if (isRedFlash) {
              mat.color.set('#ff3333');
              mat.emissive.set('#ff0000');
              mat.emissiveIntensity = 1.8;
            } else {
              mat.color.set('#ffffff');
              mat.emissive.set('#000000');
              mat.emissiveIntensity = 0;
            }
          } else {
            // Normal sprite look
            mat.color.set('#ffffff');
            mat.emissive.set('#000000');
            mat.emissiveIntensity = 0;
          }

          // 4. Check direct collision with player to deal damage
          if (distToPlayer < enemy.radius + 0.8) {
            const timeSinceLastDamage = now - lastDamageTime.current;
            if (timeSinceLastDamage > 1200) { // invincibility frame
              lastDamageTime.current = now;

              // Player takes damage! (1 hit point out of 5)
              sounds.playHit();
              spawnExplosion3D(playerMesh.position, '#ef4444', 20);

              // Bounce back the player/enemy
              const pushAngle = Math.atan2(playerMesh.position.z - enemy.mesh.position.z, playerMesh.position.x - enemy.mesh.position.x);
              playerMesh.position.x += Math.cos(pushAngle) * 0.8;
              playerMesh.position.z += Math.sin(pushAngle) * 0.8;

              setStats(prev => {
                const nextHP = Math.max(0, prev.health - 1);
                if (nextHP <= 0) {
                  setIsGameOver(true);
                  sounds.playGameOver();
                }
                return { ...prev, health: nextHP };
              });
            }
          }
        });

        // --- J. UPDATE AND COLLIDE COLLECTIBLES ---
        collectibles.forEach((col, idx) => {
          col.pulseTime += delta * 4;
          // Float up and down gently
          col.mesh.position.y = 0.4 + Math.sin(col.pulseTime) * 0.15;
          col.mesh.rotation.y = camera.rotation.y; // face camera

          // Check direct player pick up
          const dist = playerMesh.position.distanceTo(col.mesh.position);
          if (dist < col.radius + 0.8) {
            scene.remove(col.mesh);
            collectibles.splice(idx, 1);

            // Trigger potion pickup
            sounds.playPowerup();
            spawnExplosion3D(col.mesh.position, '#d946ef', 12);
            setStats(prev => {
              const newScore = prev.score + 150;
              const newHi = Math.max(newScore, prev.highScore);
              localStorage.setItem('retro_arcade_highscore', newHi.toString());
              return {
                ...prev,
                score: newScore,
                highScore: newHi,
                // Restores 1 hit point up to maximum of 5 hits, and adds 25 energy
                health: Math.min(5, prev.health + 1),
                energy: Math.min(100, prev.energy + 25),
              };
            });
          }
        });

        // --- K. UPDATE 3D PARTICLES ---
        particles.forEach((p, idx) => {
          p.mesh.position.x += p.vx * delta;
          p.mesh.position.y += p.vy * delta;
          p.mesh.position.z += p.vz * delta;

          // Apply gravity decay to particles
          p.vy -= 9.8 * delta;

          p.life -= delta * 1.6;
          (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.life);

          if (p.life <= 0) {
            scene.remove(p.mesh);
            particles.splice(idx, 1);
          }
        });

        // --- L. UPDATE BOSS BEHAVIOR AND ATTACKS ---
        const boss = bossRef.current;
        if (boss) {
          if (boss.isDefeated) {
            boss.defeatTime += delta;

            // Defeat animation: fly high up, spin fast, shrink and blink white/magenta
            boss.mesh.position.y += 10.0 * delta;
            boss.mesh.rotation.y += 20.0 * delta;
            boss.mesh.rotation.z += 12.0 * delta;

            const scaleVal = Math.max(0, 1.0 - boss.defeatTime / 1.5);
            boss.mesh.scale.set(scaleVal, scaleVal, scaleVal);

            // Flashing
            const flash = Math.floor(boss.defeatTime * 24) % 2 === 0;
            const mat = boss.mesh.material as THREE.MeshStandardMaterial;
            if (flash) {
              mat.color.set('#ffffff');
              mat.emissive.set('#ec4899');
              mat.emissiveIntensity = 3.0;
            } else {
              mat.color.set('#ec4899');
              mat.emissive.set('#000000');
              mat.emissiveIntensity = 0;
            }

            if (boss.defeatTime >= 1.5) {
              // Boss fully destroyed! Spawn Portal
              scene.remove(boss.mesh);
              const bX = boss.mesh.position.x;
              const bZ = boss.mesh.position.z;
              bossRef.current = null;
              setBossHealth(null);

              // Spawn the Warp Portal!
              spawnWarpPortal(bX, bZ);

              // Spawn the 3D NPC!
              spawnNpc3D(bX, bZ);
            }
          } else {
            // Update Boss state machine
            boss.stateTimer -= delta;

            // Floating bobbing effect
            const bobbing = Math.sin(now * 0.005) * 0.4;
            
            // Handle active states
            if (boss.state === 'idle') {
              // Hover and gently move towards its current target position
              boss.mesh.position.y = THREE.MathUtils.lerp(boss.mesh.position.y, 2.5 + bobbing, 3 * delta);
              boss.mesh.position.x = THREE.MathUtils.lerp(boss.mesh.position.x, boss.targetPos.x, 2 * delta);
              boss.mesh.position.z = THREE.MathUtils.lerp(boss.mesh.position.z, boss.targetPos.z, 2 * delta);

              if (boss.stateTimer <= 0) {
                // Transition to dashing! Pick a near or far position relative to player
                const isClose = Math.random() > 0.5;
                const angle = Math.random() * Math.PI * 2;
                const dist = isClose ? 4.0 : 12.0;

                boss.targetPos.set(
                  playerMesh.position.x + Math.cos(angle) * dist,
                  2.5,
                  playerMesh.position.z + Math.sin(angle) * dist
                );
                // Clamp target position inside arena bounds
                boss.targetPos.x = THREE.MathUtils.clamp(boss.targetPos.x, -22, 22);
                boss.targetPos.z = THREE.MathUtils.clamp(boss.targetPos.z, -22, 22);

                boss.state = 'dashing';
                boss.stateTimer = 0.8; // 0.8s dash
              }
            } else if (boss.state === 'dashing') {
              // Rapidly dash to target position
              boss.mesh.position.lerp(boss.targetPos, 8 * delta);
              boss.mesh.position.y = 2.5 + bobbing;

              if (boss.stateTimer <= 0) {
                // Transition to warning state (pulsing scale)
                boss.state = 'warning';
                boss.stateTimer = 1.5; // 1.5 seconds warning
                boss.scaleFactor = 1.0;
                boss.pulseScaleDir = 1;
              }
            } else if (boss.state === 'warning') {
              // Stationary, expand-shrink rapidly
              boss.mesh.position.y = THREE.MathUtils.lerp(boss.mesh.position.y, 2.5 + bobbing, 3 * delta);
              
              // Pulsate scale between 0.8 and 1.5
              boss.scaleFactor += boss.pulseScaleDir * delta * 4.5;
              if (boss.scaleFactor > 1.4) {
                boss.scaleFactor = 1.4;
                boss.pulseScaleDir = -1;
              } else if (boss.scaleFactor < 0.8) {
                boss.scaleFactor = 0.8;
                boss.pulseScaleDir = 1;
              }

              if (boss.stateTimer <= 0) {
                // Transition to shooting state!
                boss.state = 'shooting';
                boss.stateTimer = 1.8; // shooting duration
                boss.attackCooldown = 0.2; // fire immediate first shot
              }
            } else if (boss.state === 'shooting') {
              // Shrink back to base scale gently
              boss.scaleFactor = THREE.MathUtils.lerp(boss.scaleFactor, 1.0, 5 * delta);
              boss.mesh.position.y = THREE.MathUtils.lerp(boss.mesh.position.y, 2.5 + bobbing, 3 * delta);

              // Periodic fireball firing during the shooting state
              boss.attackCooldown -= delta;
              if (boss.attackCooldown <= 0) {
                boss.attackCooldown = 0.4; // shoot every 0.4s
                launchFireball(boss.mesh.position);
              }

              if (boss.stateTimer <= 0) {
                // Go back to idle
                boss.state = 'idle';
                boss.stateTimer = 2.0; // idle for 2s
              }
            }

            // Apply calculated scale to mesh
            const currentScaleX = boss.facingLeft ? -3.2 * boss.scaleFactor : 3.2 * boss.scaleFactor;
            boss.mesh.scale.set(currentScaleX, 3.2 * boss.scaleFactor, 3.2 * boss.scaleFactor);

            // Turn face to camera
            boss.mesh.rotation.y = camera.rotation.y;

            // Flip facing left/right based on movement or target position
            const diffX = playerMesh.position.x - boss.mesh.position.x;
            boss.facingLeft = diffX < 0;

            // Sprite sheet animation
            boss.animTime += delta;
            if (boss.animTime >= 0.15) {
              boss.frameIndex = (boss.frameIndex + 1) % 4;
              boss.animTime = 0;
            }

            // Sprite sheet row: Row 0 is flying/idle, Row 1 is attacking/pulsing
            const bossRow = (boss.state === 'warning' || boss.state === 'shooting') ? 1 : 0;
            boss.individualTex.offset.set(boss.frameIndex * 0.25, (1 - bossRow) * 0.5);

            // Handle damage flashing
            const mat = boss.mesh.material as THREE.MeshStandardMaterial;
            if (boss.damageBlinkTime > 0) {
              boss.damageBlinkTime -= delta;
              mat.color.set('#ff8888');
              mat.emissive.set('#ff0000');
              mat.emissiveIntensity = 2.5;
            } else if (boss.state === 'warning') {
              // Glow magenta during warning
              mat.color.set('#ff88ff');
              mat.emissive.set('#ec4899');
              mat.emissiveIntensity = Math.sin(now * 0.02) * 1.0 + 1.0;
            } else {
              mat.color.set('#ffffff');
              mat.emissive.set('#000000');
              mat.emissiveIntensity = 0;
            }
          }
        }

        // --- M. UPDATE AND COLLIDE FALLING FIREBALLS ---
        const activeFireballs = fireballsRef.current;
        for (let i = activeFireballs.length - 1; i >= 0; i--) {
          const fb = activeFireballs[i];
          fb.progress += delta * fb.speed;

          if (fb.progress >= 1.0) {
            // Reached target! Explode and deal damage if player is too close
            spawnExplosion3D(fb.mesh.position, '#f97316', 15);
            sounds.playHit();

            const distToPlayer = playerMesh.position.distanceTo(new THREE.Vector3(fb.targetX, 0, fb.targetZ));
            if (distToPlayer < 1.4) {
              const timeSinceLastDamage = now - lastDamageTime.current;
              if (timeSinceLastDamage > 1200) {
                lastDamageTime.current = now;
                sounds.playHit();
                spawnExplosion3D(playerMesh.position, '#ef4444', 20);

                setStats(prev => {
                  const nextHP = Math.max(0, prev.health - 1);
                  if (nextHP <= 0) {
                    setIsGameOver(true);
                    sounds.playGameOver();
                  }
                  return { ...prev, health: nextHP };
                });
              }
            }

            // Cleanup fireball & warning circle
            scene.remove(fb.mesh);
            scene.remove(fb.warningMesh);
            fb.mesh.geometry.dispose();
            (fb.mesh.material as THREE.Material).dispose();
            fb.warningMesh.geometry.dispose();
            (fb.warningMesh.material as THREE.Material).dispose();

            activeFireballs.splice(i, 1);
          } else {
            // Interpolate position along an arc (parabolic height curve)
            const currentX = THREE.MathUtils.lerp(fb.startX, fb.targetX, fb.progress);
            const currentZ = THREE.MathUtils.lerp(fb.startZ, fb.targetZ, fb.progress);
            
            // Parabolas height curve: peak is at progress = 0.5
            // peak height = 10.0 units high in the sky
            const height = 2.5 + Math.sin(fb.progress * Math.PI) * 7.5;

            fb.mesh.position.set(currentX, height, currentZ);

            // Pulsate target warning ring on ground
            fb.warningMesh.scale.setScalar(1.0 + Math.sin(now * 0.02) * 0.15);
          }
        }

        // --- N. UPDATE AND COLLIDE WARP PORTAL ---
        const portal = warpPortalRef.current;
        if (portal && portal.isActive) {
          // Spin the warp portal
          portal.mesh.rotation.y += delta * 2.0;
          portal.mesh.rotation.z += delta * 0.5;

          // Pulsate it
          const scale = 1.0 + Math.sin(now * 0.005) * 0.15;
          portal.mesh.scale.setScalar(scale);

          // Check if player walks inside the portal
          const distToPlayer = playerMesh.position.distanceTo(portal.mesh.position);
          if (distToPlayer < portal.radius && !endingReachedRef.current) {
            endingReachedRef.current = true;
            setEndingReached(true);
            setIsPlaying(false);
            // Trigger victory sound
            sounds.playPowerup();
            // Trigger final celebration particles
            spawnExplosion3D(playerMesh.position, '#a855f7', 50);
          }
        }

        // --- O. UPDATE AND COLLIDE NPC ---
        const npc = npcRef.current;
        if (npc) {
          const distToPlayer = npc.mesh.position.distanceTo(playerMesh.position);

          if (distToPlayer > 2.2 && !npc.hasArrived) {
            // Walk towards player
            const dirX = playerMesh.position.x - npc.mesh.position.x;
            const dirZ = playerMesh.position.z - npc.mesh.position.z;
            const length = Math.hypot(dirX, dirZ);

            npc.mesh.position.x += (dirX / length) * npc.speed * delta;
            npc.mesh.position.z += (dirZ / length) * npc.speed * delta;

            npc.facingLeft = dirX < 0;

            // Walk animation
            npc.animTime += delta;
            if (npc.animTime >= 0.15) {
              npc.frameIndex = (npc.frameIndex + 1) % 4;
              npc.animTime = 0;
            }
            // Row 1 (walking/action row is at offset y = 0.0)
            npc.individualTex.offset.set(npc.frameIndex * 0.25, 0.0);
          } else {
            npc.hasArrived = true;
            // Idle animation
            npc.animTime += delta;
            if (npc.animTime >= 0.2) {
              npc.frameIndex = (npc.frameIndex + 1) % 4;
              npc.animTime = 0;
            }
            // Row 0 (idle row is at offset y = 0.5)
            npc.individualTex.offset.set(npc.frameIndex * 0.25, 0.5);
          }

          // Face the camera
          npc.mesh.rotation.y = camera.rotation.y;

          // Mirror scale based on direction
          const currentScaleX = npc.facingLeft ? -1.6 : 1.6;
          npc.mesh.scale.set(currentScaleX, 1.6, 1.6);
        }

        // Gradually recover player energy automatically
        setStats(prev => {
          if (prev.energy < 100) {
            return { ...prev, energy: Math.min(100, prev.energy + 5 * delta) };
          }
          return prev;
        });
      }

      // Render actual 3D Frame
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };

    const animId = requestAnimationFrame(animate);

    // --- 7. HANDLE RESPONSIVE CANVAS RESIZE ---
    const handleResize = () => {
      if (!containerRef.current || !canvas) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    handleResize();

    // Cleanups on unmount
    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      if (spawnTimeoutId) {
        clearTimeout(spawnTimeoutId);
      }
      
      // Memory cleanup for materials/geometries
      groundGeo.dispose();
      groundMat.dispose();
      playerGeo.dispose();
      playerMat.dispose();
      playerTex.dispose();
      groundTex.dispose();
      potionGeo.dispose();
      potionMat.dispose();
      potionTex.dispose();
      enemyGeoShared.dispose();
      enemyTex.dispose();

      bossGeo.dispose();
      bossTex.dispose();

      npcGeo.dispose();
      npcTex.dispose();

      if (bossRef.current) {
        bossRef.current.mesh.geometry.dispose();
        (bossRef.current.mesh.material as THREE.Material).dispose();
      }

      if (npcRef.current) {
        npcRef.current.mesh.geometry.dispose();
        (npcRef.current.mesh.material as THREE.Material).dispose();
      }

      fireballsRef.current.forEach((fb) => {
        scene.remove(fb.mesh);
        scene.remove(fb.warningMesh);
        fb.mesh.geometry.dispose();
        (fb.mesh.material as THREE.Material).dispose();
        fb.warningMesh.geometry.dispose();
        (fb.warningMesh.material as THREE.Material).dispose();
      });

      if (warpPortalRef.current) {
        scene.remove(warpPortalRef.current.mesh);
        warpPortalRef.current.mesh.geometry.dispose();
        (warpPortalRef.current.mesh.material as THREE.Material).dispose();
      }
      
      enemies.forEach((e) => {
        e.mesh.geometry.dispose();
        (e.mesh.material as THREE.Material).dispose();
      });
      collectibles.forEach((c) => {
        c.mesh.geometry.dispose();
        (c.mesh.material as THREE.Material).dispose();
      });
      particles.forEach((p) => {
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
      });
      shockwaves.forEach((s) => {
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
      });
      slashes.forEach((sl) => {
        sl.mesh.geometry.dispose();
        (sl.mesh.material as THREE.Material).dispose();
      });
    };
  }, [settings]);

  // Touch trigger simulations for mobile controls
  const simulateKeyPress = (action: 'up' | 'down' | 'left' | 'right' | 'shoot' | 'dash') => {
    let key = '';
    if (action === 'up') key = settings.bindings.up;
    if (action === 'down') key = settings.bindings.down;
    if (action === 'left') key = settings.bindings.left;
    if (action === 'right') key = settings.bindings.right;
    if (action === 'shoot') key = settings.bindings.shoot;
    if (action === 'dash') key = settings.bindings.dash;

    const lower = key.toLowerCase();
    keysPressed.current[lower] = true;
    setTimeout(() => {
      keysPressed.current[lower] = false;
    }, 150);
  };

  const handleRestart = () => {
    sounds.playCoin();
    setStats({
      score: 0,
      highScore: parseInt(localStorage.getItem('retro_arcade_highscore') || '0'),
      health: 5,
      energy: 100,
    });
    setIsGameOver(false);
    setIsPlaying(true);

    // Reset Boss & Portal & NPC & Dialogue
    defeatedCountRef.current = 0;
    setDefeatedCount(0);
    bossSpawnedRef.current = false;
    setBossSpawned(false);
    setBossHealth(null);
    setIsWarpActive(false);
    setEndingReached(false);
    endingReachedRef.current = false;
    bossRef.current = null;
    npcRef.current = null;
    setDialogStep(0);
    needSceneResetRef.current = true;
  };

  const themeColors = {
    emerald: {
      text: 'text-emerald-400',
      bg: 'bg-emerald-950/40',
      border: 'border-emerald-500/50',
      accent: 'text-emerald-500',
      bar: 'bg-emerald-500',
    },
    magenta: {
      text: 'text-fuchsia-400',
      bg: 'bg-fuchsia-950/40',
      border: 'border-fuchsia-500/50',
      accent: 'text-fuchsia-500',
      bar: 'bg-fuchsia-500',
    },
    amber: {
      text: 'text-amber-400',
      bg: 'bg-amber-950/40',
      border: 'border-amber-500/50',
      accent: 'text-amber-500',
      bar: 'bg-amber-500',
    },
    blue: {
      text: 'text-cyan-400',
      bg: 'bg-cyan-950/40',
      border: 'border-cyan-500/50',
      accent: 'text-cyan-500',
      bar: 'bg-cyan-500',
    },
  }[settings.theme] || {
    text: 'text-emerald-400',
    bg: 'bg-emerald-950/40',
    border: 'border-emerald-500/50',
    accent: 'text-emerald-500',
    bar: 'bg-emerald-500',
  };

  return (
    <div className="relative w-full h-screen bg-neutral-950 overflow-hidden select-none flex flex-col md:flex-row font-sans">
      {/* CRT SCANLINE GRID FILTER */}
      {settings.crtEnabled && (
        <div className="absolute inset-0 pointer-events-none z-40 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[size:100%_4px,6px_100%] opacity-50" />
      )}

      {/* THREE.JS CANVAS WINDOW CONTAINER */}
      <div ref={containerRef} className="relative flex-1 h-full bg-black min-h-0" id="game-stage">
        <canvas ref={canvasRef} className="block w-full h-full cursor-none" id="game-canvas" />

        {/* TOP FLOATING HUD ROW */}
        <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-start pointer-events-none">
          {/* Health & Energy */}
          <div className="bg-neutral-900/85 backdrop-blur border border-neutral-800 p-3 rounded-xl flex flex-col gap-2 w-48 md:w-60 pointer-events-auto">
            {/* HP */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[10px] font-mono text-neutral-400">
                <span className="flex items-center gap-1 font-bold">
                  <Shield className="w-3.5 h-3.5 text-rose-500 animate-pulse" /> HP LIVES
                </span>
                <span className="text-rose-400 font-bold">{stats.health} / 5 HITS</span>
              </div>
              <div className="flex gap-1.5 pt-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-3 flex-1 rounded transition-all duration-300 ${
                      i < stats.health
                        ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'
                        : 'bg-neutral-800 border border-neutral-700/50'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Energy */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[10px] font-mono text-neutral-400">
                <span className="flex items-center gap-1 font-bold">
                  <Zap className="w-3.5 h-3.5 text-amber-500" /> ENERGY (SHOCKWAVE)
                </span>
                <span className="text-amber-400 font-bold">{Math.round(stats.energy)}%</span>
              </div>
              <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full transition-all duration-150 shadow-[0_0_8px_#f59e0b]"
                  style={{ width: `${stats.energy}%` }}
                />
              </div>
            </div>
          </div>

          {/* MIDDLE OBJECTIVE & BOSS HP BAR */}
          <div className="flex-1 max-w-[200px] sm:max-w-xs md:max-w-md mx-auto px-2 md:px-4 pointer-events-auto flex flex-col items-center gap-1.5">
            {!bossSpawned ? (
              <div className="bg-neutral-900/90 backdrop-blur border border-neutral-800 px-3.5 py-2 rounded-full text-[10px] md:text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2 shadow-[0_0_10px_rgba(16,185,129,0.15)] text-center">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <span>ปราบศัตรู {defeatedCount} / 10 ตัว เพื่อเรียกบอส</span>
              </div>
            ) : bossHealth !== null && bossHealth > 0 ? (
              <div className="w-full bg-neutral-950/95 border border-purple-900/60 p-3 rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.25)] space-y-1.5 flex flex-col items-center">
                <div className="flex justify-between items-center w-full text-[10px] md:text-xs font-mono text-purple-400 font-bold tracking-wider">
                  <span className="flex items-center gap-1 uppercase">
                    👿 DEMON BOSS (บอสใหญ่)
                  </span>
                  <span>{bossHealth} / 100 HP</span>
                </div>
                <div className="w-full bg-neutral-900 h-2.5 rounded-full overflow-hidden border border-purple-950">
                  <div
                    className="bg-gradient-to-r from-purple-600 via-fuchsia-500 to-pink-500 h-full rounded-full transition-all duration-300 shadow-[0_0_12px_#d946ef]"
                    style={{ width: `${bossHealth}%` }}
                  />
                </div>
              </div>
            ) : isWarpActive ? (
              <div className="bg-purple-950/90 border border-purple-500/50 px-4 py-2 rounded-xl text-[10px] md:text-xs font-mono font-bold uppercase tracking-wider text-purple-300 flex flex-col items-center gap-0.5 shadow-[0_0_15px_rgba(139,92,246,0.35)] animate-bounce text-center">
                <span>✨ บอสพ่ายแพ้แล้ว! ✨</span>
                <span className="text-[9px] text-neutral-400 uppercase tracking-widest font-normal">เดินเข้าประตู Warp สีม่วงเพื่อสำเร็จการผจญภัย</span>
              </div>
            ) : null}
          </div>

          {/* Leaderboard points */}
          <div className="flex flex-col gap-1 text-right font-mono pointer-events-auto bg-neutral-900/85 border border-neutral-800 rounded-xl px-4 py-2 text-white">
            <div className="flex items-center gap-1.5 justify-end text-neutral-400 text-[10px] tracking-wider uppercase font-bold">
              <Trophy className="w-3.5 h-3.5 text-amber-400 animate-bounce" /> HIGH: {stats.highScore}
            </div>
            <div className={`text-xl md:text-2xl font-bold tracking-widest ${themeColors.text}`}>
              {stats.score.toString().padStart(6, '0')}
            </div>
          </div>
        </div>

        {/* MOBILE CONTROLLERS FOR TOUCH SCREENS */}
        <div className="absolute bottom-4 left-4 right-4 z-30 pointer-events-none flex justify-between items-end md:hidden">
          {/* Directional Pad */}
          <div className="flex flex-col gap-1 pointer-events-auto">
            <div className="flex justify-center">
              <button
                onTouchStart={() => simulateKeyPress('up')}
                className="w-12 h-12 rounded-lg bg-neutral-900/95 border border-neutral-800 text-neutral-300 font-bold active:bg-neutral-800 flex items-center justify-center text-sm"
              >
                ▲
              </button>
            </div>
            <div className="flex gap-1">
              <button
                onTouchStart={() => simulateKeyPress('left')}
                className="w-12 h-12 rounded-lg bg-neutral-900/95 border border-neutral-800 text-neutral-300 font-bold active:bg-neutral-800 flex items-center justify-center text-sm"
              >
                ◀
              </button>
              <button
                onTouchStart={() => simulateKeyPress('down')}
                className="w-12 h-12 rounded-lg bg-neutral-900/95 border border-neutral-800 text-neutral-300 font-bold active:bg-neutral-800 flex items-center justify-center text-sm"
              >
                ▼
              </button>
              <button
                onTouchStart={() => simulateKeyPress('right')}
                className="w-12 h-12 rounded-lg bg-neutral-900/95 border border-neutral-800 text-neutral-300 font-bold active:bg-neutral-800 flex items-center justify-center text-sm"
              >
                ▶
              </button>
            </div>
          </div>

          {/* Action Trigger Buttons */}
          <div className="flex gap-2 pointer-events-auto">
            <button
              onTouchStart={() => simulateKeyPress('dash')}
              className="w-14 h-14 rounded-full bg-neutral-900/95 border border-neutral-800 text-neutral-300 flex flex-col items-center justify-center text-[10px] font-mono active:scale-95 transition-all"
            >
              <Zap className="w-5 h-5 text-amber-400" />
              <span>BLAST ({settings.bindings.dash.toUpperCase()})</span>
            </button>
            <button
              onTouchStart={() => simulateKeyPress('shoot')}
              className={`w-16 h-16 rounded-full ${themeColors.bg} border-2 ${themeColors.border} ${themeColors.text} flex flex-col items-center justify-center text-[11px] font-bold font-mono active:scale-95 transition-all shadow-md`}
            >
              <span>PUNCH</span>
              <span>({settings.bindings.shoot.toUpperCase()})</span>
            </button>
          </div>
        </div>

        {/* OVERLAYS: HELP & GAME OVER */}
        <AnimatePresence>
          {/* Help Keybinds banner on load */}
          {showHelp && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-neutral-900/95 border border-neutral-800 p-4 rounded-xl z-30 max-w-sm w-[90%] text-center font-mono text-xs text-neutral-300 pointer-events-auto"
            >
              <div className="flex items-center gap-2 justify-center font-bold text-white uppercase mb-2">
                <Keyboard className="w-4 h-4 text-emerald-400" /> 3D Controller Mappings
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-left text-neutral-400 border-t border-neutral-800 pt-2">
                <div>Move Forward:</div><div className="text-white font-bold uppercase">{settings.bindings.up} / ▲</div>
                <div>Move Backward:</div><div className="text-white font-bold uppercase">{settings.bindings.down} / ▼</div>
                <div>Move Left:</div><div className="text-white font-bold uppercase">{settings.bindings.left} / ◀</div>
                <div>Move Right:</div><div className="text-white font-bold uppercase">{settings.bindings.right} / ▶</div>
                <div className="text-rose-400">Punch (P):</div><div className="text-rose-400 font-bold uppercase">{settings.bindings.shoot} Key</div>
                <div className="text-amber-400">Energy Blast (O):</div><div className="text-amber-400 font-bold uppercase">{settings.bindings.dash} Key</div>
              </div>
              <button
                onClick={() => setShowHelp(false)}
                className="mt-3 w-full py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded font-bold transition-all uppercase"
                id="hide-help"
              >
                START ARENA
              </button>
            </motion.div>
          )}

          {/* Game Over Modal Screen */}
          {isGameOver && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-md z-30 flex flex-col justify-center items-center p-6 text-center"
              id="gameover-screen"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="max-w-md w-full bg-neutral-900 border-2 border-rose-500/50 rounded-2xl p-6 shadow-[0_0_30px_rgba(239,68,68,0.2)]"
              >
                <h2 className="text-3xl md:text-4xl font-extrabold text-rose-500 tracking-widest font-sans uppercase mb-1">
                  GAME OVER
                </h2>
                <p className="text-xs text-neutral-400 font-mono mb-6">คุณโดนโจมตีครบ 5 ครั้ง พลังชีวิตหมดแล้ว!</p>

                <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-3 mb-6 font-mono text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">FINAL SCORE:</span>
                    <span className="text-white font-bold text-lg">{stats.score}</span>
                  </div>
                  <div className="flex justify-between border-t border-neutral-800 pt-3">
                    <span className="text-neutral-500">HIGH SCORE:</span>
                    <span className="text-amber-400 font-bold">{stats.highScore}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => { sounds.playSelect(); onBack(); }}
                    className="py-3 px-4 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all"
                    id="gameover-mainmenu"
                  >
                    MAIN MENU
                  </button>
                  <button
                    onClick={handleRestart}
                    className="py-3 px-4 bg-rose-500 hover:bg-rose-400 text-neutral-950 rounded-xl text-xs font-mono font-bold tracking-widest uppercase transition-all flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(239,68,68,0.25)]"
                    id="gameover-restart"
                  >
                    <RotateCcw className="w-4 h-4" /> RESTART
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* Ending Modal Screen */}
          {endingReached && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-neutral-950/95 backdrop-blur-md z-50 flex flex-col justify-between p-4 md:p-8"
              id="ending-screen"
            >
              {dialogStep < 8 ? (
                /* RPG Dialogue Phase */
                <div className="flex-1 flex flex-col justify-between relative max-w-4xl w-full mx-auto">
                  {/* Skip Dialogue Button */}
                  <div className="flex justify-end p-2">
                    <button
                      onClick={() => {
                        sounds.playSelect();
                        setDialogStep(8);
                      }}
                      className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 rounded-lg text-[10px] font-mono uppercase tracking-widest transition-all"
                    >
                      Skip Dialogue ➔
                    </button>
                  </div>

                  {/* Stage Area: Left and Right standing characters */}
                  <div className="flex-1 flex items-end justify-between px-6 pb-4 md:px-16 overflow-hidden min-h-[220px]">
                    {/* Left side: Player */}
                    <motion.div
                      animate={{
                        scale: dialogueLines[dialogStep].speaker === 'PLAYER' ? 1.05 : 0.9,
                        opacity: dialogueLines[dialogStep].speaker === 'PLAYER' ? 1.0 : 0.6,
                        y: dialogueLines[dialogStep].speaker === 'PLAYER' ? -8 : 0,
                      }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      className="flex flex-col items-center gap-2"
                    >
                      <div
                        className="w-32 h-32 md:w-48 md:h-48"
                        style={{
                          backgroundImage: `url('https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/player.png')`,
                          backgroundSize: '400% 400%',
                          backgroundRepeat: 'no-repeat',
                          imageRendering: 'pixelated',
                          backgroundPositionX: `${endingFrame * 33.333}%`,
                          backgroundPositionY: dialogueLines[dialogStep].speaker === 'PLAYER' ? '33.333%' : '0%', // talk (row 1) vs idle (row 0)
                        }}
                      />
                      <span className="text-[10px] font-mono tracking-wider text-rose-400 bg-rose-950/50 border border-rose-900/50 px-2 py-0.5 rounded-full uppercase">
                        {dialogueLines[1].name}
                      </span>
                    </motion.div>

                    {/* Right side: NPC (Paladin) */}
                    <motion.div
                      initial={{ x: 150, opacity: 0 }}
                      animate={{
                        x: 0,
                        scale: dialogueLines[dialogStep].speaker === 'NPC' ? 1.05 : 0.9,
                        opacity: dialogueLines[dialogStep].speaker === 'NPC' ? 1.0 : 0.6,
                        y: dialogueLines[dialogStep].speaker === 'NPC' ? -8 : 0,
                      }}
                      transition={{
                        x: { duration: 1.0, ease: "easeOut" },
                        default: { type: "spring", stiffness: 300, damping: 20 }
                      }}
                      className="flex flex-col items-center gap-2"
                    >
                      <div
                        className="w-32 h-32 md:w-48 md:h-48"
                        style={{
                          backgroundImage: `url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/npc1_pdraha.png')`,
                          backgroundSize: '400% 200%',
                          backgroundRepeat: 'no-repeat',
                          imageRendering: 'pixelated',
                          backgroundPositionX: `${endingFrame * 33.333}%`,
                          backgroundPositionY: dialogueLines[dialogStep].speaker === 'NPC' ? '100%' : '0%', // talk/walk (row 1) vs idle (row 0)
                        }}
                      />
                      <span className="text-[10px] font-mono tracking-wider text-purple-400 bg-purple-950/50 border border-purple-900/50 px-2 py-0.5 rounded-full uppercase">
                        {dialogueLines[0].name}
                      </span>
                    </motion.div>
                  </div>

                  {/* RPG Dialogue Box */}
                  <motion.div
                    key={dialogStep}
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="bg-neutral-900/95 border-2 border-purple-500 rounded-2xl p-4 md:p-6 shadow-[0_0_25px_rgba(168,85,247,0.3)] select-none cursor-pointer"
                    onClick={() => {
                      sounds.playSelect();
                      setDialogStep(prev => prev + 1);
                    }}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className={`text-xs md:text-sm font-bold tracking-widest font-sans uppercase ${dialogueLines[dialogStep].speaker === 'PLAYER' ? 'text-rose-400' : 'text-purple-400'}`}>
                        {dialogueLines[dialogStep].name}
                      </span>
                      <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-widest">
                        LINE {dialogStep + 1} OF 8
                      </span>
                    </div>
                    <p className="text-sm md:text-base text-white leading-relaxed font-sans min-h-[50px]">
                      {dialogueLines[dialogStep].text}
                    </p>
                    <div className="flex justify-end items-center mt-3 gap-1 animate-pulse">
                      <span className="text-[10px] font-mono text-purple-400 tracking-wider">
                        คลิกเพื่อไปต่อ ➔
                      </span>
                    </div>
                  </motion.div>
                </div>
              ) : (
                /* FINISH Phase */
                <motion.div
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="max-w-md w-full mx-auto bg-neutral-900 border-2 border-purple-500 rounded-3xl p-6 md:p-8 shadow-[0_0_50px_rgba(168,85,247,0.4)] my-auto text-center relative overflow-hidden"
                >
                  {/* Decorative radial gradient effect */}
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.15),transparent_60%)] pointer-events-none" />

                  {/* Victory Celebration Trophy */}
                  <div className="relative w-24 h-24 mx-auto mb-6 bg-gradient-to-tr from-purple-600 to-fuchsia-500 rounded-full flex items-center justify-center shadow-[0_0_35px_#a855f7] animate-pulse">
                    <Trophy className="w-12 h-12 text-white animate-bounce" />
                  </div>

                  <h1 className="text-3xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-400 to-pink-400 tracking-widest font-sans uppercase mb-1 drop-shadow-sm">
                    FINISH!
                  </h1>
                  <p className="text-xs md:text-sm text-purple-300 font-mono mb-6 uppercase tracking-widest font-bold">
                    การผจญภัยจบลงอย่างสง่างาม
                  </p>

                  <p className="text-xs text-neutral-400 leading-relaxed mb-6 font-sans">
                    ด้วยทักษะอันไร้เทียมทาน คุณสามารถพิชิตบอสใหญ่และปกป้องมิติโลกใบนี้ให้สงบสุขได้อย่างแท้จริง! ชื่อของคุณจะถูกจารึกชั่วนิรันดร์
                  </p>

                  {/* Stats Grid */}
                  <div className="bg-neutral-950/80 p-4 rounded-2xl border border-neutral-800 space-y-3 mb-8 font-mono text-xs md:text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-neutral-500">FINAL SCORE:</span>
                      <span className="text-purple-400 font-bold text-xl">{stats.score}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-neutral-800/60 pt-3">
                      <span className="text-neutral-500">ENEMIES SLAIN:</span>
                      <span className="text-white font-bold text-base">{defeatedCount}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-neutral-800/60 pt-3">
                      <span className="text-neutral-500">LIVES LEFT:</span>
                      <span className="text-rose-500 font-bold text-base">{stats.health} / 5</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => { sounds.playSelect(); onBack(); }}
                      className="py-3 px-4 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all shadow-md active:scale-95"
                      id="ending-mainmenu"
                    >
                      MAIN MENU
                    </button>
                    <button
                      onClick={handleRestart}
                      className="py-3 px-4 bg-gradient-to-r from-purple-500 to-fuchsia-500 hover:opacity-95 text-neutral-950 font-bold rounded-xl text-xs font-mono tracking-widest uppercase transition-all flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(139,92,246,0.35)] active:scale-95"
                      id="ending-restart"
                    >
                      <RotateCcw className="w-4 h-4" /> PLAY AGAIN
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* DESKTOP SIDE PANEL (Right panel framing active keys list and gameplay notes) */}
      <div className="hidden md:flex w-72 h-full bg-neutral-900 border-l border-neutral-800 p-6 flex-col justify-between font-mono text-xs" id="right-side-panel">
        <div className="space-y-6">
          {/* Logo Title */}
          <div>
            <h3 className="text-sm font-bold text-white tracking-widest uppercase flex items-center gap-1.5 mb-1">
              <span className={`w-2.5 h-2.5 rounded-full ${themeColors.accent}`} />
              3D Space Arena
            </h3>
            <span className="text-[10px] text-neutral-500 uppercase">ThreeJS Render Diagnostics</span>
          </div>

          {/* Key bindings tracker */}
          <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-3">
            <span className="text-neutral-400 uppercase font-bold block pb-1 border-b border-neutral-800">
              Active Bindings
            </span>
            <div className="space-y-2 text-[11px]">
              <div className="flex justify-between">
                <span className="text-neutral-500">Move Up:</span>
                <span className="text-white font-bold uppercase">{settings.bindings.up}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Move Down:</span>
                <span className="text-white font-bold uppercase">{settings.bindings.down}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Move Left:</span>
                <span className="text-white font-bold uppercase">{settings.bindings.left}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Move Right:</span>
                <span className="text-white font-bold uppercase">{settings.bindings.right}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-neutral-800/50">
                <span className="text-rose-400">Punch (P):</span>
                <span className="text-rose-400 font-bold uppercase">{settings.bindings.shoot}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-400">Shockwave (O):</span>
                <span className="text-amber-400 font-bold uppercase">{settings.bindings.dash}</span>
              </div>
            </div>
          </div>

          {/* Arena Legend */}
          <div className="bg-neutral-950/40 p-4 rounded-xl border border-neutral-800/50 space-y-3">
            <span className="text-neutral-400 font-bold uppercase block">Arena Legend</span>
            <p className="text-neutral-500 leading-relaxed text-[11px]">
              คุณมีพลัง 5 ครั้งในการโดนโจมตี! หลบศัตรู ต่อยเพื่อกำจัด และเก็บยาเพิ่มพลังเพื่อฟื้นฟู!
            </p>
            <div className="flex flex-col gap-2 text-[11px] text-neutral-400">
              <div className="flex items-center gap-2">
                <img
                  src="https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/potion.png"
                  className="w-5 h-5 object-contain"
                  referrerPolicy="no-referrer"
                  alt="Potion"
                />
                <span className="text-rose-400 font-bold">ยาโพชั่น (Potion) = +1 HP, +25 Energy & +150 คะแนน</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action controllers */}
        <div className="space-y-2 pt-4 border-t border-neutral-800">
          <button
            onClick={() => { sounds.playSelect(); setIsPlaying(!isPlaying); }}
            className={`w-full py-2.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-white font-bold transition-all uppercase tracking-wider flex items-center justify-center gap-2`}
            id="pause-button"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 text-amber-400" /> PAUSE ARENA
              </>
            ) : (
              <>
                <Play className="w-4 h-4 text-emerald-400" /> RESUME ARENA
              </>
            )}
          </button>
          
          <button
            onClick={() => { sounds.playSelect(); onBack(); }}
            className="w-full py-2.5 rounded-lg border border-neutral-800 bg-neutral-950 hover:bg-neutral-900 text-neutral-400 hover:text-white transition-colors uppercase flex items-center justify-center gap-2"
            id="quit-button"
          >
            <ArrowLeft className="w-4 h-4" /> QUIT TO MENU
          </button>
        </div>
      </div>
    </div>
  );
}
