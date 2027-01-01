"""Awa sings with CHiAKi; Tor sings the same way, then takes the voice that wik_wav recorded and lends to all (CC BY 4.0).

The guide is sung an octave higher, where CHiAKi is at ease: only the words and their moments are kept from it, and the
pitch asked for is the one of Tor. See documentation/gdd/chanson.md.
"""

import atexit
import subprocess
import tempfile
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy import signal

import singer

VOICES = singer.VOICE.parents[1]
# Its four lowest lines, sung with a low larynx ("Quoll", folders Q1_A2 and Q3_E3 of the validation part), at one level.
LENT = VOICES / "Lem" / "grave.wav"
STEPS, HOLD = 32, 3.0
GUIDE_UP = 12
# A bigger chest: decibels added to the lowest part of the voice.
CHEST = 4.0
HEARD = singer.HEARD


@lru_cache(maxsize=None)
def voice():
    home = VOICES / "SoulX-Singer"
    started = subprocess.Popen(
        [str(VOICES / "soulx-python/Scripts/python.exe"), str(Path(__file__).with_name("lend-voice.py")), str(home), str(home / "pretrained_models/soulx-singer/model-svc.pt"), str(LENT)],
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding="utf8")
    atexit.register(started.kill)
    answer(started, "ready")
    return started


def answer(started, word):
    for line in started.stdout:
        if line.startswith(word):
            return line
    raise RuntimeError("lend-voice.py stopped: its message is above")


def lend(sound, pitch, low=120, voiced=None):
    """`pitch`: the MIDI note wanted for each singer.FRAME of `sound`. `low`: the deepest note to look for in it, in Hz.

    `voiced`: for each frame, whether the voice sounds. Without it, it is looked for in `sound`."""
    at = np.arange(int(len(sound) / singer.RATE * 50)) / 50
    wanted = 440 * 2 ** ((np.interp(at, np.arange(len(pitch)) * singer.FRAME, pitch) - 69) / 12)
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "line.npz"
        known = {} if voiced is None else {"voiced": np.interp(at, np.arange(len(pitch)) * singer.FRAME, voiced) > 0.5}
        np.savez(path, sound=sound, rate=singer.RATE, pitch=wanted, steps=STEPS, hold=HOLD, low=low, **known)
        started = voice()
        started.stdin.write(f"{path}\n")
        started.stdin.flush()
        answer(started, "done")
        sung = np.load(path.with_suffix(".npy"))
    # Back to the rate of the music.
    sung = signal.resample_poly(sung, 147, 80)[: len(sound)].astype(float)
    low = signal.sosfiltfilt(signal.butter(1, 180, fs=singer.RATE, output="sos"), sung)
    return sung + (10 ** (CHEST / 20) - 1) * low


def spoken(sound, low=70, high=230):
    """The pitch of fast speech, in MIDI notes, and whether the voice sounds, for each singer.FRAME of `sound`.

    Each moment offers every pitch it could be; the smoothest way through them wins, so that no syllable leaps an octave.
    """
    rate = singer.RATE
    size, short, long = int(0.04 * rate), int(rate / high), int(rate / low)
    dull = np.pad(signal.sosfiltfilt(signal.butter(2, 900, fs=rate, output="sos"), sound), (size // 2, size + long))
    lags = np.arange(short, long)
    notes = 69 + 12 * np.log2(rate / lags / 440)
    grid = np.arange(notes.min(), notes.max(), 0.25)
    likes, force = [], []
    for start in (np.arange(int(len(sound) / singer.HOP)) * singer.HOP).astype(int):
        ahead = dull[start : start + size + long]
        energy = np.cumsum(np.r_[0, ahead**2])
        energy = energy[size : size + long + 1] - energy[: long + 1]
        like = np.correlate(ahead, ahead[:size], "valid")[: long + 1] / np.sqrt(energy * energy[0] + 1e-12)
        likes.append(np.interp(grid, notes[::-1], like[lags][::-1]))
        force.append(energy[0])
    likes, force = np.array(likes), np.array(force) / max(force)
    strong = force > 10**-3.2
    # Two turns look like one: of two octaves as good, the higher is the true one.
    worth = (likes + 0.003 * grid) * (force**0.15 * strong)[:, None]
    leap = 0.06 * abs(grid[:, None] - grid[None])
    best, back = worth[0], []
    for now in worth[1:]:
        reached = best[None] - leap
        back.append(reached.argmax(1))
        best = reached.max(1) + now
    way = [best.argmax()]
    for before in back[::-1]:
        way.append(before[way[-1]])
    way = np.array(way[::-1])
    return grid[way], strong & (likes[np.arange(len(way)), way] > 0.45)


def speak(sound, lower=0.0):
    """The same words at the same moments (at singer.RATE), in the voice of Tor, `lower` semitones down."""
    pitch, voiced = spoken(sound)
    said = lend(sound, pitch - lower, voiced=voiced)
    return np.pad(said, (0, len(sound) - len(said)))


def sing(name, text, syllables, softness=0.0):
    if name != "Tor":
        return singer.sing(name, text, syllables, softness)
    higher = [(part, [(a, b, pitch + GUIDE_UP) for a, b, pitch in notes]) for part, notes in syllables]
    guide = singer.sing("guide", text, higher, softness)
    return lend(guide, np.array(singer.CURVE) - GUIDE_UP)
