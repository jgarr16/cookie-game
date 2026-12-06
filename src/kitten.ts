import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { AudioManager } from './audio';
import type { ParticleSystem } from './particles';
import type { ClimbableBox } from './types';

export interface KittenInput {
  moveX: number; // -1..1 right
  moveZ: number; // -1..1 forward
  jumpPressed: boolean;
  sneakHeld: boolean;
  swatPressed: boolean;
  meowPressed: boolean;
}

export class KittenController {
  public group = new THREE.Group();
  public position = new THREE.Vector3(-4.5, 0.02, 2.2);
  public velocity = new THREE.Vector3();
  public yaw = Math.PI * 0.15;
  public grounded = true;
  public sneaking = false;
  public swatTimer = 0;
  public mouthAnchor = new THREE.Object3D();

  private modelRoot: THREE.Object3D | null = null;
  private bodyPivot: THREE.Object3D | null = null;
  private headPivot: THREE.Object3D | null = null;
  private tailPivot: THREE.Object3D | null = null;
  private tailTipPivot: THREE.Object3D | null = null;
  private legFL: THREE.Object3D | null = null;
  private legFR: THREE.Object3D | null = null;
  private legBL: THREE.Object3D | null = null;
  private legBR: THREE.Object3D | null = null;
  private shadowBlob: THREE.Mesh;
  private swatArc: THREE.Mesh;

  private controller: RAPIER.KinematicCharacterController;
  private body: RAPIER.RigidBody;
  private collider: RAPIER.Collider;

  private walkPhase = 0;
  private idlePhase = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private wasGrounded = true;
  private stepDustTimer = 0;
  private happyPurrTimer = 0;

  private readonly radius = 0.21;
  private readonly halfHeight = 0.12;

  constructor(
    scene: THREE.Scene,
    private world: RAPIER.World,
    private audio: AudioManager,
    private particles: ParticleSystem
  ) {
    this.group.name = 'Kitten';
    this.group.position.copy(this.position);
    scene.add(this.group);

    this.mouthAnchor.position.set(0, 0.27, 0.36);
    this.group.add(this.mouthAnchor);

    // Cute curved paw-swipe arc for visual feedback
    const arcGeo = new THREE.RingGeometry(0.28, 0.42, 14, 1, -0.9, 1.8);
    arcGeo.rotateX(-Math.PI / 2);
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xfff6dc,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.swatArc = new THREE.Mesh(arcGeo, arcMat);
    this.swatArc.position.set(0, 0.28, 0.35);
    this.swatArc.visible = false;
    this.group.add(this.swatArc);

    // Soft grounded shadow disc projected onto the surface directly below the kitten
    const shadowGeo = new THREE.CircleGeometry(0.28, 16);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x2a180d,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.shadowBlob = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowBlob.position.y = 0.015;
    scene.add(this.shadowBlob);

    this.controller = this.world.createCharacterController(0.02);
    this.controller.enableAutostep(0.26, 0.14, true);
    this.controller.enableSnapToGround(0.24);
    this.controller.setMaxSlopeClimbAngle((48 * Math.PI) / 180);
    this.controller.setMinSlopeSlideAngle((55 * Math.PI) / 180);

    const rbDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
      this.position.x,
      this.position.y + this.radius + this.halfHeight,
      this.position.z
    );
    this.body = this.world.createRigidBody(rbDesc);
    const colDesc = RAPIER.ColliderDesc.capsule(this.halfHeight, this.radius)
      .setCollisionGroups(0x00020001); // group 2 (player), collides with group 1 (world/static)
    this.collider = this.world.createCollider(colDesc, this.body);
  }

  public async loadModel(): Promise<void> {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync('assets/models/kitten.glb');
    const model = gltf.scene;

    // Ground the model so feet rest cleanly at y = 0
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

    this.modelRoot = model;
    this.group.add(model);

    this.bodyPivot = model.getObjectByName('BodyPivot') ?? null;
    this.headPivot = model.getObjectByName('HeadPivot') ?? null;
    this.tailPivot = model.getObjectByName('TailPivot') ?? null;
    this.tailTipPivot = model.getObjectByName('TailTipPivot') ?? null;
    this.legFL = model.getObjectByName('LegFL') ?? null;
    this.legFR = model.getObjectByName('LegFR') ?? null;
    this.legBL = model.getObjectByName('LegBL') ?? null;
    this.legBR = model.getObjectByName('LegBR') ?? null;
  }

  public teleport(pos: THREE.Vector3, yaw?: number): void {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    if (yaw !== undefined) this.yaw = yaw;
    this.body.setNextKinematicTranslation({
      x: this.position.x,
      y: this.position.y + this.radius + this.halfHeight,
      z: this.position.z,
    });
    this.body.setTranslation(
      {
        x: this.position.x,
        y: this.position.y + this.radius + this.halfHeight,
        z: this.position.z,
      },
      true
    );
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
  }

  public triggerSwat(): void {
    if (this.swatTimer > 0.12) return;
    this.swatTimer = 0.28;
    this.audio.play('swat', 0.12, 90);
    // Small forward lunge if mid-air or standing
    const fwdX = Math.sin(this.yaw);
    const fwdZ = Math.cos(this.yaw);
    this.velocity.x += fwdX * 1.8;
    this.velocity.z += fwdZ * 1.8;
  }

  public triggerHappyPurr(): void {
    this.happyPurrTimer = 1.2;
    this.audio.play('purr', 0.04, 500);
  }

  public getSwatOrigin(): THREE.Vector3 {
    return new THREE.Vector3(
      this.position.x + Math.sin(this.yaw) * 0.55,
      this.position.y + (this.sneaking ? 0.22 : 0.34),
      this.position.z + Math.cos(this.yaw) * 0.55
    );
  }

  public isHiddenUnderFurniture(boxes: ClimbableBox[]): boolean {
    if (!this.sneaking) return false;
    for (const b of boxes) {
      if (
        b.hideClearanceY !== undefined &&
        this.position.x >= b.minX - 0.15 &&
        this.position.x <= b.maxX + 0.15 &&
        this.position.z >= b.minZ - 0.15 &&
        this.position.z <= b.maxZ + 0.15 &&
        this.position.y < b.hideClearanceY
      ) {
        return true;
      }
    }
    return false;
  }

  public isOnRestrictedSurface(boxes: ClimbableBox[]): boolean {
    if (this.position.y < 0.72) return false;
    for (const b of boxes) {
      if (
        b.restricted &&
        this.position.x >= b.minX - 0.1 &&
        this.position.x <= b.maxX + 0.1 &&
        this.position.z >= b.minZ - 0.1 &&
        this.position.z <= b.maxZ + 0.1 &&
        Math.abs(this.position.y - b.maxY) < 0.35
      ) {
        return true;
      }
    }
    return false;
  }

  public update(dt: number, cameraYaw: number, input: KittenInput): void {
    this.sneaking = input.sneakHeld;

    if (input.meowPressed) {
      this.audio.playMeow();
    }
    if (input.swatPressed) {
      this.triggerSwat();
    }

    if (input.jumpPressed) {
      this.jumpBufferTimer = 0.14;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.grounded) {
      this.coyoteTimer = 0.14;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Camera-relative movement direction
    const camFwdX = -Math.sin(cameraYaw);
    const camFwdZ = -Math.cos(cameraYaw);
    const camRightX = Math.cos(cameraYaw);
    const camRightZ = -Math.sin(cameraYaw);

    let dirX = camRightX * input.moveX + camFwdX * input.moveZ;
    let dirZ = camRightZ * input.moveX + camFwdZ * input.moveZ;
    const mag = Math.hypot(dirX, dirZ);
    if (mag > 0.001) {
      dirX /= mag;
      dirZ /= mag;
    }

    const maxSpeed = this.sneaking ? 2.55 : 5.45;
    const targetVx = dirX * maxSpeed * Math.min(1, mag);
    const targetVz = dirZ * maxSpeed * Math.min(1, mag);
    const accel = this.grounded ? 18.0 : 9.0;
    this.velocity.x += (targetVx - this.velocity.x) * Math.min(1, accel * dt);
    this.velocity.z += (targetVz - this.velocity.z) * Math.min(1, accel * dt);

    // Jump / Pounce
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.velocity.y = this.sneaking ? 6.6 : 8.45; // High athletic leap (~2.15m) to reach high bookshelves & furniture!
      if (mag > 0.1 && !this.sneaking) {
        this.velocity.x += dirX * 1.85;
        this.velocity.z += dirZ * 1.85;
      }
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.audio.play('jump', 0.1);
      this.particles.spawnDust(this.position, 6);
    }

    // Gravity
    this.velocity.y -= 16.5 * dt;
    if (this.velocity.y < -18) this.velocity.y = -18;

    // Move kinematic capsule via Rapier character controller
    const desiredMovement = {
      x: this.velocity.x * dt,
      y: this.velocity.y * dt,
      z: this.velocity.z * dt,
    };
    this.controller.computeColliderMovement(this.collider, desiredMovement, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
    const corrected = this.controller.computedMovement();
    const curT = this.body.translation();
    const nextX = curT.x + corrected.x;
    const nextY = curT.y + corrected.y;
    const nextZ = curT.z + corrected.z;
    this.body.setNextKinematicTranslation({ x: nextX, y: nextY, z: nextZ });

    this.grounded = this.controller.computedGrounded();
    if (this.grounded && this.velocity.y < 0) {
      if (!this.wasGrounded && this.velocity.y < -3.5) {
        this.audio.play('land', 0.12);
        this.particles.spawnDust(this.position, 4);
      }
      this.velocity.y = -0.5;
    }
    this.wasGrounded = this.grounded;

    // Prevent upward velocity sticking on ceiling
    if (desiredMovement.y > 0 && corrected.y < desiredMovement.y * 0.25) {
      this.velocity.y = 0;
    }

    this.position.set(nextX, nextY - (this.radius + this.halfHeight), nextZ);
    this.group.position.copy(this.position);

    // Smooth yaw toward movement
    if (mag > 0.08) {
      const targetYaw = Math.atan2(dirX, dirZ);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, 14 * dt);
    }
    this.group.rotation.y = this.yaw;

    // Ground-projected shadow blob onto surface below kitten for accurate platforming depth
    const shadowRay = new RAPIER.Ray(
      { x: this.position.x, y: this.position.y + 0.15, z: this.position.z },
      { x: 0, y: -1, z: 0 }
    );
    const hit = this.world.castRay(
      shadowRay,
      8.0,
      true,
      RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC,
      undefined,
      this.collider
    );
    const groundY = hit ? this.position.y + 0.15 - hit.timeOfImpact : 0;
    const heightAbove = Math.max(0, this.position.y - groundY);
    this.shadowBlob.position.set(this.position.x, groundY + 0.018, this.position.z);
    const shadowScale = Math.max(0.42, 1.0 - heightAbove * 0.18);
    this.shadowBlob.scale.setScalar(shadowScale);
    (this.shadowBlob.material as THREE.MeshBasicMaterial).opacity = Math.max(0.1, 0.28 - heightAbove * 0.05);

    if (this.swatTimer > 0) {
      this.swatTimer = Math.max(0, this.swatTimer - dt);
      this.swatArc.visible = true;
      const p = 1 - this.swatTimer / 0.28;
      this.swatArc.rotation.y = (p - 0.5) * 1.4;
      this.swatArc.scale.setScalar(0.85 + p * 0.35);
      (this.swatArc.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.8;
    } else {
      this.swatArc.visible = false;
    }
    if (this.happyPurrTimer > 0) this.happyPurrTimer = Math.max(0, this.happyPurrTimer - dt);

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (this.grounded && horizSpeed > 2.2 && !this.sneaking) {
      this.stepDustTimer -= dt;
      if (this.stepDustTimer <= 0) {
        this.stepDustTimer = 0.22;
        this.particles.spawnDust(this.position, 2);
      }
    }

    this.animateRig(dt, horizSpeed);
  }

  private animateRig(dt: number, horizSpeed: number): void {
    if (!this.modelRoot) return;
    this.idlePhase += dt * 2.4;

    const crouchScaleY = this.sneaking ? 0.72 : 1.0;
    const crouchScaleXZ = this.sneaking ? 1.07 : 1.0;
    this.modelRoot.scale.lerp(new THREE.Vector3(crouchScaleXZ, crouchScaleY, crouchScaleXZ), Math.min(1, dt * 14));

    if (horizSpeed > 0.25 && this.grounded) {
      this.walkPhase += dt * (this.sneaking ? 8.0 : 12.5);
    }

    const moving = horizSpeed > 0.25 && this.grounded;
    const stride = moving ? Math.sin(this.walkPhase) * (this.sneaking ? 0.42 : 0.68) : 0;
    const strideAlt = moving ? Math.sin(this.walkPhase + Math.PI * 0.85) * (this.sneaking ? 0.42 : 0.68) : 0;

    if (this.legFL && this.legFR && this.legBL && this.legBR) {
      if (!this.grounded) {
        // Pounce / jump pose!
        this.legFL.rotation.x = -0.65;
        this.legFR.rotation.x = -0.55;
        this.legBL.rotation.x = 0.65;
        this.legBR.rotation.x = 0.55;
      } else {
        this.legFL.rotation.x = stride;
        this.legBR.rotation.x = -stride;
        this.legFR.rotation.x = strideAlt;
        this.legBL.rotation.x = -strideAlt;
      }
    }

    // Swat right paw animation
    if (this.swatTimer > 0 && this.legFR) {
      const t = 1 - this.swatTimer / 0.28;
      const swing = Math.sin(t * Math.PI);
      this.legFR.rotation.x = -1.45 * swing;
      this.legFR.rotation.z = 0.45 * swing;
    } else if (this.legFR) {
      this.legFR.rotation.z = 0;
    }

    if (this.bodyPivot) {
      const bob = moving ? Math.abs(Math.sin(this.walkPhase)) * 0.025 : Math.sin(this.idlePhase) * 0.008;
      this.bodyPivot.position.y = 0.24 + bob;
      this.bodyPivot.rotation.x = !this.grounded ? THREE.MathUtils.clamp(-this.velocity.y * 0.055, -0.42, 0.42) : 0;
      this.bodyPivot.rotation.z = this.swatTimer > 0 ? Math.sin((this.swatTimer / 0.28) * Math.PI) * -0.18 : 0;
    }

    if (this.headPivot) {
      this.headPivot.rotation.z = this.happyPurrTimer > 0 ? Math.sin(this.idlePhase * 2.5) * 0.14 : Math.sin(this.idlePhase * 0.5) * 0.05;
      this.headPivot.rotation.x = this.sneaking ? 0.18 : 0;
    }

    if (this.tailPivot) {
      const wagSpeed = this.happyPurrTimer > 0 ? 5.5 : 2.1;
      this.tailPivot.rotation.y = Math.sin(this.idlePhase * wagSpeed) * 0.28;
      this.tailPivot.rotation.x = this.sneaking ? -0.25 : 0.12 + Math.cos(this.idlePhase) * 0.08;
    }
    if (this.tailTipPivot) {
      this.tailTipPivot.rotation.y = Math.sin(this.idlePhase * 2.4 - 0.7) * 0.32;
    }
  }
}
