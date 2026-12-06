import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  startScale: number;
  fadeOut: boolean;
}

export class ParticleSystem {
  private particles: Particle[] = [];
  private group = new THREE.Group();
  private geoChip = new THREE.OctahedronGeometry(0.055, 0);
  private geoFluff = new THREE.IcosahedronGeometry(0.06, 0);
  private geoSparkle = new THREE.OctahedronGeometry(0.05, 0);

  constructor(scene: THREE.Scene) {
    this.group.name = 'Particles';
    scene.add(this.group);
  }

  public spawnBurst(
    origin: THREE.Vector3,
    count: number,
    colorHex: number,
    opts?: {
      speed?: number;
      upBoost?: number;
      gravity?: number;
      scale?: number;
      life?: number;
      shape?: 'chip' | 'fluff' | 'sparkle';
      emissive?: boolean;
    }
  ): void {
    const speed = opts?.speed ?? 3.2;
    const upBoost = opts?.upBoost ?? 2.6;
    const gravity = opts?.gravity ?? 12.0;
    const scale = opts?.scale ?? 1.0;
    const maxLife = opts?.life ?? 0.65;
    const shape = opts?.shape ?? 'chip';
    const geo =
      shape === 'fluff' ? this.geoFluff : shape === 'sparkle' ? this.geoSparkle : this.geoChip;

    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: opts?.emissive ? 0.3 : 0.65,
      emissive: opts?.emissive ? new THREE.Color(colorHex) : new THREE.Color(0x000000),
      emissiveIntensity: opts?.emissive ? 0.8 : 0,
      transparent: true,
      opacity: 1,
    });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      mesh.position.x += (Math.random() - 0.5) * 0.16;
      mesh.position.y += Math.random() * 0.12;
      mesh.position.z += (Math.random() - 0.5) * 0.16;
      const s = scale * (0.65 + Math.random() * 0.7);
      mesh.scale.setScalar(s);
      mesh.castShadow = shape === 'chip';
      this.group.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const horiz = (0.35 + Math.random() * 0.85) * speed;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(angle) * horiz,
          upBoost * (0.6 + Math.random() * 0.7),
          Math.sin(angle) * horiz
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12
        ),
        life: maxLife * (0.75 + Math.random() * 0.45),
        maxLife,
        gravity,
        startScale: s,
        fadeOut: true,
      });
    }
  }

  public spawnDust(origin: THREE.Vector3, count = 5): void {
    this.spawnBurst(origin, count, 0xf7e7cf, {
      speed: 1.1,
      upBoost: 0.7,
      gravity: 1.5,
      scale: 0.85,
      life: 0.38,
      shape: 'fluff',
    });
  }

  public spawnShatter(origin: THREE.Vector3, colorHex: number): void {
    this.spawnBurst(origin, 16, colorHex, {
      speed: 3.8,
      upBoost: 3.2,
      gravity: 15.0,
      scale: 1.15,
      life: 0.78,
      shape: 'chip',
    });
  }

  public spawnScratch(origin: THREE.Vector3): void {
    this.spawnBurst(origin, 9, 0xfff0d4, {
      speed: 2.2,
      upBoost: 1.8,
      gravity: 6.5,
      scale: 0.9,
      life: 0.48,
      shape: 'fluff',
    });
  }

  public spawnSecretSparkles(origin: THREE.Vector3): void {
    this.spawnBurst(origin, 22, 0xffd54f, {
      speed: 2.8,
      upBoost: 3.4,
      gravity: 3.2,
      scale: 1.25,
      life: 1.1,
      shape: 'sparkle',
      emissive: true,
    });
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.03) {
        p.mesh.position.y = 0.03;
        p.vel.y = Math.abs(p.vel.y) * 0.35;
        p.vel.x *= 0.75;
        p.vel.z *= 0.75;
      }
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;

      const t = Math.max(0, p.life / p.maxLife);
      p.mesh.scale.setScalar(p.startScale * (0.35 + 0.65 * t));
    }
  }

  public clear(): void {
    for (const p of this.particles) {
      this.group.remove(p.mesh);
    }
    this.particles.length = 0;
  }
}
