import os
import numpy as np
from scipy.io import wavfile

OUT_DIR = "assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)
SR = 44100


def save_wav(name: str, data: np.ndarray):
    peak = np.max(np.abs(data))
    if peak > 1e-6:
        data = data / max(peak, 1.0) * 0.85
    pcm = np.int16(np.clip(data, -1.0, 1.0) * 32767)
    wavfile.write(os.path.join(OUT_DIR, name), SR, pcm)


def env_ad(n: int, attack_s: float, decay_s: float) -> np.ndarray:
    t = np.arange(n) / SR
    a = np.clip(t / max(attack_s, 1e-4), 0.0, 1.0)
    d = np.exp(-np.maximum(t - attack_s, 0.0) / max(decay_s, 1e-4))
    return a * d


def make_meow(filename: str, f_start: float, f_peak: float, f_end: float, dur: float):
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Pitch contour: rise quickly then dip gently
    u = t / dur
    freq = np.where(
        u < 0.35,
        f_start + (f_peak - f_start) * np.sin((u / 0.35) * np.pi * 0.5),
        f_peak + (f_end - f_peak) * ((u - 0.35) / 0.65) ** 1.3,
    )
    # Subtle vibrato
    freq += np.sin(2 * np.pi * 6.5 * t) * 14.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    # Harmonic vocal timbre (kitten formant)
    sig = (
        0.55 * np.sin(phase)
        + 0.30 * np.sin(2.0 * phase + 0.3)
        + 0.14 * np.sin(3.0 * phase + 0.7)
        + 0.06 * np.sin(4.0 * phase)
    )
    # Soft breathy air
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 0.03, n)
    amp = np.sin(np.pi * u) ** 0.85 * np.exp(-1.1 * u)
    out = (sig + noise) * amp
    save_wav(filename, out)


def make_purr():
    dur = 0.95
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # 26 Hz purr rattle modulated over warm low fundamental
    mod = 0.5 + 0.5 * np.sin(2 * np.pi * 25.0 * t)
    base = 0.6 * np.sin(2 * np.pi * 52.0 * t) + 0.35 * np.sin(2 * np.pi * 104.0 * t)
    rng = np.random.default_rng(7)
    breath = rng.normal(0, 0.08, n)
    env = np.sin(np.pi * t / dur) ** 0.7
    save_wav("purr.wav", (base * (0.45 + 0.55 * mod) + breath * mod) * env * 0.65)


def make_swat():
    dur = 0.18
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    rng = np.random.default_rng(11)
    noise = rng.normal(0, 1.0, n)
    # Band-limited whoosh via simple moving difference
    whoosh = np.convolve(noise, [0.5, -0.5], mode="same") * env_ad(n, 0.015, 0.045)
    # Soft paw pop
    freq = 360 * np.exp(-18 * t) + 140
    phase = 2 * np.pi * np.cumsum(freq) / SR
    pop = np.sin(phase) * env_ad(n, 0.004, 0.03)
    save_wav("swat.wav", 0.55 * whoosh + 0.65 * pop)


def make_jump():
    dur = 0.22
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    freq = 280 + 420 * (t / dur) ** 0.75
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sig = (0.7 * np.sin(phase) + 0.25 * np.sin(2 * phase)) * env_ad(n, 0.01, 0.08)
    save_wav("jump.wav", sig)


def make_land():
    dur = 0.14
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    freq = 160 * np.exp(-22 * t) + 60
    phase = 2 * np.pi * np.cumsum(freq) / SR
    rng = np.random.default_rng(19)
    thud = np.sin(phase) * env_ad(n, 0.003, 0.035) + rng.normal(0, 0.18, n) * env_ad(n, 0.002, 0.02)
    save_wav("land.wav", thud)


def make_ceramic_shatter():
    dur = 0.65
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    rng = np.random.default_rng(99)
    out = np.zeros(n)
    # Initial impact crack
    crack = rng.normal(0, 1.0, n) * env_ad(n, 0.001, 0.025)
    out += crack * 0.7
    # Multiple sparkling ceramic/glass shard pings
    shard_times = [0.0, 0.02, 0.05, 0.09, 0.14, 0.21, 0.29]
    for idx, st in enumerate(shard_times):
        start = int(st * SR)
        if start >= n:
            continue
        rem = n - start
        f1 = rng.uniform(1900, 4600)
        f2 = f1 * rng.uniform(1.38, 1.85)
        ts = np.arange(rem) / SR
        ping = (np.sin(2 * np.pi * f1 * ts) + 0.6 * np.sin(2 * np.pi * f2 * ts)) * np.exp(-ts / rng.uniform(0.04, 0.12))
        out[start:] += ping * (0.42 * (0.88 ** idx))
    save_wav("ceramic_shatter.wav", out)


def make_wood_clatter():
    dur = 0.35
    n = int(SR * dur)
    rng = np.random.default_rng(31)
    out = np.zeros(n)
    for idx, st in enumerate([0.0, 0.07, 0.15]):
        start = int(st * SR)
        rem = n - start
        ts = np.arange(rem) / SR
        f = 220 + idx * 45
        hit = (
            np.sin(2 * np.pi * f * ts)
            + 0.4 * np.sin(2 * np.pi * (f * 2.1) * ts)
            + rng.normal(0, 0.25, rem)
        ) * np.exp(-ts / 0.032)
        out[start:] += hit * (0.7 ** idx)
    save_wav("wood_clatter.wav", out)


def make_scratch():
    dur = 0.24
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    rng = np.random.default_rng(55)
    noise = rng.normal(0, 1.0, n)
    hp = np.convolve(noise, [1, -1.8, 0.85], mode="same")
    # 3 quick claw rips
    burst = (
        np.exp(-((t - 0.04) / 0.018) ** 2)
        + np.exp(-((t - 0.10) / 0.018) ** 2)
        + np.exp(-((t - 0.17) / 0.022) ** 2)
    )
    save_wav("scratch.wav", hp * burst * 0.5)


def make_secret_found():
    dur = 0.9
    n = int(SR * dur)
    notes = [523.25, 659.25, 783.99, 1046.50]  # C5 E5 G5 C6
    out = np.zeros(n)
    for i, f in enumerate(notes):
        start = int(i * 0.09 * SR)
        rem = n - start
        ts = np.arange(rem) / SR
        tone = (np.sin(2 * np.pi * f * ts) + 0.35 * np.sin(2 * np.pi * f * 2 * ts)) * np.exp(-ts / 0.24)
        out[start:] += tone * 0.45
    save_wav("secret_found.wav", out)


def make_human_alert():
    dur = 0.42
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Playful two-syllable surprised "Hey!" tone + alert chime
    f = np.where(t < 0.14, 330 + 210 * (t / 0.14), 520 - 140 * ((t - 0.14) / 0.28))
    phase = 2 * np.pi * np.cumsum(f) / SR
    voice = (0.65 * np.sin(phase) + 0.3 * np.sin(2 * phase) + 0.15 * np.sin(3 * phase)) * env_ad(n, 0.015, 0.15)
    chime = np.sin(2 * np.pi * 880 * t) * env_ad(n, 0.005, 0.09) * 0.35
    save_wav("human_alert.wav", voice + chime)


def make_caught():
    dur = 0.48
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    freq = 640 * np.exp(-3.2 * t) + 180
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sig = (0.7 * np.sin(phase) + 0.25 * np.sin(2 * phase)) * env_ad(n, 0.01, 0.18)
    save_wav("caught.wav", sig)


def make_ui_click():
    dur = 0.09
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    sig = (np.sin(2 * np.pi * 740 * t) + 0.4 * np.sin(2 * np.pi * 1480 * t)) * env_ad(n, 0.002, 0.022)
    save_wav("ui_click.wav", sig)


if __name__ == "__main__":
    make_meow("meow_1.wav", 520, 860, 620, 0.34)
    make_meow("meow_2.wav", 640, 960, 740, 0.26)
    make_purr()
    make_swat()
    make_jump()
    make_land()
    make_ceramic_shatter()
    make_wood_clatter()
    make_scratch()
    make_secret_found()
    make_human_alert()
    make_caught()
    make_ui_click()
    print("Generated all SFX WAVs in", OUT_DIR)
