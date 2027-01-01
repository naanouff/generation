"""Make a spoken voice of the studio sing: its mouth is kept, its pitch and its length become those of the tune.

speak.py says a line and tells when each letter is heard. Here the sound is split into what the mouth does, frame by
frame, and the note it was said on. The note is then replaced: see documentation/gdd/chanson.md for the song.
"""

import base64
import io
import json
import os
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile

RATE = 44100
FRAME = 0.005
HOP = round(RATE * FRAME)
SIZE = 2048
TOP = 10000
PIPER = Path(os.environ.get("PIPER", Path.home() / "piper"))
BREATHY = set("ptks")
# How loud a vowel is sung, on the scale of `mouths`.
LOUD = -3.0
rng = np.random.default_rng(11)

# The voices the author chose (src/avatarStudio/castVoices.ts), said a little slower. `range`: where they speak, in hertz.
SINGERS = {
    "Awa": {"voice": "es_ES-sharvard-medium#F", "pitch": 1.05, "range": (130, 380)},
    "Tor": {"voice": "es_ES-davefx-medium", "pitch": 0.93, "range": (65, 230)},
}


def said(singer, text):
    python = PIPER / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    who = SINGERS[singer]
    request = {"text": text, "voice": who["voice"], "pitch": who["pitch"], "speed": 0.7, "dry": 1}
    call = [str(python), str(Path(__file__).with_name("speak.py")), str(PIPER / "voices")]
    done = subprocess.run(call, input=json.dumps(request).encode(), capture_output=True, env={**os.environ, "PYTHONUTF8": "1"})
    if done.returncode:
        raise RuntimeError(done.stderr.decode("utf8", "replace").strip().split("\n")[-1])
    answer = json.loads(done.stdout)
    rate, sound = wavfile.read(io.BytesIO(base64.b64decode(answer["wav"])))
    return rate, sound / 32768, answer["letters"]


def spoken_pitch(sound, rate, low, high):
    """The pitch of the speaking voice at each frame, filled in where there is none."""
    size = int(0.04 * rate)
    padded = np.pad(sound, size)
    found = []
    for at in range(int(len(sound) / rate / FRAME)):
        centre = size + int(at * FRAME * rate)
        piece = padded[centre - size // 2 : centre + size // 2] * np.hanning(size // 2 * 2)
        like = np.fft.irfft(abs(np.fft.rfft(piece, 4 * size)) ** 2)
        first, last = int(rate / high), int(rate / low)
        best = first + int(like[first:last].argmax())
        found.append(rate / best if like[best] > 0.45 * like[0] > 1e-7 else 0)
    found = np.array(found)
    heard = np.flatnonzero(found)
    return ndimage.median_filter(np.interp(np.arange(len(found)), heard, found[heard]), 9)


def mouths(sound, rate, pitch):
    """What the mouth does at each frame: its power at each tone, with the note taken out (after WORLD's CheapTrick)."""
    tones = np.fft.rfftfreq(SIZE, 1 / rate)
    wanted = np.fft.rfftfreq(SIZE, 1 / RATE)
    quefrency = np.minimum(np.arange(SIZE), SIZE - np.arange(SIZE)) / rate
    padded = np.pad(sound, SIZE)
    out = []
    for at, f0 in enumerate(pitch):
        half = int(1.5 * rate / f0)
        centre = SIZE + int(at * FRAME * rate)
        window = np.hanning(2 * half + 1)
        power = abs(np.fft.rfft(padded[centre - half : centre + half + 1] * window, SIZE)) ** 2 / (window**2).sum() / rate
        power += np.where(tones < f0, np.interp(f0 - tones, tones, power), 0) + 1e-13
        total = np.concatenate([[0], np.cumsum(power)])
        wide = f0 / 3 / tones[1]
        places = np.arange(len(power))
        edges = np.arange(len(total))
        power = (np.interp(places + 0.5 + wide, edges, total) - np.interp(places + 0.5 - wide, edges, total)) / (2 * wide)
        cepstrum = np.fft.irfft(np.log(np.maximum(power, 1e-14)))
        cepstrum *= np.sinc(f0 * quefrency) * (1.18 - 0.18 * np.cos(2 * np.pi * quefrency * f0))
        out.append(np.interp(wanted, tones, np.fft.rfft(cepstrum).real, right=np.log(1e-14)))
    return np.array(out)


@lru_cache(maxsize=None)
def learnt(singer, text):
    rate, sound, letters = said(singer, text)
    return mouths(sound, rate, spoken_pitch(sound, rate, *SINGERS[singer]["range"])), letters


def smooth_noise(count, hertz):
    """A slow wander around zero, of about one in size."""
    raw = ndimage.gaussian_filter1d(rng.standard_normal(count + 2000), 1 / FRAME / (2 * np.pi * hertz))[1000 : 1000 + count]
    return raw / max(raw.std(), 1e-9)


def sing(singer, text, syllables, softness=0.0):
    """`syllables`: for each one (its letters, [(start, end, MIDI pitch), ...]), in seconds. Gives the sound from 0 on.

    The vowel falls on the beat: the consonant comes before it, as singers do.
    """
    mouth, letters = learnt(singer, text)
    sung = "".join(part for part, _ in syllables)
    if "".join(letter for letter, *_ in letters) != sung:
        raise ValueError(f"{text}: said {letters}, sung {sung}")
    seconds = syllables[-1][1][-1][1] + 0.3
    count = int(seconds / FRAME)
    clock = np.arange(count) * FRAME
    place, loud, voiced = np.zeros(count), np.zeros(count), np.ones(count)
    pitch = np.full(count, np.nan)
    power = np.log(np.exp(mouth[:, 3:400]).sum(1) + 1e-12) / 2

    parts, at = [], 0
    for part, notes in syllables:
        vowel = next(index for index, letter in enumerate(part) if letter in "aeiou")
        sounds = letters[at : at + len(part)]
        at += len(part)
        parts.append((sounds[:vowel], sounds[vowel], sounds[vowel + 1 :], notes))

    def lay(start, end, first, last):
        here = (clock >= start) & (clock < end)
        place[here] = (first + (clock[here] - start) / max(end - start, 1e-6) * (last - first)) / FRAME
        return here

    for index, (onset, (_, first, last), coda, notes) in enumerate(parts):
        beat, end = notes[0][0], notes[-1][1]
        following = parts[index + 1] if index + 1 < len(parts) else None
        if following and following[3][0][0] - end < 0.06:
            end = following[3][0][0] - sum(min(0.13, b - a) for _, a, b in following[0])
        # The last vowel of a sentence dies away, and some silence is counted with it: stop where it is still heard.
        heard = power[int(first / FRAME) : max(int(last / FRAME), int(first / FRAME) + 1)]
        last = min(last, first + FRAME * (np.flatnonzero(heard > heard.max() - 1.2)[-1] + 1))
        gain = np.exp(LOUD - np.percentile(heard, 80))
        now = beat - sum(min(0.13, b - a) for _, a, b in onset)
        for letter, a, b in onset:
            here = lay(now, now + min(0.13, b - a), a, b)
            voiced[here], loud[here] = letter not in BREATHY, gain
            now += min(0.13, b - a)
        closing = sum(min(0.14, max(0.06, b - a)) for _, a, b in coda)
        # The start and the end of the vowel keep their speed. Its steady part is held: later on, the mouth already closes.
        length, hold = last - first, end - closing - beat
        lead, tail = min(0.3 * length, 0.3 * hold), min(0.4 * length, 0.3 * hold)
        steady = first + 0.3 * length, first + 0.6 * length
        for start, stop, a, b in ((beat, beat + lead, first, steady[0]), (beat + lead, beat + hold - tail, *steady), (beat + hold - tail, beat + hold, steady[1], last)):
            here = lay(start, stop, a, b)
            voiced[here] = 1
            loud[here] = gain
        within = (clock >= beat) & (clock < beat + hold)
        loud[within] *= 1 + 0.16 * np.sin(np.pi * (clock[within] - beat) / max(hold, 0.01))
        now = beat + hold
        for letter, a, b in coda:
            lasts = min(0.14, max(0.06, b - a))
            here = lay(now, now + lasts, a, b)
            voiced[here], loud[here] = 1, gain
            now += lasts
        for start, stop, note in notes:
            pitch[(clock >= start - 0.05) & (clock < stop)] = note
        if not following or following[3][0][0] - notes[-1][1] >= 0.06:
            gone = clock >= now
            loud[gone] = 0
            loud *= np.where((clock > now - 0.09) & (clock < now), np.clip((now - clock) / 0.09, 0, 1) ** 0.7, 1)

    known = np.flatnonzero(~np.isnan(pitch))
    pitch = pitch[known[np.searchsorted(known, np.arange(count)).clip(0, len(known) - 1)]]
    glide = ndimage.gaussian_filter1d(pitch, 0.022 / FRAME, mode="nearest")
    for _, _, _, notes in parts:
        start, stop, _ = notes[-1]
        held = clock - start
        here = (held > 0.35) & (clock < stop)
        if stop - start > 0.6:
            glide[here] += 0.28 * np.clip((held[here] - 0.35) / 0.5, 0, 1) * np.sin(2 * np.pi * 5.2 * held[here])
    begins = parts[0][3][0][0]
    glide -= 0.9 * np.exp(-np.clip(clock - begins + 0.06, 0, None) / 0.06)
    glide += 0.05 * smooth_noise(count, 2.5) + 0.02 * smooth_noise(count, 14)
    f0 = 440 * 2 ** ((glide - 69) / 12)
    loud = ndimage.gaussian_filter1d(loud, 0.006 / FRAME) * (1 + 0.04 * smooth_noise(count, 6))
    voiced = ndimage.gaussian_filter1d(voiced.astype(float), 0.005 / FRAME)

    below = np.clip(place.astype(int), 0, len(mouth) - 2)
    share = np.clip(place - below, 0, 1)[:, None]
    shape = (1 - share) * mouth[below] + share * mouth[below + 1]
    # No sound jumps out of the line, least of all the small bang of a p or a k.
    reached = (1 - share[:, 0]) * power[below] + share[:, 0] * power[below + 1] + np.log(np.maximum(loud, 1e-9))
    loud = loud * np.exp(np.minimum(0, LOUD - 0.5 + 0.7 * voiced - reached))
    tones = np.fft.rfftfreq(SIZE, 1 / RATE)
    # A voice that sings rings near 3 kHz; a soft one loses its edge.
    shape = shape + (0.9 - 1.2 * softness) * np.exp(-(((tones - 2900) / 700) ** 2)) - softness * 0.25 * np.log2(np.maximum(tones, 500) / 500)
    return harmonics(shape, f0, loud * np.sqrt(voiced)) + whisper(shape, f0, loud, voiced, softness)


def harmonics(shape, f0, loud):
    """One sine for each multiple of the note, as strong as the mouth lets it through."""
    cepstrum = np.fft.irfft(shape / 2, axis=1)
    cepstrum[:, 1 : SIZE // 2] *= 2
    cepstrum[:, SIZE // 2 + 1 :] = 0
    lag = np.fft.rfft(cepstrum, axis=1).imag
    count = len(f0) * HOP
    frames = np.arange(len(f0)) * HOP
    samples = np.arange(count)
    turn = np.cumsum(np.interp(samples, frames, f0)) / RATE
    out = np.zeros(count)
    step = RATE / SIZE
    rows = np.arange(len(f0))
    for harmonic in range(1, int(TOP / f0.min()) + 1):
        tone = harmonic * f0
        if (tone > TOP).all():
            break
        at = np.clip(tone / step, 0, SIZE // 2 - 1.001)
        low = at.astype(int)
        part = at - low
        level = np.exp(((1 - part) * shape[rows, low] + part * shape[rows, low + 1]) / 2) * np.sqrt(f0) * loud * np.clip((TOP - tone) / 1500, 0, 1)
        phase = (1 - part) * lag[rows, low] + part * lag[rows, low + 1]
        out += np.interp(samples, frames, level) * np.cos(2 * np.pi * harmonic * turn + np.interp(samples, frames, phase))
    return out


def whisper(shape, f0, loud, voiced, softness):
    """The breath: all of the sound for p, t, k and s, and a little of the top of every vowel."""
    tones = np.fft.rfftfreq(SIZE, 1 / RATE)
    air = (0.03 + 0.05 * softness) + 0.4 * np.clip((tones - 3000) / 6000, 0, 1)
    size = 4 * HOP
    window = np.sqrt(np.hanning(size + 1)[:-1])
    noise = rng.standard_normal(len(f0) * HOP + 2 * size)
    out = np.zeros(len(noise) + SIZE)
    for at in range(len(f0)):
        share = np.sqrt(1 - voiced[at] + voiced[at] * air**2)
        spectrum = np.fft.rfft(noise[at * HOP : at * HOP + size] * window, SIZE) * np.exp(shape[at] / 2) * share
        out[at * HOP : at * HOP + size] += loud[at] * np.fft.irfft(spectrum, SIZE)[:size] * window
    return out[size // 2 : size // 2 + len(f0) * HOP] / 2 * np.sqrt(RATE) / 2


if __name__ == "__main__":
    # Hear one line alone: python scripts/sing.py Awa out.wav
    who, out = sys.argv[1:3]
    low = 57 if who == "Awa" else 45
    line = [("mi", [(0.3, 1.63, low)]), ("ta", [(1.63, 2.3, low + 7)]), ("tu", [(2.3, 3.63, low + 7)]), ("pa", [(3.63, 4.3, low + 5)]), ("tu", [(4.3, 4.97, low + 3)]), ("ka", [(4.97, 5.63, low)]), ("li", [(5.63, 6.3, low - 2)]), ("min", [(6.3, 8.1, low)])]
    made = sing(who, "Mi ta tupa tukali min.", line)
    wavfile.write(out, RATE, (0.8 * made / abs(made).max() * 32767).astype(np.int16))
