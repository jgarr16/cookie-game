import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { AudioManager } from './audio';
import { HouseWorld } from './house';
import { HumanManager } from './humans';
import { KittenController, type KittenInput } from './kitten';
import { ParticleSystem } from './particles';
import { loadProgress, registerAutoSave, saveProgress, setTouchGamepad } from './platform';
import { GameUI } from './ui';
import type { GameHandle, GameScreen, GameStateSnapshot, InteractiveProp } from './types';

async function bootstrap() {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const rootEl = document.getElementById('game-root')!;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc7e6fa);
  scene.fog = new THREE.Fog(0xdfeedd, 22, 48);

  const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 80);
  camera.position.set(-1.3, 1.65, -3.6);
  camera.lookAt(-5.2, 0.58, 1.4);

  const hemiLight = new THREE.HemisphereLight(0xfff5e4, 0xa87d56, 1.35);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.35);
  sunLight.position.set(11, 16, -12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 42;
  sunLight.shadow.camera.left = -15;
  sunLight.shadow.camera.right = 15;
  sunLight.shadow.camera.top = 15;
  sunLight.shadow.camera.bottom = -15;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const livingLamp = new THREE.PointLight(0xffcf87, 3.2, 14, 1.5);
  livingLamp.position.set(-7.5, 2.8, 3.0);
  scene.add(livingLamp);

  const kitchenLamp = new THREE.PointLight(0xffe7b8, 3.0, 14, 1.5);
  kitchenLamp.position.set(6.5, 3.0, -3.5);
  scene.add(kitchenLamp);

  function handleResize(): void {
    const w = Math.max(1, rootEl.clientWidth);
    const h = Math.max(1, rootEl.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  handleResize();
  window.addEventListener('resize', handleResize);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Render immediately so title backdrop is never black/blank while WASM & GLBs initialize
  renderer.render(scene, camera);

  const audio = new AudioManager(false);

  let screen: GameScreen = 'title';
  let paused = false;
  let ready = false;
  let startQueued = false;
  let camYaw = Math.PI - 0.55;
  let camPitch = 0.34;

  let onReadyStart: (() => void) | null = null;
  let onResetAction: (() => void) | null = null;
  let persistHook: (() => Promise<void>) | null = null;

  const ui = new GameUI({
    initialMuted: false,
    onStart: () => {
      audio.unlockAndStartBgm();
      audio.play('ui_click', 0.04);
      if (!ready) {
        startQueued = true;
        ui.hideTitle();
        document.body.classList.remove('on-title');
        return;
      }
      onReadyStart?.();
    },
    onToggleMute: () => {
      const m = audio.toggleMute();
      void persistHook?.();
      return m;
    },
    onReset: () => {
      audio.play('ui_click', 0.04);
      onResetAction?.();
    },
    onHelpToggle: (open) => {
      paused = open;
    },
  });

  const [saved] = await Promise.all([loadProgress(), RAPIER.init()]);
  if (saved.muted) {
    audio.setMuted(true);
    ui.setMuteLabel(true);
  }

  const world = new RAPIER.World({ x: 0, y: -18.0, z: 0 });
  const particles = new ParticleSystem(scene);
  const house = new HouseWorld(scene, world);
  const kitten = new KittenController(scene, world, audio, particles);
  const humans = new HumanManager(scene, audio);

  house.initTextures();
  house.buildStatic();

  let score = 0;
  let bestScore = saved.bestScore;
  let combo = 1;
  let comboTimer = 0;
  let timesShooed = 0;
  let propsBroken = 0;
  let propsKnocked = 0;
  let carryingProp: InteractiveProp | null = null;
  let elapsedSimTime = 0;
  let spawnGraceTimer = 2.5;

  const spawnPos = new THREE.Vector3(-3.2, 0.22, -1.2);
  kitten.teleport(spawnPos, -0.55);

  const enterPlaying = () => {
    screen = 'playing';
    paused = false;
    spawnGraceTimer = 2.5;
    ui.hideTitle();
    document.body.classList.remove('on-title');
    ui.showToast('Time for some mischief! Knock things over & find 5 secrets!');
    setTouchGamepad(true, (dx, dy) => {
      camYaw -= dx * 0.006;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.004, 0.14, 1.05);
    });
  };
  onReadyStart = enterPlaying;
  onResetAction = () => resetHouse();
  ready = true;

  if (startQueued) {
    enterPlaying();
  }

  ui.updateSecretChecklist(house.secretSpots);

  // Stream GLB models in parallel while the house and kitten controller are already live
  void Promise.all([house.loadModels(), kitten.loadModel(), humans.loadAll()]).then(() => {
    house.attachSofaAndSpawnProps();
    audio.init();
  });

  async function persistNow(): Promise<void> {
    await saveProgress({
      schemaVersion: 1,
      bestScore,
      discoveredSecrets: house.secretSpots.filter((s) => s.found).map((s) => s.id),
      muted: audio.isMuted(),
    });
  }
  persistHook = persistNow;

  registerAutoSave(() => ({
    schemaVersion: 1,
    bestScore,
    discoveredSecrets: house.secretSpots.filter((s) => s.found).map((s) => s.id),
    muted: audio.isMuted(),
  }));

  let camDist = 3.55;
  const camTarget = new THREE.Vector3();
  const camDesired = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();

  // Input tracking
  const keys = new Set<string>();
  let jumpQueued = false;
  let swatQueued = false;
  let meowQueued = false;
  let dragQueued = false;
  let draggingMouse = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') {
      jumpQueued = true;
      if (screen === 'playing') e.preventDefault();
    }
    if (e.code === 'KeyE' || e.code === 'KeyF') swatQueued = true;
    if (e.code === 'KeyM') meowQueued = true;
    if (e.code === 'KeyQ') dragQueued = true;
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (screen !== 'playing' || paused) return;
    audio.unlockAndStartBgm();
    if (e.button === 2) {
      dragQueued = true;
      return;
    }
    if (e.button === 0) {
      draggingMouse = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      // Only trigger paw swat on quick click (if not dragged significantly)
      const startX = e.clientX;
      const startY = e.clientY;
      const onUp = (upEvt: PointerEvent) => {
        window.removeEventListener('pointerup', onUp);
        if (Math.hypot(upEvt.clientX - startX, upEvt.clientY - startY) < 8) {
          swatQueued = true;
        }
      };
      window.addEventListener('pointerup', onUp);
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!draggingMouse || screen !== 'playing' || paused) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    camYaw -= dx * 0.0058;
    camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0045, 0.14, 1.05);
  });

  window.addEventListener('pointerup', () => {
    draggingMouse = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener(
    'wheel',
    (e) => {
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.0025, 2.2, 5.8);
    },
    { passive: true }
  );

  function awardChaos(basePoints: number, worldPos: THREE.Vector3, label: string): void {
    comboTimer = 4.0;
    const gained = basePoints * combo;
    score += gained;
    if (score > bestScore) {
      bestScore = score;
    }
    combo = Math.min(5, combo + 1);
    ui.spawnWorldPopup(`+${gained} ${label}`, worldPos, combo >= 4 ? '#ff8b5c' : '#ffdf66');
  }

  function handleSwat(): void {
    const swatOrigin = kitten.getSwatOrigin();
    let hitSomething = false;

    // 1. Check nearby knockable props
    for (const p of house.props) {
      if (p.broken) continue;
      const t = p.body.translation();
      const dx = t.x - swatOrigin.x;
      const dy = t.y - swatOrigin.y;
      const dz = t.z - swatOrigin.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 1.1) {
        hitSomething = true;
        if (carryingProp === p) carryingProp = null;

        const dirX = Math.sin(kitten.yaw);
        const dirZ = Math.cos(kitten.yaw);
        const impulseScale = p.fragile ? 1.85 : 1.45;
        p.body.wakeUp();
        p.body.applyImpulse(
          {
            x: dirX * impulseScale + (Math.random() - 0.5) * 0.4,
            y: p.fragile ? 1.55 : 1.25,
            z: dirZ * impulseScale + (Math.random() - 0.5) * 0.4,
          },
          true
        );
        p.body.applyTorqueImpulse(
          {
            x: (Math.random() - 0.5) * 0.35,
            y: (Math.random() - 0.5) * 0.35,
            z: (Math.random() - 0.5) * 0.35,
          },
          true
        );

        if (!p.knocked && elapsedSimTime - p.lastHitTime > 0.4) {
          p.knocked = true;
          p.lastHitTime = elapsedSimTime;
          propsKnocked++;
          awardChaos(p.points, new THREE.Vector3(t.x, t.y + 0.25, t.z), 'SWAT!');
          audio.play('wood_clatter', 0.12, 60);
          humans.notifyNoise(new THREE.Vector3(t.x, t.y, t.z));
        }
      }
    }

    // 2. Check scratchable furniture
    if (!hitSomething) {
      for (const st of house.scratchTargets) {
        if (st.cooldown > 0) continue;
        if (kitten.position.distanceTo(st.position) <= st.radius + 0.55) {
          st.cooldown = 3.2;
          particles.spawnScratch(swatOrigin);
          audio.play('scratch', 0.1, 120);
          awardChaos(st.points, swatOrigin.clone().add(new THREE.Vector3(0, 0.3, 0)), 'SCRATCH!');
          break;
        }
      }
    }
  }

  function handleCarryToggle(): void {
    if (carryingProp) {
      // Drop / toss lightly forward
      carryingProp.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
      carryingProp.collider.setEnabled(true);
      const fwdX = Math.sin(kitten.yaw);
      const fwdZ = Math.cos(kitten.yaw);
      carryingProp.body.setTranslation(
        {
          x: kitten.position.x + fwdX * 0.52,
          y: kitten.position.y + 0.32,
          z: kitten.position.z + fwdZ * 0.52,
        },
        true
      );
      carryingProp.body.setLinvel({ x: fwdX * 2.2, y: 1.5, z: fwdZ * 2.2 }, true);
      carryingProp = null;
      audio.play('swat', 0.1);
      return;
    }

    let best: InteractiveProp | null = null;
    let bestD = 1.25;
    for (const p of house.props) {
      if (p.broken || !p.draggable) continue;
      const t = p.body.translation();
      const d = Math.hypot(t.x - kitten.position.x, t.y - (kitten.position.y + 0.2), t.z - kitten.position.z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      carryingProp = best;
      best.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
      best.collider.setEnabled(false);
      audio.playMeow();
      if (!best.knocked) {
        best.knocked = true;
        propsKnocked++;
        awardChaos(best.points, kitten.position.clone().add(new THREE.Vector3(0, 0.4, 0)), 'SNATCH!');
      }
    }
  }

  function hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    const dir = new THREE.Vector3().subVectors(to, from);
    const dist = dir.length();
    if (dist < 0.05) return true;
    dir.divideScalar(dist);
    raycaster.set(from, dir);
    raycaster.far = dist - 0.15;
    const hits = raycaster.intersectObjects(house.losMeshes, false);
    return hits.length === 0;
  }

  function gatherInput(): KittenInput {
    let moveX = 0;
    let moveZ = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ -= 1;
    let sneakHeld = keys.has('ShiftLeft') || keys.has('ShiftRight');

    // Hardware gamepad support (left stick + face buttons + right stick camera)
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of gps) {
      if (!gp) continue;
      if (Math.abs(gp.axes[0] ?? 0) > 0.18) moveX += gp.axes[0];
      if (Math.abs(gp.axes[1] ?? 0) > 0.18) moveZ -= gp.axes[1];
      if (Math.abs(gp.axes[2] ?? 0) > 0.18) camYaw -= gp.axes[2] * 0.04;
      if (Math.abs(gp.axes[3] ?? 0) > 0.18) {
        camPitch = THREE.MathUtils.clamp(camPitch + gp.axes[3] * 0.03, 0.14, 1.05);
      }
      if (gp.buttons[0]?.pressed) jumpQueued = true;
      if (gp.buttons[2]?.pressed || gp.buttons[7]?.pressed) swatQueued = true;
      if (gp.buttons[1]?.pressed) sneakHeld = true;
      if (gp.buttons[3]?.pressed) meowQueued = true;
    }

    const input: KittenInput = {
      moveX: THREE.MathUtils.clamp(moveX, -1, 1),
      moveZ: THREE.MathUtils.clamp(moveZ, -1, 1),
      jumpPressed: jumpQueued,
      sneakHeld,
      swatPressed: swatQueued,
      meowPressed: meowQueued,
    };

    jumpQueued = false;
    swatQueued = false;
    meowQueued = false;
    return input;
  }

  function stepSimulation(dt: number): void {
    elapsedSimTime += dt;

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }

    for (const st of house.scratchTargets) {
      if (st.cooldown > 0) st.cooldown = Math.max(0, st.cooldown - dt);
    }

    const input = screen === 'playing' && !paused
      ? gatherInput()
      : { moveX: 0, moveZ: 0, jumpPressed: false, sneakHeld: false, swatPressed: false, meowPressed: false };

    if (dragQueued && screen === 'playing' && !paused) {
      handleCarryToggle();
    }
    dragQueued = false;

    if (input.swatPressed) {
      handleSwat();
    }

    kitten.update(dt, camYaw, input);

    // Gentle auto-follow camera when keyboard-moving without mouse drag
    if (screen === 'playing' && !draggingMouse && (Math.abs(input.moveX) > 0.1 || Math.abs(input.moveZ) > 0.1)) {
      // Slightly steer camera toward kitten's movement heading only when strafing/turning
      const targetCamYaw = kitten.yaw + Math.PI;
      let diff = targetCamYaw - camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      camYaw += diff * Math.min(1, 0.55 * dt);
    }

    // Step Rapier dynamic physics
    world.step();

    // Update carried prop or sync dynamic prop meshes & detect shatter impacts
    for (const p of house.props) {
      if (p.broken) continue;
      if (carryingProp === p) {
        const worldMouth = new THREE.Vector3();
        kitten.mouthAnchor.getWorldPosition(worldMouth);
        p.body.setNextKinematicTranslation({ x: worldMouth.x, y: worldMouth.y, z: worldMouth.z });
        p.mesh.position.copy(worldMouth);
        p.mesh.rotation.y = kitten.yaw;
        continue;
      }

      const t = p.body.translation();
      const q = p.body.rotation();
      p.mesh.position.set(t.x, t.y, t.z);
      p.mesh.quaternion.set(q.x, q.y, q.z, q.w);

      if (p.settleTimer > 0) {
        p.settleTimer -= dt;
        continue;
      }

      const lv = p.body.linvel();
      const speed = Math.hypot(lv.x, lv.y, lv.z);
      const fellOff = p.spawnPos.y - t.y > 0.38;

      if (p.fragile && (fellOff && t.y < 0.35 && speed < 3.5 || (p.knocked && speed > 2.8 && t.y < 0.32))) {
        p.broken = true;
        p.mesh.visible = false;
        p.collider.setEnabled(false);
        p.body.setEnabled(false);
        propsBroken++;
        const pos = new THREE.Vector3(t.x, t.y + 0.1, t.z);
        particles.spawnShatter(pos, p.shardColor);
        const isCookieProp = p.kind === 'cookie_jar' || p.kind === 'cookie_plate';
        if (isCookieProp) {
          particles.spawnBurst(pos, 10, 0xc87d3b, {
            speed: 3.3,
            upBoost: 2.9,
            gravity: 13.5,
            scale: 0.85,
            life: 0.72,
            shape: 'chip',
          });
        }
        audio.play('ceramic_shatter', 0.1, 80);
        awardChaos(p.points, pos, isCookieProp ? 'CRUNCH!' : 'SHATTER!');
        humans.notifyNoise(pos);
      } else if (!p.knocked && (fellOff || p.spawnPos.distanceTo(p.mesh.position) > 0.45)) {
        p.knocked = true;
        propsKnocked++;
        audio.play('wood_clatter', 0.1, 80);
        awardChaos(p.points, p.mesh.position.clone().add(new THREE.Vector3(0, 0.25, 0)), 'TOPPLED!');
        humans.notifyNoise(p.mesh.position);
      }
    }

    // Check Secret Spots discovery
    for (const spot of house.secretSpots) {
      if (!spot.found && kitten.position.distanceTo(spot.position) <= spot.radius) {
        spot.found = true;
        kitten.triggerHappyPurr();
        particles.spawnSecretSparkles(spot.position);
        audio.play('secret_found', 0.02);
        awardChaos(spot.points, spot.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 'SECRET!');
        ui.showToast(`Secret Spot Found: ${spot.name}! (+${spot.points})`, 3.4);
        ui.updateSecretChecklist(house.secretSpots);
        void persistNow();
      }
    }

    // Update Humans AI
    if (screen === 'playing') {
      if (spawnGraceTimer > 0) spawnGraceTimer = Math.max(0, spawnGraceTimer - dt);
      const hidden = kitten.isHiddenUnderFurniture(house.climbableBoxes);
      const onRestricted = kitten.isOnRestrictedSurface(house.climbableBoxes);
      const inSafeZone = spawnGraceTimer > 0 || kitten.position.distanceTo(spawnPos) < 1.35;
      const { caught, escaped } = humans.update(
        dt,
        kitten.position,
        hidden,
        kitten.sneaking,
        onRestricted,
        inSafeZone,
        hasLineOfSight
      );

      if (escaped) {
        awardChaos(40, kitten.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 'SNEAKY ESCAPE!');
        ui.showToast('Slipped away unseen! +40', 2.0);
      }

      if (caught) {
        timesShooed++;
        combo = 1;
        comboTimer = 0;
        spawnGraceTimer = 2.5;
        if (carryingProp) handleCarryToggle();
        kitten.teleport(spawnPos, -0.55);
        humans.reset();
        audio.play('caught', 0.06);
        ui.showToast('Shooed back to the cozy basket! Sneak with Shift!', 2.8);
      }
    }

    particles.update(dt);
    house.updateVisuals(elapsedSimTime);
  }

  function updateCamera(dt: number): void {
    if (screen === 'title') {
      // Gentle cinematic showcase framing the kitten in the basket and cozy living room
      const sway = Math.sin(performance.now() * 0.00035) * 0.35;
      camTarget.set(-5.2, 0.58, 1.4);
      camera.position.set(-1.3 + sway, 1.65, -3.6);
      camera.lookAt(camTarget);
      return;
    }

    camTarget.set(
      kitten.position.x,
      kitten.position.y + (kitten.sneaking ? 0.36 : 0.48),
      kitten.position.z
    );

    const horizDist = Math.cos(camPitch) * camDist;
    const vertDist = Math.sin(camPitch) * camDist;
    camDesired.set(
      camTarget.x + Math.sin(camYaw) * horizDist,
      Math.max(0.28, camTarget.y + vertDist),
      camTarget.z + Math.cos(camYaw) * horizDist
    );

    // Pull camera forward if a wall/tall cabinet lies between kitten and camera
    const camDir = new THREE.Vector3().subVectors(camDesired, camTarget);
    const totalLen = camDir.length();
    if (totalLen > 0.1) {
      camDir.divideScalar(totalLen);
      raycaster.set(camTarget, camDir);
      raycaster.far = totalLen;
      const hits = raycaster.intersectObjects(house.cameraObstacles, false);
      if (hits.length > 0 && hits[0].distance < totalLen) {
        const clamped = Math.max(0.85, hits[0].distance - 0.25);
        camDesired.copy(camTarget).addScaledVector(camDir, clamped);
      }
    }

    camera.position.lerp(camDesired, Math.min(1, 14 * dt));
    camera.lookAt(camTarget);
  }

  function resetHouse(): void {
    if (carryingProp) handleCarryToggle();
    house.resetAllProps();
    humans.reset();
    particles.clear();
    kitten.teleport(spawnPos, -0.55);
    score = 0;
    combo = 1;
    comboTimer = 0;
    propsBroken = 0;
    propsKnocked = 0;
    timesShooed = 0;
    for (const s of house.secretSpots) s.found = false;
    ui.updateSecretChecklist(house.secretSpots);
    ui.showToast('House tidied up! Ready for fresh chaos!');
  }

  function getSnapshot(): GameStateSnapshot {
    return {
      screen,
      score,
      bestScore,
      combo,
      comboTimer: Number(comboTimer.toFixed(2)),
      lives: 9,
      timesShooed,
      secretsFound: house.secretSpots.filter((s) => s.found).length,
      totalSecrets: house.secretSpots.length,
      propsBroken,
      propsKnocked,
      sneaking: kitten.sneaking,
      hidden: kitten.isHiddenUnderFurniture(house.climbableBoxes),
      carrying: carryingProp ? carryingProp.kind : null,
      player: {
        x: Number(kitten.position.x.toFixed(2)),
        y: Number(kitten.position.y.toFixed(2)),
        z: Number(kitten.position.z.toFixed(2)),
        yaw: Number(kitten.yaw.toFixed(2)),
        grounded: kitten.grounded,
        onRestricted: kitten.isOnRestrictedSurface(house.climbableBoxes),
      },
      humans: humans.getInfo(),
    };
  }

  const gameHandle: GameHandle = {
    get state() {
      return getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds / (1 / 60)));
      for (let i = 0; i < steps; i++) {
        stepSimulation(1 / 60);
      }
      updateCamera(1 / 60);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    resetHouse,
    teleportToSecret(index: number) {
      const spot = house.secretSpots[index];
      if (!spot) return;
      kitten.teleport(spot.position.clone().add(new THREE.Vector3(0, 0.1, 0)));
      stepSimulation(1 / 60);
    },
    triggerSwat() {
      swatQueued = true;
    },
  };
  window.game = gameHandle;

  // Main render & fixed-timestep simulation loop using THREE.Timer
  const timer = new THREE.Timer();
  let accumulator = 0;
  const fixedDt = 1 / 60;

  function frame(now: number): void {
    requestAnimationFrame(frame);
    timer.update(now);
    const dt = Math.min(0.05, timer.getDelta());

    if (!paused) {
      accumulator += dt;
      while (accumulator >= fixedDt) {
        stepSimulation(fixedDt);
        accumulator -= fixedDt;
      }
    }

    updateCamera(dt);
    ui.update(dt, getSnapshot(), camera, rootEl.clientWidth, rootEl.clientHeight);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(frame);
}

bootstrap().catch((err) => {
  console.error('Failed to initialize Paws and Clutter:', err);
});
