import { Howl, Howler } from 'howler';

export type SfxName =
  | 'meow_1'
  | 'meow_2'
  | 'purr'
  | 'swat'
  | 'jump'
  | 'land'
  | 'ceramic_shatter'
  | 'wood_clatter'
  | 'scratch'
  | 'secret_found'
  | 'human_alert'
  | 'caught'
  | 'ui_click';

const SFX_FILES: Record<SfxName, { src: string; vol: number }> = {
  meow_1: { src: 'assets/audio/meow_1.wav', vol: 0.55 },
  meow_2: { src: 'assets/audio/meow_2.wav', vol: 0.52 },
  purr: { src: 'assets/audio/purr.wav', vol: 0.45 },
  swat: { src: 'assets/audio/swat.wav', vol: 0.48 },
  jump: { src: 'assets/audio/jump.wav', vol: 0.40 },
  land: { src: 'assets/audio/land.wav', vol: 0.35 },
  ceramic_shatter: { src: 'assets/audio/ceramic_shatter.wav', vol: 0.62 },
  wood_clatter: { src: 'assets/audio/wood_clatter.wav', vol: 0.45 },
  scratch: { src: 'assets/audio/scratch.wav', vol: 0.52 },
  secret_found: { src: 'assets/audio/secret_found.wav', vol: 0.65 },
  human_alert: { src: 'assets/audio/human_alert.wav', vol: 0.58 },
  caught: { src: 'assets/audio/caught.wav', vol: 0.55 },
  ui_click: { src: 'assets/audio/ui_click.wav', vol: 0.45 },
};

export class AudioManager {
  private bgm: Howl | null = null;
  private sfx = new Map<SfxName, Howl>();
  private unlocked = false;
  private muted = false;
  private lastPlayed = new Map<SfxName, number>();

  constructor(initialMuted = false) {
    this.muted = initialMuted;
    Howler.mute(this.muted);
  }

  public init(): void {
    if (this.bgm) return;
    this.bgm = new Howl({
      src: ['assets/audio/bgm_cozy_mischief.mp3'],
      loop: true,
      volume: 0.28,
      preload: true,
    });

    (Object.keys(SFX_FILES) as SfxName[]).forEach((key) => {
      const cfg = SFX_FILES[key];
      this.sfx.set(
        key,
        new Howl({
          src: [cfg.src],
          volume: cfg.vol,
          preload: true,
        })
      );
    });
  }

  public unlockAndStartBgm(): void {
    this.init();
    if (!this.unlocked) {
      this.unlocked = true;
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        void Howler.ctx.resume();
      }
    }
    if (this.bgm && !this.bgm.playing() && !this.muted) {
      this.bgm.play();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    Howler.mute(this.muted);
    if (!this.muted && this.unlocked && this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public play(name: SfxName, rateJitter = 0.08, minCooldownMs = 45): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    const prev = this.lastPlayed.get(name) ?? 0;
    if (now - prev < minCooldownMs) return;
    this.lastPlayed.set(name, now);

    const sound = this.sfx.get(name);
    if (!sound) return;
    const id = sound.play();
    if (rateJitter > 0) {
      sound.rate(1 + (Math.random() * 2 - 1) * rateJitter, id);
    }
  }

  public playMeow(): void {
    this.play(Math.random() < 0.5 ? 'meow_1' : 'meow_2', 0.1, 260);
  }
}
