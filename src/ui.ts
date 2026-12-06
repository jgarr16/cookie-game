import * as THREE from 'three';
import type { GameStateSnapshot, SecretSpotDef } from './types';

interface FloatingPopup {
  el: HTMLDivElement;
  worldPos: THREE.Vector3;
  age: number;
  duration: number;
}

export class GameUI {
  private scoreEl = document.getElementById('hud-score')!;
  private bestEl = document.getElementById('hud-best')!;
  private comboEl = document.getElementById('hud-combo')!;
  private comboLabelEl = document.getElementById('hud-combo-label')!;
  private comboFillEl = document.getElementById('hud-combo-fill')!;
  private secretsEl = document.getElementById('hud-secrets')!;
  private toastEl = document.getElementById('hud-toast')!;
  private statusEl = document.getElementById('hud-status')!;
  private popupsContainer = document.getElementById('floating-popups')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private helpModal = document.getElementById('help-modal')!;
  private helpSpotsList = document.getElementById('help-spots-list')!;
  private muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
  private startBtn = document.getElementById('btn-start') as HTMLButtonElement;
  private helpBtn = document.getElementById('btn-help') as HTMLButtonElement;
  private helpCloseBtn = document.getElementById('btn-help-close') as HTMLButtonElement;
  private resetBtn = document.getElementById('btn-reset') as HTMLButtonElement;

  private toastTimer = 0;
  private popups: FloatingPopup[] = [];
  private projVec = new THREE.Vector3();

  constructor(handlers: {
    onStart: () => void;
    onToggleMute: () => boolean;
    onReset: () => void;
    onHelpToggle: (open: boolean) => void;
    initialMuted: boolean;
  }) {
    this.setMuteLabel(handlers.initialMuted);

    this.startBtn.addEventListener('click', () => {
      handlers.onStart();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = handlers.onToggleMute();
      this.setMuteLabel(muted);
    });

    this.resetBtn.addEventListener('click', () => {
      handlers.onReset();
    });

    this.helpBtn.addEventListener('click', () => {
      this.helpModal.classList.remove('hidden');
      handlers.onHelpToggle(true);
    });

    this.helpCloseBtn.addEventListener('click', () => {
      this.helpModal.classList.add('hidden');
      handlers.onHelpToggle(false);
    });
  }

  public setMuteLabel(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'Muted' : 'Sound On';
  }

  public hideTitle(): void {
    this.titleOverlay.classList.add('hidden');
  }

  public showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
  }

  public isHelpOpen(): boolean {
    return !this.helpModal.classList.contains('hidden');
  }

  public showToast(message: string, duration = 2.6): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    this.toastTimer = duration;
  }

  public spawnWorldPopup(text: string, worldPos: THREE.Vector3, color = '#ffdf66'): void {
    const el = document.createElement('div');
    el.className = 'float-pop';
    el.textContent = text;
    el.style.color = color;
    this.popupsContainer.appendChild(el);
    this.popups.push({
      el,
      worldPos: worldPos.clone(),
      age: 0,
      duration: 1.05,
    });
  }

  public updateSecretChecklist(spots: SecretSpotDef[]): void {
    this.helpSpotsList.innerHTML = spots
      .map(
        (s) =>
          `<div style="margin-bottom:4px;">${s.found ? '★' : '☆'} <strong>${s.name}</strong> (${s.room}) — <span style="opacity:0.85">${s.found ? 'Discovered!' : s.hint}</span></div>`
      )
      .join('');
  }

  public update(
    dt: number,
    state: GameStateSnapshot,
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number
  ): void {
    this.scoreEl.textContent = String(state.score);
    this.bestEl.textContent = `Best: ${state.bestScore}`;
    this.secretsEl.textContent = `${state.secretsFound}/${state.totalSecrets}`;

    if (state.combo > 1 && state.comboTimer > 0) {
      this.comboEl.classList.add('active');
      this.comboLabelEl.textContent = `x${state.combo} Mischief!`;
      this.comboFillEl.style.transform = `scaleX(${Math.min(1, state.comboTimer / 4.0)})`;
    } else {
      this.comboEl.classList.remove('active');
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.remove('show');
      }
    }

    const anyAlerted = state.humans.some((h) => h.state === 'alerted');
    const anySus = state.humans.some((h) => h.suspicion > 0.35);
    if (state.screen === 'playing') {
      if (anyAlerted) {
        this.statusEl.textContent = 'Spotted! Run or Hide!';
        this.statusEl.className = 'status-pill show alerted';
      } else if (state.hidden) {
        this.statusEl.textContent = 'Hidden in Shadows';
        this.statusEl.className = 'status-pill show';
      } else if (state.carrying) {
        this.statusEl.textContent = `Carrying ${state.carrying} (Q / R-Click to drop)`;
        this.statusEl.className = 'status-pill show';
      } else if (state.sneaking) {
        this.statusEl.textContent = 'Sneaking Quietly';
        this.statusEl.className = 'status-pill show';
      } else if (anySus) {
        this.statusEl.textContent = 'Human Looking Nearby...';
        this.statusEl.className = 'status-pill show';
      } else {
        this.statusEl.className = 'status-pill';
      }
    } else {
      this.statusEl.className = 'status-pill';
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.age += dt;
      if (p.age >= p.duration) {
        p.el.remove();
        this.popups.splice(i, 1);
        continue;
      }
      const prog = p.age / p.duration;
      this.projVec.copy(p.worldPos);
      this.projVec.y += prog * 0.85;
      this.projVec.project(camera);

      if (this.projVec.z > 1) {
        p.el.style.opacity = '0';
        continue;
      }
      const sx = (this.projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-this.projVec.y * 0.5 + 0.5) * viewportH;
      p.el.style.left = `${sx}px`;
      p.el.style.top = `${sy}px`;
      p.el.style.opacity = String(prog > 0.65 ? Math.max(0, 1 - (prog - 0.65) / 0.35) : 1);
      const sc = 0.85 + Math.sin(Math.min(1, prog * 3) * Math.PI * 0.5) * 0.25;
      p.el.style.transform = `translate(-50%, -50%) scale(${sc})`;
    }
  }
}
