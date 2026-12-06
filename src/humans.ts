import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { AudioManager } from './audio';
import type { HumanInfo, HumanState } from './types';

interface HumanConfig {
  name: string;
  modelUrl: string;
  waypoints: THREE.Vector3[];
  speed: number;
  fovRad: number;
  viewDist: number;
}

class HumanAgent {
  public group = new THREE.Group();
  public state: HumanState = 'patrol';
  public suspicion = 0; // 0..1
  public position = new THREE.Vector3();
  public yaw = 0;

  private model: THREE.Object3D | null = null;
  private hipPivot: THREE.Object3D | null = null;
  private headPivot: THREE.Object3D | null = null;
  private armL: THREE.Object3D | null = null;
  private armR: THREE.Object3D | null = null;
  private legL: THREE.Object3D | null = null;
  private legR: THREE.Object3D | null = null;

  private coneMesh: THREE.Mesh;
  private coneMat: THREE.MeshBasicMaterial;
  private ringMesh: THREE.Mesh;
  private badgeSprite: THREE.Sprite;
  private badgeCanvas: HTMLCanvasElement;
  private badgeCtx: CanvasRenderingContext2D;
  private badgeTex: THREE.CanvasTexture;

  private wpIndex = 0;
  private pauseTimer = 0;
  private investigateTarget: THREE.Vector3 | null = null;
  private investigateTimer = 0;
  private alertLoseTimer = 0;
  private walkPhase = 0;
  private lastBadgeState = '';

  constructor(
    scene: THREE.Scene,
    public cfg: HumanConfig,
    private audio: AudioManager
  ) {
    this.position.copy(cfg.waypoints[0]);
    this.group.position.copy(this.position);
    this.group.name = `Human_${cfg.name}`;
    scene.add(this.group);

    // Ground vision cone sector
    const segs = 22;
    const halfFov = cfg.fovRad * 0.5;
    const coneGeo = new THREE.CircleGeometry(cfg.viewDist, segs, Math.PI * 0.5 - halfFov, cfg.fovRad);
    coneGeo.rotateX(-Math.PI / 2);
    this.coneMat = new THREE.MeshBasicMaterial({
      color: 0xf7df94,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.coneMesh = new THREE.Mesh(coneGeo, this.coneMat);
    this.coneMesh.position.y = 0.028;
    this.group.add(this.coneMesh);

    const ringGeo = new THREE.RingGeometry(0.45, 0.56, 20);
    ringGeo.rotateX(-Math.PI / 2);
    this.ringMesh = new THREE.Mesh(ringGeo, this.coneMat);
    this.ringMesh.position.y = 0.03;
    this.group.add(this.ringMesh);

    // Floating status badge (? / !)
    this.badgeCanvas = document.createElement('canvas');
    this.badgeCanvas.width = 128;
    this.badgeCanvas.height = 128;
    this.badgeCtx = this.badgeCanvas.getContext('2d')!;
    this.badgeTex = new THREE.CanvasTexture(this.badgeCanvas);
    this.badgeTex.colorSpace = THREE.SRGBColorSpace;
    this.badgeSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.badgeTex, transparent: true, depthTest: false })
    );
    this.badgeSprite.position.set(0, 2.15, 0);
    this.badgeSprite.scale.set(0.55, 0.55, 0.55);
    this.badgeSprite.visible = false;
    this.group.add(this.badgeSprite);
  }

  public async load(): Promise<void> {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(this.cfg.modelUrl);
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    if (Number.isFinite(box.min.y)) {
      model.position.y -= box.min.y;
    }
    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    this.model = model;
    this.group.add(model);

    this.hipPivot = model.getObjectByName('HipPivot') ?? null;
    this.headPivot = model.getObjectByName('HeadPivot') ?? null;
    this.armL = model.getObjectByName('ArmL') ?? null;
    this.armR = model.getObjectByName('ArmR') ?? null;
    this.legL = model.getObjectByName('LegL') ?? null;
    this.legR = model.getObjectByName('LegR') ?? null;
  }

  public hearNoise(pos: THREE.Vector3): void {
    const d = this.position.distanceTo(pos);
    if (d < 7.5 && this.state !== 'alerted') {
      this.investigateTarget = pos.clone();
      this.investigateTimer = 4.2;
      this.state = 'investigate';
      this.suspicion = Math.max(this.suspicion, 0.45);
    }
  }

  public reset(): void {
    this.position.copy(this.cfg.waypoints[0]);
    this.group.position.copy(this.position);
    this.wpIndex = 0;
    this.state = 'patrol';
    this.suspicion = 0;
    this.pauseTimer = 0.5;
    this.investigateTarget = null;
    this.alertLoseTimer = 0;
    this.updateVisuals();
  }

  public update(
    dt: number,
    kittenPos: THREE.Vector3,
    kittenHidden: boolean,
    kittenSneaking: boolean,
    kittenOnRestricted: boolean,
    kittenInSafeZone: boolean,
    hasLineOfSight: (from: THREE.Vector3, to: THREE.Vector3) => boolean
  ): { caught: boolean; escaped: boolean } {
    let caught = false;
    let escaped = false;

    const toKitten = new THREE.Vector3().subVectors(kittenPos, this.position);
    toKitten.y = 0;
    const dist = toKitten.length();

    // Effective vision distance shrinks when sneaking
    const effectiveRange = kittenSneaking ? this.cfg.viewDist * 0.45 : this.cfg.viewDist;
    let canSee = false;

    if (!kittenHidden && !kittenInSafeZone && dist < effectiveRange) {
      const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const dir = dist > 0.001 ? toKitten.clone().divideScalar(dist) : fwd;
      const angle = Math.acos(THREE.MathUtils.clamp(fwd.dot(dir), -1, 1));
      const inCone = angle <= this.cfg.fovRad * 0.5 || dist < (kittenSneaking ? 0.85 : 1.35);
      if (inCone) {
        const eyeFrom = new THREE.Vector3(this.position.x, 1.5, this.position.z);
        const targetTo = new THREE.Vector3(kittenPos.x, kittenPos.y + 0.25, kittenPos.z);
        canSee = hasLineOfSight(eyeFrom, targetTo);
      }
    }

    if (canSee) {
      const rate = kittenOnRestricted ? 1.85 : kittenSneaking ? 0.42 : 0.72;
      this.suspicion = Math.min(1, this.suspicion + rate * dt);
      this.alertLoseTimer = 3.5;
      if (this.suspicion >= 1 && this.state !== 'alerted') {
        this.state = 'alerted';
        this.audio.play('human_alert', 0.08, 400);
      } else if (this.suspicion > 0.35 && this.state === 'patrol') {
        this.state = 'investigate';
        this.investigateTarget = kittenPos.clone();
        this.investigateTimer = 3.0;
      }
    } else {
      if (this.state === 'alerted') {
        this.alertLoseTimer -= dt;
        if (this.alertLoseTimer <= 0) {
          this.state = 'patrol';
          this.suspicion = 0.12;
          escaped = true;
        }
      } else {
        this.suspicion = Math.max(0, this.suspicion - 0.38 * dt);
        if (this.state === 'investigate') {
          this.investigateTimer -= dt;
          if (this.investigateTimer <= 0) {
            this.state = 'patrol';
            this.investigateTarget = null;
          }
        }
      }
    }

    // Determine steering target
    let targetPos: THREE.Vector3 | null = null;
    let moveSpeed = this.cfg.speed;

    if (this.state === 'alerted') {
      targetPos = kittenPos;
      moveSpeed = this.cfg.speed * 1.65;
      if (dist < 1.05 && Math.abs(kittenPos.y - this.position.y) < 1.35) {
        caught = true;
      }
    } else if (this.state === 'investigate' && this.investigateTarget) {
      targetPos = this.investigateTarget;
      moveSpeed = this.cfg.speed * 1.15;
    } else {
      if (this.pauseTimer > 0) {
        this.pauseTimer -= dt;
      } else {
        targetPos = this.cfg.waypoints[this.wpIndex];
      }
    }

    let moving = false;
    if (targetPos) {
      const dx = targetPos.x - this.position.x;
      const dz = targetPos.z - this.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.25) {
        moving = true;
        const step = Math.min(d, moveSpeed * dt);
        this.position.x += (dx / d) * step;
        this.position.z += (dz / d) * step;
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, 7.5 * dt);
      } else if (this.state === 'patrol') {
        this.wpIndex = (this.wpIndex + 1) % this.cfg.waypoints.length;
        this.pauseTimer = 1.4 + Math.random() * 1.2;
      }
    }

    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;

    this.animateLimbs(dt, moving);
    this.updateVisuals();

    return { caught, escaped };
  }

  private animateLimbs(dt: number, moving: boolean): void {
    if (!this.model) return;
    if (moving) {
      this.walkPhase += dt * (this.state === 'alerted' ? 11 : 6.5);
    }
    const swing = moving ? Math.sin(this.walkPhase) * (this.state === 'alerted' ? 0.65 : 0.42) : 0;

    if (this.legL && this.legR) {
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
    }
    if (this.armL && this.armR) {
      if (this.state === 'alerted') {
        // Waving arms in playful "shoo!" gesture
        this.armL.rotation.x = -1.6 + Math.sin(this.walkPhase * 1.4) * 0.45;
        this.armR.rotation.x = -1.6 - Math.sin(this.walkPhase * 1.4) * 0.45;
      } else {
        this.armL.rotation.x = -swing * 0.7;
        this.armR.rotation.x = swing * 0.7;
      }
    }
    if (this.hipPivot) {
      this.hipPivot.position.y = 0.84 + (moving ? Math.abs(Math.sin(this.walkPhase)) * 0.03 : 0);
    }
    if (this.headPivot) {
      this.headPivot.rotation.y = this.state === 'investigate' ? Math.sin(performance.now() * 0.005) * 0.35 : 0;
    }
  }

  private updateVisuals(): void {
    if (this.state === 'alerted') {
      this.coneMat.color.setHex(0xef4438);
      this.coneMat.opacity = 0.32;
    } else if (this.suspicion > 0.25) {
      this.coneMat.color.setHex(0xf7a828);
      this.coneMat.opacity = 0.25;
    } else {
      this.coneMat.color.setHex(0xf7e39c);
      this.coneMat.opacity = 0.14;
    }

    const badgeKey =
      this.state === 'alerted'
        ? '!'
        : this.suspicion > 0.28
        ? '?'
        : '';

    this.badgeSprite.visible = badgeKey !== '';
    if (badgeKey && badgeKey !== this.lastBadgeState) {
      this.lastBadgeState = badgeKey;
      const ctx = this.badgeCtx;
      ctx.clearRect(0, 0, 128, 128);
      ctx.beginPath();
      ctx.arc(64, 64, 52, 0, Math.PI * 2);
      ctx.fillStyle = badgeKey === '!' ? '#e53935' : '#f59e0b';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#fff8eb';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 74px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeKey, 64, 68);
      this.badgeTex.needsUpdate = true;
    }
  }
}

export class HumanManager {
  private agents: HumanAgent[] = [];

  constructor(scene: THREE.Scene, audio: AudioManager) {
    const maya = new HumanAgent(
      scene,
      {
        name: 'Maya',
        modelUrl: 'assets/models/human_maya.glb',
        waypoints: [
          new THREE.Vector3(3.2, 0, 5.5),
          new THREE.Vector3(-2.5, 0, 7.2),
          new THREE.Vector3(-8.5, 0, 6.2),
          new THREE.Vector3(-8.8, 0, -4.5),
        ],
        speed: 1.5,
        fovRad: (76 * Math.PI) / 180,
        viewDist: 6.0,
      },
      audio
    );

    const leo = new HumanAgent(
      scene,
      {
        name: 'Leo',
        modelUrl: 'assets/models/human_leo.glb',
        waypoints: [
          new THREE.Vector3(6.2, 0, -5.2),
          new THREE.Vector3(3.2, 0, -2.8),
          new THREE.Vector3(9.2, 0, -1.8),
          new THREE.Vector3(8.5, 0, -6.5),
        ],
        speed: 1.45,
        fovRad: (76 * Math.PI) / 180,
        viewDist: 5.8,
      },
      audio
    );

    this.agents.push(maya, leo);
  }

  public async loadAll(): Promise<void> {
    await Promise.all(this.agents.map((a) => a.load()));
  }

  public notifyNoise(pos: THREE.Vector3): void {
    for (const a of this.agents) {
      a.hearNoise(pos);
    }
  }

  public reset(): void {
    for (const a of this.agents) a.reset();
  }

  public update(
    dt: number,
    kittenPos: THREE.Vector3,
    kittenHidden: boolean,
    kittenSneaking: boolean,
    kittenOnRestricted: boolean,
    kittenInSafeZone: boolean,
    hasLineOfSight: (from: THREE.Vector3, to: THREE.Vector3) => boolean
  ): { caught: boolean; escaped: boolean } {
    let caught = false;
    let escaped = false;
    for (const a of this.agents) {
      const res = a.update(
        dt,
        kittenPos,
        kittenHidden,
        kittenSneaking,
        kittenOnRestricted,
        kittenInSafeZone,
        hasLineOfSight
      );
      if (res.caught) caught = true;
      if (res.escaped) escaped = true;
    }
    return { caught, escaped };
  }

  public getInfo(): HumanInfo[] {
    return this.agents.map((a) => ({
      name: a.cfg.name,
      state: a.state,
      suspicion: Number(a.suspicion.toFixed(2)),
      x: Number(a.position.x.toFixed(2)),
      z: Number(a.position.z.toFixed(2)),
    }));
  }
}
