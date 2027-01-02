"""Compose the music of Tison. Every sound is synthesised here, except the title screen.

    python scripts/compose-theme.py [piece ...]

ecran-titre   the title screen: the same tune through nine eras, each one adding its instruments. Played by
              real recordings: run fetch-instruments.py first. Only space is synthesised, as it should be.
ecran-titre-chante   the title screen, sung by Awa and Tor: the words are read in documentation/gdd/chanson.md.
ecran-titre-chante-maquette   the same song by the speaking voices of the studio: the sketch it grew from.
ecran-titre-maquette   the same music, all synthesised: the sketch it grew from.
intro         the ten shots of the intro, with what a neolithic camp could play: bone flute, voices,
              skin drum, stones, rattles, animal horn, bullroarer.
savoir        a knowledge opens: the ember, then the start of the tune, left open. Real recordings.
objectif      a goal is reached: the same start, and the camp brings it home. Real recordings.
theme-tison   first sketch: shots 7 to 10, then the theme as the game would take it over.
theme-eres    first sketch: the same eight bars in four eras.

No name: the title screen. Each goes to documentation/son as an mp3; the titles and the intro also as an mp4, over the drawings.
Needs numpy, scipy, and ffmpeg (on the PATH, or through the imageio-ffmpeg package).
"""

import re
import shutil
import subprocess
import sys
import tempfile
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile

import instruments
import lender
import sing

RATE = 44100
BAR = 2.0
BEAT = BAR / 3
DOCS = Path(__file__).resolve().parent.parent / "documentation"
OUT = DOCS / "son"
rng = np.random.default_rng(4)

# A note: bar, beat in the bar, length in beats, MIDI pitch. Three beats to the bar, in A minor.
# The ember is the first two notes: a fifth that rises, like a breath on the coal.
CALL = [(0, 0, 2, 69), (0, 2, 1, 76), (1, 0, 2, 76), (1, 2, 0.5, 74), (1, 2.5, 0.5, 76), (2, 0, 1.5, 79), (2, 1.5, 0.5, 76), (2, 2, 1, 74), (3, 0, 3, 76)]
ANSWER = [(4, 0, 2, 69), (4, 2, 1, 76), (5, 0, 1.5, 74), (5, 1.5, 0.5, 72), (5, 2, 1, 74), (6, 0, 1, 72), (6, 1, 1, 69), (6, 2, 1, 67), (7, 0, 3, 69)]
THEME = CALL + ANSWER
# The valley opens: the tune climbs to the octave, over major chords.
RISE = [
    (0, 0, 2, 72), (0, 2, 1, 76), (1, 0, 2, 79), (1, 2, 1, 76), (2, 0, 1.5, 81), (2, 1.5, 0.5, 79), (2, 2, 1, 76), (3, 0, 3, 79),
    (4, 0, 2, 81), (4, 2, 1, 79), (5, 0, 1.5, 76), (5, 1.5, 0.5, 74), (5, 2, 1, 72), (6, 0, 2, 74), (6, 2, 1, 76), (7, 0, 3, 74),
]
AM, F, C, G, DM, EM = (45, 52, 57, 60), (41, 53, 57, 60), (48, 52, 55, 60), (43, 50, 55, 59), (50, 53, 57, 62), (40, 52, 55, 59)
THEME_CHORDS = [AM, AM, C, EM, F, DM, G, AM]
RISE_CHORDS = [F, C, AM, G, F, AM, DM, G]


def hertz(pitch):
    return 440 * 2 ** ((pitch - 69) / 12)


def clock(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def envelope(t, length, attack, release):
    return np.clip(t / attack, 0, 1) ** 1.5 * np.clip((length + release - t) / release, 0, 1) ** 2


def band(noise, low, high):
    return signal.sosfilt(signal.butter(2, [low, high], "band", fs=RATE, output="sos"), noise)


def flute(pitch, length):
    """A bone flute: almost a pure tone, air around it, a scoop into the note."""
    t = clock(length + 0.25)
    vibrato = 0.006 * np.sin(2 * np.pi * 4.7 * t + rng.uniform(0, 6)) * np.clip((t - 0.35) / 0.6, 0, 1)
    phase = 2 * np.pi * np.cumsum(hertz(pitch) * (1 + vibrato - 0.03 * np.exp(-t / 0.035))) / RATE
    shape = envelope(t, length, 0.07, 0.22) * (1 + 0.1 * np.sin(2 * np.pi * 4.7 * t))
    tone = np.sin(phase) + 0.22 * np.sin(2 * phase) + 0.1 * np.sin(3 * phase) + 0.03 * np.sin(4 * phase)
    air = band(rng.standard_normal(t.size), hertz(pitch) * 0.9, min(hertz(pitch) * 4, 9000))
    return shape * (0.5 * tone + air * (0.07 + 0.3 * np.exp(-t / 0.04)))


def pluck(pitch, length, damping=0.4, ring=0.9965):
    """A gut string: a burst of noise that goes round a loop and loses its edge."""
    t = clock(max(length, 1.2) + 1.2)
    period = RATE / hertz(pitch)
    whole = int(period - damping)
    rest = period - damping - whole
    burst = np.zeros(t.size)
    burst[:whole] = signal.lfilter([0.5, 0.5], 1, rng.uniform(-1, 1, whole))
    loop = np.convolve([1 - damping, damping], [1 - rest, rest]) * ring
    out = signal.lfilter([1], np.concatenate(([1], np.zeros(whole - 1), -loop)), burst)
    return 2 * out * np.clip((t[-1] - t) / 0.3, 0, 1)


def voices(pitch, length, attack=1.0, release=1.4):
    """A few people humming: detuned voices behind the shape of a mouth."""
    t = clock(length + release)
    out = np.zeros(t.size)
    for cents in (-9, -3, 4, 10):
        drift = 0.003 * np.sin(2 * np.pi * rng.uniform(3.5, 5.2) * t + rng.uniform(0, 6))
        phase = 2 * np.pi * np.cumsum(hertz(pitch) * 2 ** (cents / 1200) * (1 + drift)) / RATE + rng.uniform(0, 6)
        for k in range(1, 19):
            f = k * hertz(pitch)
            mouth = np.exp(-(((f - 420) / 180) ** 2)) + 0.3 * np.exp(-(((f - 950) / 200) ** 2)) + 0.07 * np.exp(-(((f - 2500) / 400) ** 2))
            out += (mouth + 0.02) / k**0.5 * np.sin(k * phase)
    return 0.28 * out * envelope(t, length, attack, release)


def strings(pitch, length, attack=0.5, release=0.9):
    t = clock(length + release)
    out = np.zeros(t.size)
    for cents in (-7, 0, 6):
        drift = 0.0025 * np.sin(2 * np.pi * 5.3 * t + rng.uniform(0, 6))
        phase = np.cumsum(hertz(pitch) * 2 ** (cents / 1200) * (1 + drift)) / RATE + rng.uniform()
        out += 2 * (phase % 1) - 1
    cut = signal.butter(2, min(2600, hertz(pitch) * 6), fs=RATE, output="sos")
    return 0.3 * signal.sosfilt(cut, out) * envelope(t, length, attack, release)


def drone(pitch, length, attack=2.5, release=3.0):
    """A low bowed string that never quite stands still."""
    t = clock(length + release)
    out = np.zeros(t.size)
    for k in range(1, 12):
        swell = 0.6 + 0.4 * np.sin(2 * np.pi * rng.uniform(0.05, 0.22) * t + rng.uniform(0, 6))
        out += swell / k**1.3 * np.sin(2 * np.pi * k * hertz(pitch) * rng.uniform(0.9995, 1.0005) * t + rng.uniform(0, 6))
    return 0.35 * out * envelope(t, length, attack, release)


def drum(force=1.0):
    """A skin on a frame, hit with the hand."""
    t = clock(1.1)
    phase = 2 * np.pi * np.cumsum(72 + 50 * np.exp(-t / 0.03)) / RATE
    skin = np.sin(phase) * np.exp(-t / 0.24) + 0.35 * np.sin(1.59 * phase) * np.exp(-t / 0.11)
    return force * (skin + 0.5 * band(rng.standard_normal(t.size), 180, 1400) * np.exp(-t / 0.018))


def tap(force=1.0):
    """Two stones, or the rim of the drum."""
    t = clock(0.12)
    body = np.sin(2 * np.pi * 1750 * t) + 0.6 * np.sin(2 * np.pi * 2930 * t)
    return force * 0.4 * (body + rng.standard_normal(t.size)) * np.exp(-t / 0.012)


def piano(pitch, length):
    t = clock(length + 1.6)
    out = np.zeros(t.size)
    for k in range(1, 13):
        f = k * hertz(pitch) * (1 + 0.0004 * k * k) ** 0.5
        if f < 12000:
            out += np.exp(-t * (0.6 + 0.35 * k)) / k**1.25 * np.sin(2 * np.pi * f * t)
    return 0.7 * out * np.clip(t / 0.004, 0, 1) * np.clip((length + 1.6 - t) / 1.2, 0, 1)


def glass(pitch, length):
    """A signal in the dark: a clean tone that blooms slowly."""
    t = clock(length + 2.0)
    wobble = 1.6 * np.exp(-t / 0.5) * np.sin(2 * np.pi * 2.0 * hertz(pitch) * t)
    return 0.45 * envelope(t, length, 0.03, 1.9) * np.exp(-t / 2.2) * np.sin(2 * np.pi * hertz(pitch) * t + wobble)


def partials(pitch, length, table):
    """A struck body: (ratio, strength, seconds to fade) for each of its tones."""
    t = clock(length)
    out = sum(level * np.exp(-t / fade) * np.sin(2 * np.pi * ratio * hertz(pitch) * t) for ratio, level, fade in table if ratio * hertz(pitch) < 15000)
    return out * np.clip(t / 0.002, 0, 1) * np.clip((length - t) / 0.1, 0, 1)


def stone(pitch, length=1.0):
    """A slab of stone that rings when it is struck."""
    return partials(pitch, 1.2, ((1, 1, 0.28), (2.76, 0.45, 0.1), (5.4, 0.25, 0.04)))


def bronze(pitch, length=1.0):
    return partials(pitch, 3.5, ((1, 1, 1.0), (2.0, 0.5, 0.7), (2.9, 0.5, 0.5), (4.2, 0.35, 0.3), (5.8, 0.2, 0.2)))


def steeple(pitch, length=1.0):
    return partials(pitch, 7, ((0.5, 0.7, 3.0), (1, 1, 2.0), (1.2, 0.6, 1.5), (1.5, 0.4, 1.2), (2, 0.7, 1.0), (2.67, 0.3, 0.6), (4.1, 0.2, 0.3)))


def anvil(pitch=86, length=1.0):
    return partials(pitch, 1.5, ((1, 1, 0.35), (1.52, 0.8, 0.25), (2.31, 0.7, 0.18), (3.8, 0.5, 0.08)))


def kettledrum(pitch, length=1.0):
    return partials(pitch, 2.2, ((1, 1, 0.6), (1.5, 0.5, 0.4), (1.98, 0.3, 0.3), (2.44, 0.2, 0.2)))


def rattle(length=0.18):
    """Seeds in a gourd: a handful of tiny knocks."""
    t = clock(length + 0.1)
    grains = (rng.random(t.size) < 260 / RATE) * rng.uniform(0.3, 1, t.size) * np.sin(np.pi * np.clip(t / length, 0, 1)) ** 0.7
    return band(signal.fftconvolve(grains, rng.standard_normal(300) * np.exp(-np.arange(300) / 70))[: t.size], 2500, 9000)


def clay(force=1.0):
    """A clay pot with a skin: higher and drier than the frame drum."""
    t = clock(0.5)
    phase = 2 * np.pi * np.cumsum(165 + 60 * np.exp(-t / 0.015)) / RATE
    return force * (np.sin(phase) * np.exp(-t / 0.09) + 0.5 * band(rng.standard_normal(t.size), 700, 3500) * np.exp(-t / 0.012))


def snare(length=0.1):
    t = clock(0.25)
    return band(rng.standard_normal(t.size), 900, 7000) * np.exp(-t / 0.05) + 0.6 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05)


def steam(length=0.3):
    t = clock(length + 0.1)
    return band(rng.standard_normal(t.size), 400, 5000) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.09)


def bullroarer(length):
    """A blade of wood whirled on a cord: the wind, made by hand."""
    t = clock(length)
    turn = np.cumsum(3.2 + 1.8 * np.sin(np.pi * t / length)) / RATE
    phase = 2 * np.pi * np.cumsum((62 + 26 * np.sin(np.pi * t / length)) * (1 + 0.07 * np.sin(2 * np.pi * turn))) / RATE
    blade = sum(np.sin(k * phase) / k for k in range(1, 9)) + 0.9 * band(rng.standard_normal(t.size), 150, 900)
    return blade * (0.45 + 0.55 * np.sin(2 * np.pi * turn) ** 2) * envelope(t, length - 0.8, 1.0, 0.8)


def breath(length):
    """Air alone, through the lips."""
    t = clock(length)
    return band(rng.standard_normal(t.size), 500, 3200) * np.sin(np.pi * np.clip(t / length, 0, 1) ** 0.6) ** 2


def hum(pitch, length):
    """One person, mouth closed."""
    t = clock(length + 0.35)
    wave = 0.007 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - 0.3) / 0.5, 0, 1)
    phase = 2 * np.pi * np.cumsum(hertz(pitch) * (1 + wave - 0.02 * np.exp(-t / 0.05))) / RATE
    tone = sum(np.exp(-(((k * hertz(pitch) - 300) / 260) ** 2)) * np.sin(k * phase) for k in range(1, 9)) + 0.15 * np.sin(phase) + 0.05 * np.sin(3 * phase)
    return (tone + 0.02 * band(rng.standard_normal(t.size), 600, 2500)) * envelope(t, length, 0.12, 0.3)


def blown(pitch, length, edge=1400.0, attack=0.09):
    """A horn: the harder it blows, the brighter it gets. `edge`: where the brightness stops, in hertz."""
    t = clock(length + 0.3)
    shape = envelope(t, length, attack, 0.25)
    phase = 2 * np.pi * np.cumsum(hertz(pitch) * (1 + 0.004 * np.sin(2 * np.pi * 4.8 * t) - 0.02 * np.exp(-t / 0.04))) / RATE
    out = np.zeros(t.size)
    for k in range(1, 26):
        f = k * hertz(pitch)
        if f < 9000:
            out += np.exp(-f / (edge * (0.35 + 0.65 * shape))) * np.sin(k * phase)
    return out * shape


def horn(pitch, length):
    return blown(pitch, length, 420, 0.16)


def lur(pitch, length):
    return blown(pitch, length, 800, 0.13)


def carnyx(pitch, length):
    """The boar-headed trumpet of the Iron Age: rough, with a growl in the throat."""
    sound = blown(pitch, length, 1900, 0.06)
    return sound * (1 + 0.35 * np.sin(2 * np.pi * 27 * np.arange(sound.size) / RATE))


def trumpet(pitch, length):
    return blown(pitch, length, 2600, 0.03)


def aulos(pitch, length):
    """Two reed pipes held by one player, never quite in tune with each other."""
    t = clock(length + 0.1)
    out = np.zeros(t.size)
    for cents in (-6, 7):
        phase = 2 * np.pi * np.cumsum(hertz(pitch) * 2 ** (cents / 1200) * (1 + 0.005 * np.sin(2 * np.pi * 5.5 * t))) / RATE
        for k in range(1, 20):
            f = k * hertz(pitch)
            if f < 9000:
                out += (0.15 + np.exp(-(((f - 1300) / 700) ** 2)) + 0.3 * (k % 2)) / k**0.7 * np.sin(k * phase)
    return out * envelope(t, length, 0.03, 0.08)


def organ(pitch, length):
    t = clock(length + 0.15)
    tone = sum(level * np.sin(2 * np.pi * ratio * hertz(pitch) * t) for ratio, level in ((1, 1), (2, 0.6), (3, 0.25), (4, 0.3), (8, 0.1)))
    return tone * envelope(t, length, 0.05, 0.12)


def fiddle(pitch, length):
    """One bowed string: the medieval vielle, or the wheel of a hurdy-gurdy."""
    t = clock(length + 0.2)
    phase = np.cumsum(hertz(pitch) * (1 + 0.004 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.2) / 0.4, 0, 1))) / RATE
    saw = 2 * (phase % 1) - 1 + 0.15 * band(rng.standard_normal(t.size), 1500, 5000)
    body = signal.sosfilt(signal.butter(2, [220, 3200], "band", fs=RATE, output="sos"), saw)
    return body * envelope(t, length, 0.06, 0.18)


def harpsichord(pitch, length):
    return pluck(pitch, length, damping=0.12, ring=0.9975)[: int((max(length, 0.5) + 0.6) * RATE)]


def pad(pitch, length):
    """A synthesiser: saws that open and close slowly, a little wide of each other."""
    t = clock(length + 1.2)
    saw = sum(2 * ((hertz(pitch) * 2 ** (c / 1200) * t + rng.uniform()) % 1) - 1 for c in (-11, -4, 5, 12))
    dark, bright = (signal.sosfilt(signal.butter(2, cut, fs=RATE, output="sos"), saw) for cut in (600, 2600))
    sweep = 0.5 - 0.5 * np.cos(2 * np.pi * t / (length + 1.2))
    return (dark * (1 - sweep) + bright * sweep) * envelope(t, length, 0.5, 1.1)


def blip(pitch, length):
    t = clock(0.5)
    return (signal.square(2 * np.pi * hertz(pitch) * t, 0.3) * np.exp(-t / 0.05) + np.sin(2 * np.pi * hertz(pitch) * t) * np.exp(-t / 0.16)) * np.clip(t / 0.003, 0, 1) * np.clip((0.5 - t) / 0.1, 0, 1)


@lru_cache(maxsize=None)
def even(play):
    """The same instrument, always as loud as the others: a level of 1 means the same for all."""

    @lru_cache(maxsize=None)
    def played(*how):
        sound = play(*how)
        heard = signal.sosfilt(signal.butter(1, 90, "high", fs=RATE, output="sos"), sound)
        window = max(1, min(heard.size, RATE // 8))
        power = np.convolve(heard**2, np.ones(window) / window, "valid")[:: max(1, window // 8)]
        return 0.12 * sound / np.sqrt(power.max())

    return played


class Score:
    def __init__(self, seconds):
        self.dry = np.zeros((int(seconds * RATE), 2))
        self.wet = np.zeros_like(self.dry)

    def add(self, sound, at, level, pan=0.0, room=0.3):
        start = int(at * RATE)
        sound = sound[: len(self.dry) - start]
        angle = (pan + 1) * np.pi / 4
        stereo = level * sound[:, None] * np.array([np.cos(angle), np.sin(angle)])
        self.dry[start : start + len(sound)] += stereo
        self.wet[start : start + len(sound)] += room * stereo

    def tune(self, notes, at, play, level, shift=0, **where):
        for bar, beat, beats, pitch in notes:
            human = rng.normal(0, 0.008)
            self.add(play(pitch + shift, beats * BEAT * 0.97), max(0, at + bar * BAR + beat * BEAT + human), level, **where)

    def chords(self, chords, at, play, level, **where):
        for bar, chord in enumerate(chords):
            for index, pitch in enumerate(chord[1:]):
                self.add(play(pitch, BAR), at + bar * BAR, level, pan=(index - 1) * 0.55, **where)

    def arpeggio(self, chords, at, level, play=pluck, **where):
        for bar, (bass, *upper) in enumerate(chords):
            for step, pitch in enumerate((bass, upper[1], upper[2], upper[0] + 12, upper[2], upper[1])):
                force = level * (1.15 if step == 0 else 0.75) * rng.uniform(0.88, 1.08)
                self.add(play(pitch, BEAT), at + bar * BAR + step * BEAT / 2 + abs(rng.normal(0, 0.006)), force, pan=0.35, **where)

    def beat(self, bars, at, level):
        for bar in range(bars):
            for beat, force in ((0, 1.0), (2, 0.55)) if bar % 2 == 0 else ((0, 0.85), (1.5, 0.4), (2, 0.6)):
                self.add(drum(force), at + bar * BAR + beat * BEAT, level, room=0.35)
            self.add(tap(rng.uniform(0.6, 1)), at + bar * BAR + BEAT, level * 0.35, pan=-0.4, room=0.4)

    def often(self, play, at, bars, beats, level, **where):
        """The same knock in every bar, at these beats."""
        for bar in range(bars):
            for beat in beats:
                self.add(play(), at + bar * BAR + beat * BEAT + abs(rng.normal(0, 0.006)), level * rng.uniform(0.8, 1.1), **where)

    def mixed(self, tail=3.2, dark=3800):
        """The room is a valley: a short gap, then a long soft tail."""
        t = clock(tail)
        room = rng.standard_normal((t.size, 2)) * np.exp(-t * 6.9 / tail)[:, None] * np.clip((t - 0.018) / 0.03, 0, 1)[:, None]
        room = signal.sosfilt(signal.butter(1, [160, dark], "band", fs=RATE, output="sos"), room, axis=0)
        room /= np.sqrt((room**2).sum(0))
        wet = signal.fftconvolve(self.wet, room, axes=0)[: len(self.dry)]
        mix = signal.sosfilt(signal.butter(2, 32, "high", fs=RATE, output="sos"), self.dry + wet, axis=0)
        mix = np.tanh(mix / np.percentile(abs(mix), 99.9) * 0.6)
        fade = np.clip((len(mix) - np.arange(len(mix))) / (3 * RATE), 0, 1)[:, None]
        return 0.6 * mix / abs(mix).max() * fade


def theme():
    score = Score(89)
    # Shot 7, 0 to 10 s. One note in the silence, then the fifth opens as the crane finds the valley.
    score.add(flute(69, 3.4), 0.6, 0.13, pan=-0.1, room=0.9)
    score.add(drone(33, 26), 3.0, 0.14, room=0.4)
    score.add(flute(69, 1.5), 4.8, 0.2, pan=-0.1, room=0.7)
    score.add(flute(76, 3.2), 6.5, 0.32, pan=-0.1, room=0.8)
    for pitch in (45, 52, 57):
        score.add(voices(pitch, 4.4, attack=2.0, release=2.5), 6.2, 0.2, pan=(pitch - 51) / 12, room=0.7)
    # Shot 8, 10 to 21 s. Tor speaks: the tune stays away, a few strings answer the stones.
    for at, pitch in ((11.0, 57), (11.7, 64), (12.4, 69), (15.0, 53), (15.7, 60), (16.4, 69)):
        score.add(pluck(pitch, 2), at, 0.34, pan=0.3, room=0.6)
    # Shot 9, 21 to 29 s. What is left, laid in the grass: the call, low and bare, unfinished.
    score.tune(CALL[:5], 21.3, flute, 0.22, shift=-12, pan=-0.1, room=0.7)
    for pitch in (41, 53, 57):
        score.add(voices(pitch, 3.2, attack=2.4, release=1.2), 25.0, 0.2, pan=(pitch - 58) / 10, room=0.6)
    # Shot 10, 29 to 37 s. The light of the ember gives the world its colours back: everybody plays.
    score.tune(CALL, 29, flute, 0.55, pan=-0.1, room=0.5)
    score.chords(THEME_CHORDS[:4], 29, voices, 0.3, room=0.5)
    score.arpeggio(THEME_CHORDS[:4], 29, 0.3)
    for bar in range(4):
        score.add(drum(0.6 + 0.12 * bar), 29 + bar * BAR, 0.55, room=0.4)
    # 37 s. The player has the valley. The theme goes on, as the game would hold it.
    score.add(drone(33, 46), 29, 0.2, room=0.3)
    score.tune(ANSWER, 29, flute, 0.52, pan=-0.1, room=0.45)
    score.arpeggio(THEME_CHORDS[4:], 37, 0.32)
    score.beat(4, 37, 0.5)
    score.tune(RISE, 45, flute, 0.5, pan=-0.1, room=0.45)
    score.tune(RISE, 45, voices, 0.3, shift=-12, pan=0.2, room=0.6)
    score.chords(RISE_CHORDS, 45, voices, 0.24, room=0.5)
    score.arpeggio(RISE_CHORDS, 45, 0.32)
    score.beat(8, 45, 0.6)
    score.tune(THEME, 61, flute, 0.52, pan=-0.1, room=0.45)
    score.chords(THEME_CHORDS, 61, strings, 0.22, room=0.5)
    score.arpeggio(THEME_CHORDS, 61, 0.3)
    score.beat(7, 61, 0.5)
    # The ember again, alone.
    score.add(flute(69, 1.5), 79.0, 0.42, pan=-0.1, room=0.9)
    score.add(flute(76, 4.0), 80.6, 0.42, pan=-0.1, room=0.9)
    for pitch in (45, 57, 64):
        score.add(voices(pitch, 5.0, attack=2.0, release=3.5), 79.0, 0.26, pan=(pitch - 57) / 14, room=0.7)
    return score.mixed()


def eras():
    score = Score(80)
    # Neolithic: bone, skin, stones, and a drone.
    score.add(drone(33, 15, 0.6, 2), 0, 0.3)
    score.tune(THEME, 0.1, flute, 0.55, room=0.5)
    score.beat(7, 0.1, 0.55)
    # Ancient city: lyres and a choir.
    score.tune(THEME, 19, pluck, 0.6, pan=-0.2, room=0.5)
    score.tune(THEME, 19, pluck, 0.3, shift=12, pan=0.3, room=0.5)
    score.chords(THEME_CHORDS, 19, voices, 0.34, room=0.6)
    score.arpeggio(THEME_CHORDS, 19, 0.3)
    # Industry: a piano over strings, and a machine that keeps time.
    score.tune(THEME, 38, piano, 0.4, pan=-0.15)
    score.chords(THEME_CHORDS, 38, strings, 0.32, room=0.4)
    for step in range(8 * 6):
        score.add(tap(1.0 if step % 3 == 0 else 0.5), 38 + step * BEAT / 2, 0.22, pan=0.4 if step % 2 else -0.4)
    for bar, chord in enumerate(THEME_CHORDS):
        score.add(piano(chord[0] - 12 if chord[0] > 45 else chord[0], BAR), 38 + bar * BAR, 0.25)
    # Space: the same call, sent from far away. The ember is still the first two notes.
    score.tune(THEME, 57, glass, 0.55, pan=-0.2, room=1.1)
    score.tune(THEME, 57 + BEAT * 1.5, glass, 0.16, shift=12, pan=0.5, room=1.2)
    score.chords(THEME_CHORDS, 57, lambda p, n: voices(p, n, 1.4, 2.2), 0.2, room=1.0)
    score.add(drone(33, 18, 2, 3), 57, 0.22, room=0.5)
    return score.mixed(tail=4.0)


# What each era brings. Every layer gets the bars it plays in: when they start, their chords and tune, and how loud.
def neolithic(score, at, tune, chords, level):
    score.tune(tune, at, even(flute), level, pan=-0.1, room=0.5)
    score.often(even(drum), at, 8, (0, 2), 0.7 * level, room=0.35)
    score.often(lambda: even(stone)(81), at, 8, (1,), 0.25 * level, pan=-0.45, room=0.5)
    for bar in (0, 4):
        for pitch in (45, 52):
            score.add(even(voices)(pitch, 4 * BAR - 1), at + bar * BAR, 0.35 * level, pan=0.1, room=0.6)


def village(score, at, tune, chords, level):
    score.often(even(rattle), at, 8, (0.5, 1, 1.5, 2.5), 0.4 * level, pan=0.5)
    score.often(even(clay), at, 8, (0, 1, 1.5, 2.5), 0.55 * level, pan=-0.3)
    for bar, chord in enumerate(chords):
        for beat in (0, 1.5):
            score.add(even(pluck)(chord[0], BEAT, 0.5), at + bar * BAR + beat * BEAT, 0.7 * level, pan=0.25)


def metals(score, at, tune, chords, level):
    score.arpeggio(chords, at, 0.45 * level, play=even(pluck), room=0.4)
    for bar, chord in enumerate(chords):
        score.add(even(lur)(chord[1], BAR * 0.9), at + bar * BAR, 0.4 * level, pan=-0.4, room=0.5)
        score.add(even(bronze)(chord[2] + 24), at + bar * BAR, 0.16 * level, pan=0.5, room=0.6)


def iron(score, at, tune, chords, level):
    score.tune([note for note in tune if note[2] >= 1], at, even(carnyx), 0.5 * level, shift=-12, pan=0.3, room=0.5)
    score.often(even(anvil), at, 8, (1, 2), 0.16 * level, pan=-0.5, room=0.5)
    score.often(even(drum), at, 8, (0, 0.5, 1.5, 2), 0.55 * level, pan=0.1)


def city(score, at, tune, chords, level):
    score.tune(tune, at, even(aulos), 0.55 * level, pan=0.25, room=0.4)
    score.chords(chords, at, even(organ), 0.22 * level, room=0.5)


def middle_ages(score, at, tune, chords, level):
    score.tune(tune, at, even(fiddle), 0.5 * level, pan=-0.35, room=0.5)
    for bar, chord in enumerate(chords):
        score.add(even(voices)(chord[1] + 12, BAR), at + bar * BAR, 0.3 * level, pan=-0.2, room=0.9)
        score.add(even(voices)(chord[2] + 12, BAR), at + bar * BAR, 0.3 * level, pan=0.2, room=0.9)
    for bar in (0, 4):
        score.add(even(steeple)(57), at + bar * BAR, 0.4 * level, pan=0.4, room=0.8)
        score.add(even(fiddle)(45, 4 * BAR - 0.3), at + bar * BAR, 0.25 * level, pan=-0.5)


def modern(score, at, tune, chords, level):
    score.tune(tune, at, even(strings), 0.45 * level, shift=12, room=0.5)
    score.chords(chords, at, even(strings), 0.2 * level, room=0.5)
    score.arpeggio([tuple(p + 12 for p in chord) for chord in chords], at, 0.25 * level, play=even(harpsichord))
    for bar, chord in enumerate(chords):
        score.add(even(kettledrum)(chord[0]), at + bar * BAR, 0.5 * level, room=0.5)
        if bar % 4 == 3:
            for beat, pitch in ((0, chord[1] + 12), (1, chord[2] + 12), (1.5, chord[2] + 12), (2, chord[3] + 12)):
                score.add(even(trumpet)(pitch, BEAT * 0.45), at + bar * BAR + beat * BEAT, 0.35 * level, pan=0.4, room=0.5)


def industry(score, at, tune, chords, level):
    score.tune(tune, at, even(piano), 0.5 * level, pan=-0.2)
    for bar, chord in enumerate(chords):
        for pitch in (chord[0], chord[0] - 12 if chord[0] > 43 else chord[0] + 12):
            score.add(even(piano)(pitch, BAR), at + bar * BAR, 0.3 * level, pan=-0.2)
        for index, pitch in enumerate(chord[1:]):
            score.add(even(trumpet)(pitch, BAR * 0.85), at + bar * BAR, 0.18 * level, pan=0.3 * index, room=0.5)
    score.often(even(steam), at, 8, (0, 0.5, 1, 1.5, 2, 2.5), 0.14 * level, pan=0.5)
    score.often(even(snare), at, 8, (1, 2, 2.5), 0.22 * level, pan=-0.2)


def space(score, at, tune, chords, level):
    score.chords(chords, at, even(pad), 0.22 * level, room=0.9)
    score.tune(tune, at, even(glass), 0.5 * level, shift=12, pan=-0.3, room=1.0)
    for bar, chord in enumerate(chords):
        for step in range(12):
            score.add(even(blip)(chord[1 + step % 3] + 12 * (1 + step // 3 % 2), 0.1), at + bar * BAR + step * BEAT / 4, 0.16 * level, pan=np.sin(step), room=0.6)
        score.add(even(drone)(chord[0] - 12 if chord[0] > 43 else chord[0], BAR, 0.1, 0.2), at + bar * BAR, 0.4 * level)


ERAS = (neolithic, village, metals, iron, city, middle_ages, modern, industry, space)
ERA_SECONDS = 8 * BAR
OPENING = 8.0


def title():
    """Nine eras of eight bars. An era never silences the ones before: they step back and stay."""
    score = Score(OPENING + 10 * ERA_SECONDS + 14)
    score.add(even(flute)(69, 2.6), 0.6, 0.3, pan=-0.1, room=0.9)
    score.add(even(flute)(76, 3.4), 3.6, 0.38, pan=-0.1, room=0.9)
    for era in range(len(ERAS)):
        at = OPENING + era * ERA_SECONDS
        # The valley opens every other era. Space is heard first almost alone: silence, and a signal.
        tune, chords = (RISE, RISE_CHORDS) if era in (2, 4, 6) else (THEME, THEME_CHORDS)
        for age, play in enumerate(reversed(ERAS[: era + 1])):
            play(score, at, tune, chords, (0.55 + 0.055 * era) * (1.0 if age == 0 else 0.12 if era == 8 else max(0.34, 0.72 * 0.84**age)))
    # Then all nine together, and the bone flute of the first evening to close.
    for era, play in enumerate(ERAS):
        play(score, OPENING + 9 * ERA_SECONDS, RISE, RISE_CHORDS, 0.95 if era in (0, 8) else 0.72)
    end = OPENING + 10 * ERA_SECONDS
    for pitch in (45, 52, 57, 64, 69):
        score.add(even(voices)(pitch, 1.5, 0.05, 3.0), end, 0.3, pan=(pitch - 57) / 14, room=0.9)
    score.add(even(kettledrum)(45), end, 0.8, room=0.6)
    score.add(even(flute)(69, 1.8), end + 4.0, 0.5, pan=-0.1, room=0.9)
    score.add(even(flute)(76, 3.6), end + 6.0, 0.5, pan=-0.1, room=0.9)
    return score.mixed()


def intro():
    """The ten shots of cinematics/intro.sequence.json. Times are seconds from its start."""
    score = Score(99)
    flutes, hums, choir, skin, slab, seeds, horns = (even(play) for play in (flute, hum, voices, drum, stone, rattle, horn))
    # 1 · 0 s. The storm. A horn far away: two notes that go down. The ember is not lit yet.
    score.add(even(bullroarer)(6.4), 0, 0.42, pan=0.3, room=0.6)
    for pitch in (40, 45):
        score.add(choir(pitch, 4.5, 1.2, 1.2), 0.2, 0.26, room=0.6)
    score.add(horns(57, 1.5), 1.2, 0.5, pan=-0.5, room=1.3)
    score.add(horns(52, 1.8), 3.1, 0.45, pan=-0.5, room=1.3)
    # 2 · 6 s. Awa hums the start of the tune over the last coal, and stops halfway. A heart beats.
    for beat in range(4):
        score.add(skin(0.5), 6.6 + 1.9 * beat, 0.22)
        score.add(skin(0.5), 6.95 + 1.9 * beat, 0.14)
    for at, length, pitch in ((7.2, 1.5, 57), (8.8, 1.4, 64), (10.4, 0.7, 62), (11.2, 1.6, 60)):
        score.add(hums(pitch, length), at, 0.34, room=0.25)
    # 3 · 14 s. Dead huts. The flute goes down and does not come home. Then room for Tor.
    score.add(choir(45, 5.5, 1.5, 1.0), 14.2, 0.2, room=0.6)
    for at, length, pitch in ((14.6, 0.9, 72), (15.6, 0.9, 69), (16.6, 1.7, 67)):
        score.add(flutes(pitch, length), at, 0.32, pan=-0.1, room=0.9)
    score.add(skin(1.0), 20.3, 0.4, room=0.5)
    # 4 · 21 s. They go down: the tune walks. At 28 s Awa slips, and everything stops.
    score.tune([note for note in CALL if note[0] < 3], 21, flutes, 0.8, pan=-0.1, room=0.4)
    score.add(flutes(76, 0.9), 27.05, 0.8, pan=-0.1, room=0.4)
    for bar in range(4):
        for beat, force in ((0, 1.0), (1, 0.45), (1.5, 0.5), (2, 0.75)):
            at = 21 + bar * BAR + beat * BEAT
            if at < 27.9:
                score.add(skin(force), at, 0.5 + 0.08 * bar)
        for half in range(6):
            at = 21 + bar * BAR + half * BEAT / 2
            if at < 27.9:
                score.add(seeds(0.16 if half % 2 else 0.1), at, 0.25, pan=0.5)
                score.add(slab(69 if half % 3 else 76), at, 0.14, pan=-0.5)
        if bar < 3:
            for pitch in THEME_CHORDS[bar][1:]:
                score.add(choir(pitch, BAR * 0.9, 0.3, 0.6), 21 + bar * BAR, 0.16, room=0.5)
    score.add(skin(1.0), 28.0, 0.95, room=0.9)
    score.add(seeds(0.5), 28.0, 0.5, room=0.7)
    for pitch in (53, 57, 60):
        score.add(choir(pitch, 1.4, 0.6, 1.2), 29.1, 0.2, room=0.7)
    # The rain takes the ember: the tune sinks, each note weaker than the last.
    for at, length, pitch, level in ((29.8, 0.7, 76, 0.5), (30.6, 0.7, 74, 0.4), (31.4, 0.7, 72, 0.28), (32.2, 0.6, 69, 0.16)):
        score.add(flutes(pitch, length), at, level, pan=-0.1, room=0.7)
        score.add(skin(0.7), at, 0.7 * level)
    # 5 · 33 s. Three breaths. The flute misses, misses again, then the ember catches: la, mi.
    for at, length, level in ((33.9, 0.9, 0.16), (35.4, 0.9, 0.18), (37.4, 1.2, 0.24)):
        score.add(even(breath)(length), at, level, room=0.3)
    score.add(flutes(69, 0.18), 34.65, 0.16, room=0.5)
    score.add(flutes(69, 0.4), 36.05, 0.2, room=0.5)
    score.add(flutes(69, 0.95), 38.4, 0.36, room=0.6)
    score.add(flutes(76, 1.3), 39.5, 0.5, room=0.7)
    for pitch in (45, 52, 60):
        score.add(choir(pitch, 1.0, 0.7, 1.0), 39.4, 0.2, room=0.6)
    # 6 · 41 s. Worn-out feet: the tune hummed low, on a drum that drags.
    for step, at in enumerate((41.0, 42.1, 43.2, 44.3, 45.4)):
        score.add(skin(1.0), at, 0.6 if step % 2 == 0 else 0.45)
        score.add(seeds(0.35), at + 0.3, 0.16, pan=0.4)
    for at, length, pitch in ((41.1, 1.5, 45), (42.7, 0.7, 52), (43.5, 0.9, 50), (44.5, 1.1, 48)):
        score.add(hums(pitch, length), at, 0.36, pan=-0.2, room=0.2)
        score.add(hums(pitch + 12, length), at + 0.03, 0.22, pan=0.25, room=0.2)
    # 7 · 46 s. One note in the silence. When Tor points at the plain, 51.6 s, the fifth opens.
    score.add(flutes(69, 2.6), 46.7, 0.34, pan=-0.1, room=1.0)
    score.add(flutes(69, 1.4), 50.0, 0.5, pan=-0.1, room=0.8)
    score.add(flutes(76, 1.5), 51.6, 0.75, pan=-0.1, room=0.8)
    score.add(flutes(79, 0.9), 53.2, 0.75, pan=-0.1, room=0.8)
    score.add(flutes(81, 1.7), 54.2, 0.8, pan=-0.1, room=0.9)
    for pitch in (41, 48, 53, 57, 60):
        score.add(choir(pitch, 3.0, 1.4, 2.2), 51.3, 0.26, pan=(pitch - 50) / 14, room=0.9)
    score.add(horns(53, 2.2), 51.6, 0.3, pan=0.5, room=1.2)
    score.add(skin(0.8), 51.6, 0.5, room=0.9)
    # 8 · 56 s. Tor's two blows are the ember: la, mi. A trout leaps: the flute leaps. Then room for his line.
    score.add(slab(69), 57.15, 0.5, room=0.5)
    score.add(slab(76), 57.95, 0.5, room=0.5)
    for at, pitch in ((58.7, 74), (59.05, 76), (59.4, 79)):
        score.add(slab(pitch), at, 0.2, pan=0.3, room=0.6)
    for start, run in ((60.2, (76, 79, 81, 84)), (63.0, (79, 81, 84, 88))):
        for step, pitch in enumerate(run):
            score.add(flutes(pitch, 0.09 if step < 3 else 0.3), start + 0.11 * step, 0.34, pan=0.3, room=0.6)
        for pitch in (53, 60):
            score.add(choir(pitch, 0.8, 0.5, 1.2), start, 0.15, room=0.6)
    score.add(choir(45, 1.5, 1.0, 1.2), 64.6, 0.13, room=0.6)
    # 9 · 67 s. The axe, the faggot, the ember: a chord for each, as it touches the grass.
    for at, chord, level in ((68.3, (38, 50, 57), 0.24), (69.75, (43, 50, 55), 0.24), (71.7, (45, 52, 60), 0.24)):
        score.add(skin(0.7), at, 0.34, room=0.5)
        for pitch in chord:
            score.add(choir(pitch, 1.1, 0.3, 1.3), at, level, pan=(pitch - 50) / 16, room=0.7)
    score.add(hums(57, 1.1), 71.8, 0.34, room=0.3)
    score.add(hums(64, 1.6), 73.0, 0.36, room=0.3)
    # 10 · 75 s. The colours come back: the whole camp plays, and hands over to the game at 83 s.
    score.tune(THEME, 75, flutes, 0.95, pan=-0.1, room=0.5)
    score.tune(THEME, 75, hums, 0.35, shift=-12, pan=0.25, room=0.4)
    score.chords(THEME_CHORDS, 75, lambda pitch, length: choir(pitch, length, 0.3, 0.7), 0.24, room=0.6)
    for bar, chord in enumerate(THEME_CHORDS):
        level = 0.7 + 0.1 * min(bar, 3)
        score.add(horns(chord[0], BAR * 0.9), 75 + bar * BAR, 0.3 * level, pan=-0.4, room=0.5)
        for beat, force in ((0, 1.0), (1.5, 0.5), (2, 0.7)):
            score.add(skin(force), 75 + bar * BAR + beat * BEAT, 0.75 * level, room=0.35)
        for half in range(6):
            score.add(seeds(0.14), 75 + (bar + half / 6) * BAR, 0.2 * level, pan=0.5)
            score.add(slab(chord[1 + half % 3] + 12), 75 + (bar + half / 6) * BAR, 0.18 * level, pan=-0.5, room=0.4)
    score.add(flutes(69, 1.3), 91.6, 0.45, pan=-0.1, room=0.9)
    score.add(flutes(76, 3.0), 93.1, 0.45, pan=-0.1, room=0.9)
    return score.mixed()


class Orchestra(Score):
    """Real players in one room. They breathe together, and nobody is exactly on the beat."""

    lead = 1.0
    """How loud the tune is played. Lower when someone sings it."""

    @staticmethod
    def leaning(at):
        """The whole group leans forward and back over a phrase."""
        return 0.05 * np.sin(2 * np.pi * (at - OPENING) / (4 * BAR))

    def note(self, name, at, pitch=0, length=3.0, level=1.0, pan=0.0, room=0.22, cents=0.0, loose=0.011):
        sound, lead = instruments.play(name, pitch, length, cents)
        # Each player is a little early or late.
        at += self.leaning(at) + instruments.rng.normal(0, loose)
        start = max(0, int((at - lead) * RATE))
        sound = sound[: len(self.dry) - start]
        sound = level * instruments.rng.uniform(0.88, 1.1) * sound * np.array([min(1, 1 - pan), min(1, 1 + pan)])
        self.dry[start : start + len(sound)] += sound
        self.wet[start : start + len(sound)] += room * sound

    def sing(self, name, tune, at, level, shift=0, held=0.98, **where):
        """A tune with a shape: each half swells, then lets go; the long notes lead."""
        for bar, beat, beats, pitch in tune:
            swell = 0.8 + 0.3 * np.sin(np.pi * ((bar % 4) + beat / 3) / 4)
            self.note(name, at + bar * BAR + beat * BEAT, pitch + shift, beats * BEAT * held, self.lead * level * swell * (1.0 if beats >= 1 else 0.85), **where)

    def hold(self, name, chords, at, level, voices=(1, 2, 3), shift=0, **where):
        for bar, chord in enumerate(chords):
            for index in voices:
                self.note(name, at + bar * BAR, chord[index] + shift, BAR * 0.97, level, pan=(index - 2) * 0.25, **where)

    def beat(self, name, at, pattern, level, bars=8, length=3.0, **where):
        """`pattern`: the beats of the bar, and how hard each is struck."""
        for bar in range(bars):
            for beat, force in pattern:
                self.note(name, at + bar * BAR + beat * BEAT, length=length, level=level * force, loose=0.009, **where)

    def mixed(self, tail=1.9, fading=3.0):
        """A wooden hall: a few walls first, then a tail that loses its treble before its bass."""
        t = clock(tail)
        noise = instruments.rng.standard_normal((t.size, 2))
        room = np.zeros_like(noise)
        for low, high, seconds in ((120, 400, 1.0), (400, 1500, 0.85), (1500, 4000, 0.55), (4000, 9000, 0.28)):
            part = signal.sosfilt(signal.butter(2, [low, high], "band", fs=RATE, output="sos"), noise, axis=0)
            room += part * np.exp(-t * 6.9 / (tail * seconds))[:, None]
        room *= np.clip((t - 0.012) / 0.05, 0, 1)[:, None]
        for wall in range(10):
            at = int(instruments.rng.uniform(0.007, 0.07) * RATE)
            room[at, wall % 2] += 9 * instruments.rng.choice((-1, 1)) * np.exp(-at / (0.04 * RATE))
        room /= np.sqrt((room**2).sum(0))
        mix = self.dry + signal.fftconvolve(self.wet, room, axes=0)[: len(self.dry)]
        mix = signal.sosfilt(signal.butter(2, 32, "high", fs=RATE, output="sos"), mix, axis=0)
        mix = np.tanh(mix / np.percentile(abs(mix), 99.95) * 0.6)
        fade = np.clip((len(mix) - np.arange(len(mix))) / (fading * RATE), 0, 1)[:, None]
        return 0.7 * mix / abs(mix).max() * fade


def real_neolithic(band, at, tune, chords, level):
    band.sing("ocarina", tune, at, level, pan=-0.1, room=0.3)
    band.beat("frame drum", at, ((0, 1.0),), 1.3 * level)
    band.beat("frame drum, soft", at, ((1.5, 0.45), (2, 0.8)), 1.1 * level, pan=0.15)
    band.beat("stones", at, ((1, 1.0), (2.5, 0.5)), 1.0 * level, pan=-0.5)
    for bar in (0, 4):
        band.note("recorder", at + bar * BAR, 57, 3.6 * BAR, 0.24 * level, pan=0.3, room=0.3)


def real_village(band, at, tune, chords, level):
    band.beat("darbuka", at, ((0, 1.0), (1.5, 0.7)), 1.3 * level, pan=-0.25)
    band.beat("darbuka, edge", at, ((1, 0.8), (2, 0.6), (2.5, 0.9)), 1.2 * level, pan=-0.3)
    band.beat("shaker", at, ((0, 1.0), (0.5, 0.5), (1, 0.8), (1.5, 0.5), (2, 0.8), (2.5, 0.6)), 0.75 * level, pan=0.45)
    band.beat("gourd", at, ((0, 1.0),), 0.7 * level, bars=7, pan=0.5)
    for bar, chord in enumerate(chords):
        band.note("log, low", at + bar * BAR, chord[0], level=1.4 * level, pan=0.25)
        band.note("log, high", at + bar * BAR + 1.5 * BEAT, chord[1], level=1.1 * level, pan=0.3)


def real_metals(band, at, tune, chords, level):
    for bar, (bass, *upper) in enumerate(chords):
        for step, pitch in enumerate((bass, upper[1], upper[2], upper[0] + 12, upper[2], upper[1])):
            band.note("harp", at + (bar + step / 6) * BAR, pitch, 3.0, 0.5 * level * (1.1 if step == 0 else 0.8), pan=0.3)
        band.note("horn", at + bar * BAR, upper[0], BAR * 0.95, 0.42 * level, pan=-0.35, room=0.4)
        if bar % 2 == 0:
            band.note("hand bell", at + bar * BAR, upper[1] + 24, 3.0, 0.8 * level, pan=0.5, room=0.4)


def real_iron(band, at, tune, chords, level):
    band.sing("trombone", [note for note in tune if note[2] >= 1], at, 0.6 * level, shift=-12, pan=0.3, room=0.3)
    band.beat("anvil", at, ((1, 1.0), (2, 0.7)), 0.6 * level, pan=-0.5, room=0.35)
    band.beat("frame drum, dry", at, ((0, 1.0), (0.5, 0.6), (1.5, 0.8), (2, 1.0)), 1.0 * level)


def real_city(band, at, tune, chords, level):
    # Two pipes in one mouth: the same reed twice, never quite in tune with itself.
    band.sing("oboe", tune, at, 0.4 * level, pan=0.2, cents=-7)
    band.sing("oboe", tune, at, 0.3 * level, pan=0.35, cents=8)
    band.hold("organ", chords, at, 0.2 * level, room=0.35)


def real_middle_ages(band, at, tune, chords, level):
    band.sing("psaltery", tune, at, 0.6 * level, pan=-0.3, room=0.35)
    for bar in range(0, 8, 2):
        for pitch in (57, 64):
            band.note("violin, soft", at + bar * BAR, pitch, 2 * BAR, 0.3 * level, pan=-0.45)
    band.hold("organ", chords, at, 0.16 * level, voices=(1, 2), shift=12, room=0.5)
    for bar in (0, 4):
        band.note("church bell", at + bar * BAR, 57, 5.0, 1.1 * level, pan=0.4, room=0.6)


def real_modern(band, at, tune, chords, level):
    band.sing("violins", tune, at, 0.55 * level, pan=-0.25, room=0.35, held=1.05)
    band.sing("violin", tune, at, 0.28 * level, shift=12, pan=-0.15, room=0.35)
    band.hold("violas", chords, at, 0.2 * level, voices=(2, 3), room=0.35)
    band.hold("cellos", chords, at, 0.3 * level, voices=(0, 1), room=0.35)
    for bar, chord in enumerate(chords):
        for step, pitch in enumerate((chord[1], chord[2], chord[3], chord[1] + 12, chord[3], chord[2])):
            band.note("harpsichord", at + (bar + step / 6) * BAR, pitch + 12, BEAT * 0.6, 0.35 * level, pan=0.4)
        band.note("timpani", at + bar * BAR, chord[0], 2.0, 0.9 * level, room=0.35)
        if bar % 4 == 3:
            for beat, pitch in ((0, chord[1] + 12), (1, chord[2] + 12), (1.5, chord[2] + 12), (2, chord[3] + 12)):
                band.note("trumpet", at + bar * BAR + beat * BEAT, pitch, BEAT * 0.45, 0.6 * level, pan=0.35, room=0.35)


def real_industry(band, at, tune, chords, level):
    band.sing("piano", tune, at, 0.7 * level, pan=-0.2)
    band.sing("piano", tune, at, 0.3 * level, shift=-12, pan=-0.2)
    for bar, chord in enumerate(chords):
        band.note("piano", at + bar * BAR, chord[0] - 12, BAR, 0.35 * level, pan=-0.2)
        band.note("tuba", at + bar * BAR, chord[0], BAR * 0.8, 0.28 * level, pan=0.15)
        for index in (1, 2, 3):
            band.note("trombone", at + bar * BAR, chord[index], BAR * 0.85, 0.18 * level, pan=0.15 * index, room=0.35)
    band.beat("snare", at, ((1, 1.0), (2, 0.8)), 0.8 * level, pan=-0.15)
    band.beat("snare, soft", at, ((0.5, 0.7), (1.5, 0.6), (2.5, 1.0), (2.75, 0.8)), 0.5 * level, pan=-0.15)
    band.beat("steam", at, ((0, 1.0), (1, 0.6), (2, 0.6)), 0.4 * level, length=0.1, pan=0.5)


def real_space(band, at, tune, chords, level):
    band.sing("glass", tune, at, 0.27 * level, shift=12, pan=-0.25, room=1.0)
    for bar, chord in enumerate(chords):
        for index in (1, 2, 3):
            band.add(even(pad)(chord[index], BAR), at + bar * BAR, 0.2 * level, pan=(index - 2) * 0.55, room=0.9)
        for step in range(12):
            band.add(even(blip)(chord[1 + step % 3] + 12 * (1 + step // 3 % 2), 0.1), at + (bar + step / 12) * BAR, 0.11 * level, pan=np.sin(step), room=0.7)
        band.add(even(drone)(chord[0] - 12 if chord[0] > 43 else chord[0], BAR, 0.1, 0.2), at + bar * BAR, 0.35 * level)


REAL_ERAS = (real_neolithic, real_village, real_metals, real_iron, real_city, real_middle_ages, real_modern, real_industry, real_space)


def real_title(lead=1.0):
    """The title screen, by real instruments. Same tune, same order, same length as the sketch."""
    return title_band(lead).mixed()


def title_band(lead):
    band = Orchestra(OPENING + 10 * ERA_SECONDS + 14)
    band.lead = lead
    band.note("ocarina", 0.6, 69, 2.6, 0.34 * lead, room=0.5)
    band.note("ocarina", 3.6, 76, 3.4, 0.42 * lead, room=0.5)
    for era in range(len(REAL_ERAS)):
        at = OPENING + era * ERA_SECONDS
        tune, chords = (RISE, RISE_CHORDS) if era in (2, 4, 6) else (THEME, THEME_CHORDS)
        for age, layer in enumerate(reversed(REAL_ERAS[: era + 1])):
            layer(band, at, tune, chords, (0.55 + 0.055 * era) * (1.0 if age == 0 else 0.18 if era == 8 else max(0.3, 0.68 * 0.82**age)))
    for era, layer in enumerate(REAL_ERAS):
        layer(band, OPENING + 9 * ERA_SECONDS, RISE, RISE_CHORDS, 0.95 if era in (0, 6, 8) else 0.7)
    end = OPENING + 10 * ERA_SECONDS
    for name, pitch, level in (("basses", 33, 0.5), ("cellos", 45, 0.5), ("cellos", 52, 0.4), ("violas", 57, 0.4), ("violins", 64, 0.35), ("violins", 69, 0.35), ("timpani", 45, 0.8), ("church bell", 57, 0.35)):
        band.note(name, end, pitch, 2.2, level, room=0.5)
    band.note("ocarina", end + 4.0, 69, 1.8, 0.42 * lead, room=0.5)
    band.note("ocarina", end + 6.0, 76, 3.6, 0.42 * lead, room=0.5)
    return band


def signature(seconds):
    """A short piece for the game, by a neolithic camp. Always the same takes, whatever was played before."""
    instruments.rng = np.random.default_rng(7)
    instruments.last.clear()
    return Orchestra(seconds)


def knowledge():
    """A knowledge opens. Two stones strike the ember, la and mi, and the tune starts up and stays open: what comes next is the player's."""
    band = signature(5.2)
    for at, length, pitch, level in ((0.15, 0.42, 69, 0.75), (0.6, 0.85, 76, 0.95), (1.5, 0.2, 74, 0.75), (1.725, 0.2, 76, 0.85), (1.95, 1.7, 79, 1.0)):
        band.note("ocarina", at, pitch, length, level, pan=-0.1, room=0.35, loose=0.005)
    for at, level in ((0.15, 0.6), (0.6, 0.8)):
        band.note("stones", at, level=level, pan=-0.4, loose=0.004)
    band.note("frame drum, soft", 0.6, level=0.5)
    band.note("frame drum", 1.95, level=0.8)
    for pitch, pan in ((60, 0.35), (64, 0.2), (67, 0.45)):
        band.note("recorder", 1.95, pitch, 1.8, 0.3, pan=pan, room=0.35)
    # It comes back often: softer than a goal.
    return 0.4 * band.mixed(fading=1.0)


def goal():
    """A goal is reached. The same start, then the tune climbs to the octave of its first note: it is home, and the whole camp is there."""
    band = signature(8.6)
    bar, beat, start = 1.5, 0.5, 0.15
    tune = ((0, 2, 69), (2, 1, 76), (3, 1.5, 79), (4.5, 0.5, 76), (5, 1, 74), (6, 1, 74), (7, 1, 76), (8, 1, 79), (9, 4.6, 81))
    for at, beats, pitch in tune:
        level = 0.75 + 0.3 * at / 9
        band.note("ocarina", start + at * beat, pitch, beats * beat * 0.96, level, pan=-0.1, room=0.35, loose=0.006)
        band.note("recorder", start + at * beat, pitch - 12, beats * beat * 0.96, (0.45 if at < 9 else 0.25) * level, pan=0.1, room=0.35)
    for index, chord in enumerate(((60, 64), (60, 64), (62, 67))):
        for side, pitch in enumerate(chord):
            band.note("recorder", start + index * bar, pitch, bar * 0.95, 0.2 + 0.05 * index, pan=0.3 + 0.15 * side, room=0.35)
    for pitch, pan in ((60, 0.4), (64, 0.25)):
        band.note("recorder", start + 3 * bar, pitch, 2.3, 0.34, pan=pan, room=0.4)
    # One blow, then two, then a roll that grows, and everybody lands together.
    for at, level in ((0, 0.8), (3, 0.9), (5, 0.5), (6, 1.0), (7, 0.7), (9, 1.5)):
        band.note("frame drum", start + at * beat, level=level, loose=0.006)
    for step in range(8):
        band.note("frame drum, soft", start + (7 + step / 4) * beat, level=0.35 + 0.08 * step, pan=0.15, loose=0.006)
    for at, level in ((0, 0.6), (2, 0.8), (4, 0.5), (5, 0.6), (6, 0.6), (7, 0.7), (8, 0.8), (9, 1.0), (10, 0.5), (10.5, 0.4), (11, 0.6)):
        band.note("stones", start + at * beat, level=level, pan=-0.45, loose=0.006)
    return band.mixed(fading=1.5)


SONG = DOCS / "gdd" / "chanson.md"
# Each one sings where they speak: Awa an octave under the tune as written, Tor two.
REGISTER = {"Awa": -12, "Tor": -24}


def song():
    """The verses of the page: for each one, its title, who tells its two lines, and the lines with their meaning."""
    found = []
    for verse in re.split(r"^### ", SONG.read_text(encoding="utf8"), flags=re.M)[1:]:
        who = re.findall("Awa|Tor", re.search(r"^\*\*(.+)\*\*$", verse, re.M)[1])
        lines = re.findall(r"^\| ([A-Z][a-z /]+?) \| (.+?) \|$", verse, re.M)
        lines = [(text, meaning) for text, meaning in lines if "/" in text]
        if len(lines) != 2:
            raise ValueError(f"{verse[:40]}: two lines are needed")
        together = " et " in re.search(r"^\*\*(.+)\*\*$", verse, re.M)[1]
        found.append((verse.split("\n")[0].split(" — ")[0], [who, who] if together else [[who[0]], [who[-1]]], lines))
    return found


def syllables(text):
    """What is sung in each bar."""
    return [["".join(part) for word in bar.lower().split() for part in re.findall(r"([ptkmnlrsw]?)([aeiou])([nlr](?![aeiou]))?", word)] for bar in text.split("/")]


def fitted(text, tune):
    """Give each syllable its notes. In a bar with a note to spare, one syllable slides over two; a long last note is said twice."""
    sung = []
    bars = sorted({bar for bar, *_ in tune})
    for bar, parts in zip(bars, syllables(text), strict=True):
        notes = [(bar * BAR + beat * BEAT, (bar * BAR + (beat + beats) * BEAT), pitch) for at, beat, beats, pitch in tune if at == bar]
        if len(notes) == 1:
            start, stop, pitch = notes[0]
            # Time to breathe before the next line.
            notes = [(start, stop - 0.22, pitch)] if len(parts) == 1 else [(start, start + 2 * BEAT, pitch), (start + 2 * BEAT, stop - 0.16, pitch)]
        groups = [[note] for note in notes]
        if len(parts) == len(notes) - 1:
            # The longest note stays alone; of equal ones, the first two are joined.
            groups = [notes[:2], notes[2:]] if notes[0][1] - notes[0][0] < 2 * BEAT - 0.01 else [notes[:1], notes[1:]]
        if len(groups) != len(parts):
            raise ValueError(f"{text}: {len(parts)} syllables for {len(notes)} notes in bar {bar + 1}")
        sung += zip(parts, groups)
    return sung


def under(tune, chords):
    """A second voice below the tune: a note of the chord on the beat, a third on the way."""
    scale = {0, 2, 4, 5, 7, 9, 11}
    found = []
    for bar, beat, beats, pitch in tune:
        held = {note % 12 for note in chords[bar]} if beats >= 1 else scale
        found.append((bar, beat, beats, next(note for note in range(pitch - 3, pitch - 12, -1) if note % 12 in held)))
    return found


def sung_title(choir=lender):
    """Awa and Tor sing over the title screen, and the instruments leave them the tune. `choir`: who lends them a voice."""
    band = title_band(0.4)
    parts = []

    def part(singer, text, notes, at, level, softness=0.0):
        """`notes` as written in the tune; everybody breathes with the orchestra."""
        shift = REGISTER[singer]
        # The singer needs the time of a breath and of a consonant before the first beat.
        early = 0.7
        moved = [(syllable, [(a - notes[0][1][0][0] + early, b - notes[0][1][0][0] + early, pitch + shift) for a, b, pitch in group]) for syllable, group in notes]
        start = at + notes[0][1][0][0]
        sound = choir.sing(singer, text.replace(" /", "") + ".", tuple(moved), softness)
        parts.append((singer, start + band.leaning(start) - early, sound, level))

    part("Tor", "Awa", [("a", [(0, 0.9, 69)]), ("wa", [(0.9, 2.5, 69)])], 0.6, 0.75, 0.6)
    part("Awa", "Tor", [("tor", [(0, 3.0, 76)])], 3.6, 0.75, 0.6)
    for era, (_, tellers, lines) in enumerate(song()):
        at = OPENING + era * ERA_SECONDS
        tune, chords = (RISE, RISE_CHORDS) if era in (2, 4, 6, 9) else (THEME, THEME_CHORDS)
        soft = {0: 0.35, 8: 0.6}.get(era, 0.1)
        for half, (text, _) in enumerate(lines):
            notes = [note for note in tune if note[0] // 4 == half]
            for singer in tellers[half]:
                second = era == 9 and singer == "Tor"
                part(singer, text, fitted(text, under(notes, chords) if second else notes), at, 0.6 if era == 8 else 0.85 if second else 1.0, soft)
            if len(tellers[half]) > 1:
                continue
            other = "Tor" if tellers[half] == ["Awa"] else "Awa"
            if half == 0:
                # The ember answers, and comes up to the note that is held.
                top = notes[-1][3]
                rise = (71, 74, 76) if top == 76 else (74, 76, 79)
                steps = [(part_, [(3 * BAR + i * BEAT, 3 * BAR + (i + 1) * BEAT - (0.16 if i == 2 else 0), pitch)]) for i, (part_, pitch) in enumerate(zip(("tu", "ka", "li"), rise))]
                part(other, "Tukali", steps, at, 0.7, 0.4)
            else:
                word = text.split("/")[-1].strip()
                last = [(bar, beat, beats, 72 if pitch == 69 else 71) for bar, beat, beats, pitch in notes if bar == 7]
                part(other, word.capitalize(), fitted(word, last), at, 0.75, 0.3)
    end = OPENING + 10 * ERA_SECONDS
    for singer in ("Awa", "Tor"):
        part(singer, "Min", [("min", [(0, 1.5, 69)])], end + 4.0, 0.7, 0.8)
        part(singer, "Ino", [("i", [(0, 0.9, 76)]), ("no", [(0.9, 3.0, 76)])], end + 6.0, 0.7, 0.8)

    speech = signal.butter(2, [250, 4000], "band", fs=RATE, output="sos")
    played = ndimage.uniform_filter1d(signal.sosfilt(speech, band.dry.mean(1)) ** 2, 8 * RATE)
    for singer, at, sound, level in parts:
        start = int(at * RATE)
        if start < 0:
            sound, start = sound[-start:], 0
        heard = signal.sosfilt(speech, sound)
        strength = np.sqrt((heard[abs(heard) > 0.05 * abs(heard).max()] ** 2).mean())
        # Above the band, whatever the era plays, and never lost in the silence of the first notes.
        wanted = level * max(2.1 * np.sqrt(played[start : start + len(sound)].mean()), 0.035)
        sound = wanted / strength * sound[: len(band.dry) - start]
        placed = sound[:, None] * ((1.0, 0.8) if singer == "Awa" else (0.8, 1.0))
        band.dry[start : start + len(sound)] += placed
        band.wet[start : start + len(sound)] += 0.3 * placed
    sung_title.parts = parts
    return band.mixed()


def ffmpeg():
    found = shutil.which("ffmpeg")
    if found:
        return found
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


def save(name, mix, film=()):
    """`film`: the pictures to show over the music, and how many seconds each one stays."""
    OUT.mkdir(parents=True, exist_ok=True)
    call = [ffmpeg(), "-y", "-loglevel", "error"]
    with tempfile.TemporaryDirectory() as folder:
        raw = Path(folder) / f"{name}.wav"
        wavfile.write(raw, RATE, (mix * 32767).astype(np.int16))
        subprocess.run([*call, "-i", str(raw), "-b:a", "192k", str(OUT / f"{name}.mp3")], check=True)
        if film:
            inputs, chain = [], ""
            for index, (picture, seconds) in enumerate(film):
                inputs += ["-loop", "1", "-framerate", "12", "-t", str(seconds), "-i", str(DOCS / picture)]
                chain += f"[{index}:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p[p{index}];"
            chain += "".join(f"[p{index}]" for index in range(len(film))) + f"concat=n={len(film)}:v=1:a=0[v]"
            sound = ["-map", "[v]", "-map", f"{len(film)}:a", "-c:v", "libx264", "-crf", "27", "-tune", "stillimage", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]
            subprocess.run([*call, *inputs, "-i", str(raw), "-filter_complex", chain, *sound, "-shortest", str(OUT / f"{name}.mp4")], check=True)
    print(name, f"{len(mix) / RATE:.1f} s")


ERA_PICTURES = ("mocup/ingame/14-nuit-automne", *(f"gdd/illustrations/{name}" for name in ("10-village", "11-metaux", "12-fer", "13-cite", "14-moyen-age", "15-moderne", "16-industriel", "50-colonie-lunaire", "50-colonie-lunaire", "44-tison")))
SHOT_SECONDS = (6, 8, 7, 12, 8, 5, 10, 11, 8, 24)
TITLE_FILM = [(f"{name}.jpg", {0: OPENING + ERA_SECONDS, 10: 14}.get(index, ERA_SECONDS)) for index, name in enumerate(ERA_PICTURES)]


def sung_film(folder):
    """The pictures of the title screen, with the words that are sung and what they mean."""
    from PIL import Image, ImageDraw, ImageFont

    shown = [(0, "Tor : Awa…", "", 3.4), (0, "Awa : Tor…", "", OPENING - 3.4)]
    for era, (_, tellers, lines) in enumerate(song()):
        shown += [(era, f"{' et '.join(who)} : {text.replace(' /', '')}", meaning, 4 * BAR) for who, (text, meaning) in zip(tellers, lines)]
    shown += [(10, "", "", 3.8), (10, "Awa et Tor : Min…  ino.", "Nous…  ici.", 10.2)]
    film = []
    for index, (picture, sung, meaning, seconds) in enumerate(shown):
        image = Image.new("RGB", (1280, 720))
        drawing = Image.open(DOCS / TITLE_FILM[picture][0]).convert("RGB")
        drawing.thumbnail((1280, 720))
        image.paste(drawing, ((1280 - drawing.width) // 2, (720 - drawing.height) // 2))
        pen = ImageDraw.Draw(image)
        for text, size, y, colour in ((sung, 40, 600, "#ffd9a0"), (meaning, 30, 654, "white")):
            pen.text((640, y), text, font=ImageFont.truetype("arial.ttf", size), fill=colour, anchor="mm", stroke_width=4, stroke_fill="black")
        path = folder / f"{index:02}.png"
        image.save(path)
        film.append((path, seconds))
    return film


FILMS = {
    "ecran-titre": TITLE_FILM,
    "ecran-titre-maquette": TITLE_FILM,
    "intro": [(f"gdd/storyboard/intro-{index + 1:02}.jpg", seconds) for index, seconds in enumerate(SHOT_SECONDS)],
}
PIECES = {"ecran-titre": real_title, "ecran-titre-chante": sung_title, "ecran-titre-chante-maquette": lambda: sung_title(sing), "ecran-titre-maquette": title, "intro": intro, "savoir": knowledge, "objectif": goal, "theme-tison": theme, "theme-eres": eras}


if __name__ == "__main__":
    for piece in sys.argv[1:] or ("ecran-titre",):
        rng = np.random.default_rng(4)
        with tempfile.TemporaryDirectory() as folder:
            film = sung_film(Path(folder)) if "chante" in piece else FILMS.get(piece, ())
            save(piece, PIECES[piece](), film)
