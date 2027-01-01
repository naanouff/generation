"""Play real recorded instruments, one note at a time, the way a person would: never twice the same.

The recordings come from fetch-instruments.py (Versilian Studios, CC0), plus four sounds of the author's own library.
"""

import os
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile

RATE = 44100
LIBRARY = Path(os.environ.get("TISON_SOUNDS", "J:/_assetsLibrary"))
REAL = LIBRARY / "Music" / "Instruments CC0"
OWN = LIBRARY / "SFX" / "Universal Sound FX"
VCSL, VSCO = REAL / "VCSL", REAL / "VSCO-2-CE"
STEPS = {name: step for step, name in enumerate(("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"))}
rng = np.random.default_rng(7)


@dataclass(frozen=True)
class Instrument:
    folder: Path
    """Which files of the folder it may play."""
    take: str = r"\.wav$"
    """What to add to the octave written in the file name to get the real one."""
    octave: int = 2
    """Seconds to fade a note that is let go. None: struck or plucked, it rings on its own."""
    release: float | None = None
    """Measure each recording and bring it in tune. Off where the lowest tone is too weak to measure."""
    tuned: bool = False
    """The pitch of a recording whose name does not say it."""
    pitch: float | None = None


PIPES, PLUCKED, STRUCK = VCSL / "Aerophones/Edge-blown Aerophones", VCSL / "Chordophones", VCSL / "Idiophones/Struck Idiophones"
SKINS = VCSL / "Membranophones/Struck Membranophones"
BAND = {
    "ocarina": Instrument(PIPES / "Ocarina, Typical/Sustains/Sus", release=0.16, tuned=True),
    "recorder": Instrument(PIPES / "Baroque Tenor Recorder/Sustain", release=0.3, tuned=True),
    "frame drum": Instrument(SKINS / "Frame Drum", r"HDrumL_Hit_v3", pitch=0),
    "frame drum, soft": Instrument(SKINS / "Frame Drum", r"HDrum[LS]_Hit_v2|HDrumS_Hit_v3", pitch=0),
    "frame drum, dry": Instrument(SKINS / "Frame Drum", r"HitMuted_v3", pitch=0),
    "stones": Instrument(OWN / "IMPACTS/Stone", r"Stone_On_Stone_0[1-8]", pitch=0),
    "darbuka": Instrument(SKINS / "Darbuka", r"Darbuka_1_hit", pitch=0),
    "darbuka, edge": Instrument(SKINS / "Darbuka", r"Darbuka_[2-5]_hit", pitch=0),
    "shaker": Instrument(STRUCK / "Shaker, Small", r"Faster_(Down|Up)", pitch=0),
    "gourd": Instrument(STRUCK / "Shaker, Large", r"Shake1", pitch=0),
    "log, low": Instrument(STRUCK / "Slit Drum", r"Lo_MedM", pitch=44.8),
    "log, high": Instrument(STRUCK / "Slit Drum", r"Hi_MedM", pitch=51.1),
    "harp": Instrument(PLUCKED / "Composite Chordophones/Folk Harp"),
    "horn": Instrument(VSCO / "Brass/F Horn/sus", r"_v[23]_", release=0.3),
    "hand bell": Instrument(STRUCK / "Hand Bells, Nepalese", r"HB_1", pitch=84.85),
    "trombone": Instrument(VSCO / "Brass/Tenor Trombone/sus", r"_v3_", release=0.18, tuned=True),
    "anvil": Instrument(STRUCK / "Anvil", r"_v[23]_", pitch=0),
    "oboe": Instrument(VSCO / "Woodwinds/Oboe/Sus", r"_v3_", release=0.12, tuned=True),
    "organ": Instrument(PIPES / "Renaissance Organ/8'", release=0.25),
    "psaltery": Instrument(PLUCKED / "Zithers/Psaltery, Bowed and Plucked/LongBow", release=0.35, tuned=True),
    "violin": Instrument(VSCO / "Strings/Solo Violin/Arco Vib", r"_f\.", octave=1, release=0.25, tuned=True),
    "violin, soft": Instrument(VSCO / "Strings/Solo Violin/Arco Vib", r"_p\.", octave=1, release=0.4, tuned=True),
    "church bell": Instrument(OWN / "FOLEY/CHURCH_BELL", r"BELL_03", pitch=55.2),
    "violins": Instrument(VSCO / "Strings/Violin Section/susVib", r"_v2", release=0.4, tuned=True),
    "violas": Instrument(VSCO / "Strings/Viola Section/susvib", r"_v1_", release=0.5, tuned=True),
    "cellos": Instrument(VSCO / "Strings/Cello Section/susvib", r"_v1_1", release=0.5, tuned=True),
    "basses": Instrument(VSCO / "Strings/Solo Contrabass/SusNV", r"_v1_", release=0.4),
    "harpsichord": Instrument(PLUCKED / "Zithers/Harpsichord, Italian/Sustains/stop1", release=0.2),
    "timpani": Instrument(VSCO / "Percussion/Timpani", r"Hit_v[34]"),
    "trumpet": Instrument(VSCO / "Brass/Trumpet/sus", r"_v3_", release=0.14, tuned=True),
    "piano": Instrument(VSCO / "Keys/Upright Nr1", r"_(f|mf)_", octave=1, release=0.5, tuned=True),
    "tuba": Instrument(VSCO / "Brass/Tuba/sus", r"_v[23]_", release=0.2),
    "snare": Instrument(SKINS / "Snare Drum, Rope Tension/Hi", r"_vl[34]_", pitch=0),
    "snare, soft": Instrument(SKINS / "Snare Drum, Rope Tension/Hi", r"_vl2_", pitch=0),
    "steam": Instrument(OWN / "ENGINES_MOTORS_GENERATORS", r"GENERATOR_Steam_0[12]", release=0.12, pitch=0),
    "glass": Instrument(VCSL / "Idiophones/Friction Idiophones/Wine Glasses/Sustains/Fast", release=1.2, tuned=True),
}
"""The five kettles, lowest first, by their ringing tone."""
KETTLES = {"Timpani1": 41.5, "Timpani2": 46.8, "Timpani3": 49.5, "Timpani4": 52.45, "Timpani5": 54.6}


def hertz(pitch):
    return 440 * 2 ** ((pitch - 69) / 12)


@lru_cache(maxsize=None)
def takes(name):
    """The recordings of an instrument, each with its pitch."""
    played = BAND[name]
    found = []
    for path in sorted(played.folder.glob("*.wav")):
        if not re.search(played.take, path.name):
            continue
        note = re.search(r"_([A-G]#?)(\d)[_.]", path.name)
        kettle = KETTLES.get(path.name[:8])
        pitch = played.pitch if played.pitch is not None else kettle if kettle else STEPS[note[1]] + 12 * (int(note[2]) + played.octave)
        found.append((path, pitch))
    if not found:
        raise FileNotFoundError(f"{name}: nothing to play in {played.folder}")
    return found


@lru_cache(maxsize=None)
def recording(path, pitch, tuned):
    """The sound in stereo, where it starts, how loud it is, and its exact pitch."""
    rate, sound = wavfile.read(path)
    sound = sound.astype(float) / (np.iinfo(sound.dtype).max if sound.dtype.kind == "i" else 1)
    sound = sound if sound.ndim > 1 else np.repeat(sound[:, None], 2, axis=1)
    if rate != RATE:
        sound = signal.resample_poly(sound, RATE, rate, axis=0)
    heard = signal.sosfilt(signal.butter(1, 90, "high", fs=RATE, output="sos"), sound.mean(1))
    power = ndimage.uniform_filter1d(heard**2, 441)
    start = int(np.argmax(power > power.max() * 0.1))
    window = min(heard.size, RATE // 8)
    loud = np.sqrt(ndimage.uniform_filter1d(heard**2, window)[start : start + 2 * RATE].max())
    if tuned:
        piece = heard[start + RATE // 8 : start + RATE // 8 + 3 * RATE // 2]
        level = abs(np.fft.rfft(piece * np.hanning(piece.size), 1 << 18))
        tones = np.fft.rfftfreq(1 << 18, 1 / RATE)
        near = (tones > hertz(pitch - 0.7)) & (tones < hertz(pitch + 0.7))
        top = tones[near][level[near].argmax()]
        # With vibrato the tone is spread out: the ear hears its middle.
        spread = (tones > top * 0.975) & (tones < top * 1.025)
        pitch = 69 + 12 * np.log2(np.average(tones[spread], weights=level[spread] ** 2) / 440)
    return sound, start, loud, pitch


last = {}


def choose(name, pitch):
    """A recording close to this note, and not the one just played."""
    near = sorted(takes(name), key=lambda take: abs(take[1] - pitch))
    close = [take for take in near if abs(take[1] - pitch) <= max(2.1, abs(near[0][1] - pitch) + 0.1)][:4]
    fresh = [take for take in close if take[0] != last.get(name)] or close
    chosen = fresh[min(int(rng.exponential(0.7)), len(fresh) - 1)] if BAND[name].pitch is None else fresh[rng.integers(len(fresh))]
    last[name] = chosen[0]
    return chosen


def play(name, pitch=0, length=3.0, cents=0.0):
    """One note at an even loudness. Gives the sound and how many seconds of breath or bow come before the beat."""
    played = BAND[name]
    path, written = choose(name, pitch)
    sound, start, loud, actual = recording(path, written, played.tuned)
    unpitched = played.pitch == 0
    speed = 2 ** ((rng.normal(0, 0.25) if unpitched else pitch - actual + (cents + rng.normal(0, 3)) / 100) / 12)
    lead = min(start, int(0.1 * RATE))
    fade = played.release if played.release else 0.4
    count = int((lead / RATE + length + fade) * RATE)
    count = min(count, int((len(sound) - start + lead - 4) / speed))
    at = start - lead + np.arange(count) * speed
    first = max(0, int(at[0]) - 4)
    piece = sound[first : int(at[-1]) + 8]
    out = np.stack([ndimage.map_coordinates(piece[:, side], [at - first], order=3, mode="nearest") for side in (0, 1)], axis=1)
    t = np.arange(count) / RATE
    gone = np.clip((t[-1] - t) / min(fade, t[-1] / 2), 0, 1)
    shape = np.clip(t / 0.004, 0, 1) * np.sin(gone * np.pi / 2) ** 2
    return 0.12 / loud * out * shape[:, None], lead / RATE / speed
