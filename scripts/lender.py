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


def lend(sound, pitch, low=120):
    """`pitch`: the MIDI note wanted for each singer.FRAME of `sound`. `low`: the deepest note to look for in it, in Hz."""
    at = np.arange(int(len(sound) / singer.RATE * 50)) / 50
    wanted = 440 * 2 ** ((np.interp(at, np.arange(len(pitch)) * singer.FRAME, pitch) - 69) / 12)
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "line.npz"
        np.savez(path, sound=sound, rate=singer.RATE, pitch=wanted, steps=STEPS, hold=HOLD, low=low)
        started = voice()
        started.stdin.write(f"{path}\n")
        started.stdin.flush()
        answer(started, "done")
        sung = np.load(path.with_suffix(".npy"))
    # Back to the rate of the music.
    sung = signal.resample_poly(sung, 147, 80)[: len(sound)].astype(float)
    low = signal.sosfiltfilt(signal.butter(1, 180, fs=singer.RATE, output="sos"), sung)
    return sung + (10 ** (CHEST / 20) - 1) * low


def sing(name, text, syllables, softness=0.0):
    if name != "Tor":
        return singer.sing(name, text, syllables, softness)
    higher = [(part, [(a, b, pitch + GUIDE_UP) for a, b, pitch in notes]) for part, notes in syllables]
    guide = singer.sing("guide", text, higher, softness)
    return lend(guide, np.array(singer.CURVE) - GUIDE_UP)
