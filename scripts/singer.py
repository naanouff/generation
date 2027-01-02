"""Sing with CHiAKi, a free singing voice made for OpenUtau, whose models run here on their own.

The voice decides how long each consonant lasts, how the pitch bends and how much breath there is. Songs made with her
may be sold, games included, as long as she is named: "Vocal: CHiAKi (DiffSinger)". See documentation/gdd/chanson.md.
https://huggingface.co/chiakic/chiaki-diffsinger
"""

import json
import os
from functools import lru_cache
from pathlib import Path

import numpy as np
import onnxruntime
from scipy import ndimage, signal

RATE, HOP = 44100, 512
FRAME = HOP / RATE
VOICE = Path(os.environ.get("TISON_SOUNDS", "J:/_assetsLibrary")) / "Music" / "Voix libres" / "CHiAKi" / "Chiaki"
SPANISH = 4
DEPTH = 0.3
# The notes of the last line, as written and as sung.
HEARD = []
# Its whole pitch, one value per FRAME of the sound.
CURVE = []

# `gender`: above 0, a boy's voice, up to 1. `mouth`: semitones between the note that is sung and the one the mouth is
# shaped for, never beyond 7. `tape`: semitones lost by playing the sound slower, which makes the whole body bigger.
SINGERS = {
    "Awa": {"gender": 0.0, "mouth": 0, "tape": 0},
    "Tor": {"gender": 1.0, "mouth": 6, "tape": 4},
    # What Tor is made from: a guide at the ease of this voice. See lender.py.
    "guide": {"gender": 0.0, "mouth": 0, "tape": 0},
}


@lru_cache(maxsize=None)
def model(name):
    return onnxruntime.InferenceSession(str(VOICE / f"{name}.onnx"), providers=["CPUExecutionProvider"])


@lru_cache(maxsize=None)
def sounds():
    return json.loads((VOICE / "files/phonemes.json").read_text(encoding="utf8"))


def who(count):
    return np.broadcast_to(np.fromfile(VOICE / "embeds/chiaki.emb", "<f4"), (1, count, 384)).astype(np.float32)


def whole(values):
    return np.array([values], np.int64)


def level(value, count):
    return np.full((1, count), value, np.float32)


def centred(pitch, notes, up):
    """Keep the bends and the vibrato, but bring each note back where it is written: the voice cuts corners in the short ones."""
    off, at = np.zeros(len(pitch)), 0
    for note, count in notes:
        middle = pitch[at + count // 3 : max(at + count - count // 6, at + count // 3 + 1)]
        off[at : at + count] = np.median(middle) - note - up
        at += count
    return pitch - ndimage.gaussian_filter1d(off, 0.03 / FRAME, mode="nearest")


def sing(name, text, syllables, softness=0.0, breath=True):
    """`syllables`: for each one (its letters, [(start, end, MIDI pitch), ...]), in seconds. Gives the sound from 0 on."""
    singer = SINGERS[name]
    slower = 2 ** (singer["tape"] / 12)
    up = singer["tape"]
    syllables = [(part, [(a / slower, b / slower, pitch + up) for a, b, pitch in notes]) for part, notes in syllables]

    # A word of the model starts on a vowel: the consonants that open a syllable end the word before.
    words, pitches, starts = [["SP"]], [[syllables[0][1][0][2]]], [0.0]
    if breath:
        words[0].append("AP")
        pitches[0].append(syllables[0][1][0][2])
    first = True
    end = 0.0
    for part, notes in syllables:
        vowel = next(index for index, letter in enumerate(part) if letter in "aeiou")
        if end and notes[0][0] - end > 0.05:
            words.append(["SP"])
            pitches.append([notes[0][2]])
            starts.append(end)
        for letter in part[:vowel]:
            # Rolled at the start, a single tap elsewhere.
            words[-1].append("es/rr" if letter == "r" and first else f"es/{letter}")
            pitches[-1].append(notes[0][2])
        words.append([f"es/{letter}" for letter in part[vowel:]])
        pitches.append([notes[0][2]] * len(part[vowel:]))
        starts.append(notes[0][0])
        first, end = False, notes[-1][1]
    words.append(["SP"])
    pitches.append([syllables[-1][1][-1][2]])
    starts += [end, end + 0.35]

    borders = np.round(np.array(starts) / FRAME).astype(int)
    lasts = np.diff(borders)
    phonemes = [phoneme for word in words for phoneme in word]
    tokens = whole([sounds()[phoneme] for phoneme in phonemes])
    languages = whole([SPANISH if phoneme.startswith("es/") else 0 for phoneme in phonemes])
    encoded, masks = model("files/linguistic-dur").run(None, {"tokens": tokens, "languages": languages, "word_div": whole([len(word) for word in words]), "word_dur": whole(lasts)})
    guessed = model("files/dur").run(None, {"encoder_out": encoded, "x_masks": masks, "ph_midi": whole([round(pitch) for word in pitches for pitch in word]), "spk_embed": who(len(phonemes))})[0][0]
    durations, at = [], 0
    for word, room in zip(words, lasts):
        mine = np.maximum(guessed[at : at + len(word)], 1)
        at += len(word)
        # The vowel, or the silence, takes what the consonants leave. In a short note they give some back.
        small = np.minimum(mine[1:], [(0.32 if phoneme == "AP" else 0.15) / FRAME / slower for phoneme in word[1:]])
        if small.sum() > 0.55 * room:
            small *= 0.55 * room / small.sum()
        small = np.maximum(np.round(small), 1).astype(int)
        durations += [int(room - small.sum()), *map(int, small)]
    frames = sum(durations)
    assert min(durations) > 0 and frames == borders[-1], (text, durations)

    # Silences hold the note beside them.
    notes, before = [], 0
    for _, held in syllables:
        for start, stop, pitch in held:
            a, b = round(start / FRAME), round(stop / FRAME)
            if a > before:
                notes.append((pitch, a - before))
            notes.append((pitch, b - a))
            before = b
    notes.append((notes[-1][0], frames - before))
    shaped = singer["mouth"]
    speak, every = who(frames), np.ones((1, frames), bool)
    told = {"tokens": tokens, "languages": languages, "ph_dur": whole(durations)}
    encoded = model("files/linguistic-pitch").run(None, told)[0]
    pitch = model("files/pitch").run(None, {
        "encoder_out": encoded, "ph_dur": whole(durations), "note_midi": np.array([[note + shaped for note, _ in notes]], np.float32), "note_dur": whole([count for _, count in notes]),
        "pitch": level(60, frames), "expr": level(1, frames), "retake": every, "spk_embed": speak, "steps": np.array(20, np.int64)})[0]
    pitch[0] = centred(pitch[0], notes, shaped)
    encoded = model("files/linguistic-variance").run(None, told)[0]
    breathiness, tension = model("files/variance").run(None, {
        "encoder_out": encoded, "ph_dur": whole(durations), "pitch": pitch, "breathiness": level(0, frames), "tension": level(0, frames),
        "retake": np.ones((1, frames, 2), bool), "spk_embed": speak, "steps": np.array(40, np.int64)})
    CURVE[:] = pitch[0] - shaped - up
    HEARD[:] = [(note, float(np.median(pitch[0][a + (b - a) // 3 : b - (b - a) // 6]) - shaped)) for (note, _), a, b in zip(notes, np.cumsum([0] + [n for _, n in notes]), np.cumsum([n for _, n in notes]))]
    hertz = (440 * 2 ** ((pitch - 69) / 12)).astype(np.float32)
    mel = model("files/acoustic").run(None, {
        "tokens": tokens, "languages": languages, "durations": whole(durations), "f0": hertz, "tension": tension - 1.5 * softness, "breathiness": breathiness + 5 * softness,
        "gender": level(singer["gender"], frames), "velocity": level(1, frames), "spk_embed": speak, "depth": np.array(DEPTH, np.float32), "steps": np.array(30, np.int64)})[0]
    sound = model("dsvocoder/chiaki_vocoder_2026.12.2").run(None, {"mel": mel, "f0": (hertz * 2 ** (-shaped / 12)).astype(np.float32)})[0].ravel()
    if singer["tape"]:
        sound = signal.resample(sound, round(len(sound) * slower))
    return sound.astype(float)
