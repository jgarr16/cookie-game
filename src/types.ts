import type * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface SecretSpotDef {
  id: string;
  name: string;
  room: string;
  hint: string;
  position: THREE.Vector3;
  radius: number;
  points: number;
  found: boolean;
  markerGroup?: THREE.Group;
}

export type PropKind =
  | 'vase'
  | 'treat_jar'
  | 'plant_pot'
  | 'mug'
  | 'cookie_jar'
  | 'teapot'
  | 'cookie_plate'
  | 'cat_figurine'
  | 'book'
  | 'yarn'
  | 'bowl'
  | 'cereal'
  | 'slipper';

export interface InteractiveProp {
  id: string;
  kind: PropKind;
  mesh: THREE.Object3D;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  fragile: boolean;
  draggable: boolean;
  points: number;
  broken: boolean;
  knocked: boolean;
  spawnPos: THREE.Vector3;
  spawnQuat: THREE.Quaternion;
  settleTimer: number;
  lastHitTime: number;
  shardColor: number;
}

export interface ScratchTarget {
  id: string;
  label: string;
  position: THREE.Vector3;
  radius: number;
  points: number;
  cooldown: number;
  mesh?: THREE.Object3D;
}

export interface ClimbableBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  restricted?: boolean;
  hideClearanceY?: number;
}

export type HumanState = 'patrol' | 'investigate' | 'alerted';

export interface HumanInfo {
  name: string;
  state: HumanState;
  suspicion: number;
  x: number;
  z: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  combo: number;
  comboTimer: number;
  lives: number;
  timesShooed: number;
  secretsFound: number;
  totalSecrets: number;
  propsBroken: number;
  propsKnocked: number;
  sneaking: boolean;
  hidden: boolean;
  carrying: string | null;
  player: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    grounded: boolean;
    onRestricted: boolean;
  };
  humans: HumanInfo[];
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  resetHouse(): void;
  teleportToSecret(index: number): void;
  triggerSwat(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        onAutoSave?(
          callback: (reason: string) => Record<string, unknown> | void,
          options?: { intervalMs?: number; key?: string }
        ): () => void;
      };
      gamepad?: {
        setControls(controls: {
          dpad?: true | 'arrows' | 'wasd';
          a?: true | string | { label: string; key: string };
          b?: true | string | { label: string; key: string };
          x?: true | string | { label: string; key: string };
          y?: true | string | { label: string; key: string };
          look?: (dx: number, dy: number) => void;
          zoom?: true;
        } | null): void;
      };
    };
  }
}
