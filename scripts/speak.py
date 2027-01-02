"""Say a sentence of the language with a Piper voice, on this machine, and tell when each letter is heard.

Reads one JSON object: {"text", "voice", "pitch", "speed", "dry"}. Writes another: {"wav" (base64), "duration", "letters": [[letter, start, end], ...]}.
The voices are Spanish ones: the letters of the language are almost those of Spanish.
A file may hold several speakers: "file#F" is the one it calls F. See documentation/voix.md.

Usage: <piper>/Scripts/python scripts/speak.py <folder of the voices> [out.wav] < request.json
"""
import base64
import io
import json
import re
import sys
import wave

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

SYLLABLE = re.compile(r"([ptkmnlrsw]?)([aeiou])([nlr](?![aeiou]))?")
SILENCE = 0.45
# Some voices were recorded in a small bare room, and learnt its echo with the words. It fades by 60 dB in this time.
ECHO = 0.3
SIZE, HOP = 512, 128


def dried(sound, rate, dry):
    """Take off, at each moment, what is left of the echo of the moments before. `dry`: 0 keeps it, 1 takes the most."""
    if dry <= 0:
        return sound
    window = np.sqrt(np.hanning(SIZE + 1)[:-1])
    padded = np.pad(np.asarray(sound, float), (SIZE, SIZE + HOP))
    frames = np.fft.rfft(np.lib.stride_tricks.sliding_window_view(padded, SIZE)[::HOP] * window, axis=1)
    power = np.abs(frames) ** 2
    smooth = power.copy()
    for at in range(1, len(smooth)):
        smooth[at] = 0.6 * smooth[at - 1] + 0.4 * power[at]
    late = round(0.035 * rate / HOP)
    echo = np.pad(smooth, ((late, 0), (0, 0)))[: len(smooth)] * 10 ** (-6 * late * HOP / rate / ECHO)
    gain = np.sqrt(np.maximum(1 - 2.6 * dry * echo / np.maximum(power, 1e-12), 0.06**2))
    # Neighbouring notes move together, and none stops short, or the voice would sound like water.
    wide = np.pad(gain, ((0, 0), (2, 2)), "edge")
    gain = sum(share * wide[:, i : i + gain.shape[1]] for i, share in enumerate((1, 2, 3, 2, 1))) / 9
    for at in range(1, len(gain)):
        gain[at] = np.maximum(gain[at], 0.45 * gain[at - 1])
    out = np.zeros(len(frames) * HOP + SIZE)
    for at, frame in enumerate(np.fft.irfft(frames * gain, SIZE, axis=1) * window):
        out[at * HOP : at * HOP + SIZE] += frame
    # The windows lie four deep: they add up to 2.
    return out[SIZE : SIZE + len(sound)] / 2


def phonemes_of(sentence):
    """Each phoneme with its letter, or None for what is not one. The voice leans on the first syllable of long words."""
    found = []
    for piece in re.findall(r"[a-z]+|[,;:.!?…]", sentence.lower()):
        if not piece.isalpha():
            found.append(("." if piece == "…" else piece, None))
            continue
        if found:
            found.append((" ", None))
        syllables = SYLLABLE.findall(piece)
        for place, (onset, vowel, coda) in enumerate(syllables):
            if onset:
                # Rolled at the start of a word, a single tap elsewhere.
                found.append(("ɾ" if onset == "r" and place else onset, onset))
            if place == 0 and len(syllables) > 1:
                found.append(("ˈ", vowel))
            found.append((vowel, vowel))
            if coda:
                found.append(("ɾ" if coda == "r" else coda, coda))
    return found


def said(voice, sentence, config):
    """The sound of a sentence, and the first and last sample of each letter."""
    ids, owner = list(voice.config.phoneme_id_map["^"]) + voice.config.phoneme_id_map["_"], []
    owner += [None] * len(ids)
    for at, (phoneme, letter) in enumerate(phonemes_of(sentence)):
        new = voice.config.phoneme_id_map[phoneme] + voice.config.phoneme_id_map["_"]
        ids += new
        owner += [at if letter else None] * len(new)
    ids += voice.config.phoneme_id_map["$"]
    owner += [None] * (len(ids) - len(owner))
    audio, samples = voice.phoneme_ids_to_audio(ids, config, include_alignments=True)
    ends = np.cumsum(samples)
    letters, phonemes, stressed = [], phonemes_of(sentence), None
    for at, (phoneme, letter) in enumerate(phonemes):
        if not letter:
            continue
        mine = [i for i, held in enumerate(owner) if held == at]
        start, end = int(ends[mine[0]] - samples[mine[0]]), int(ends[mine[-1]])
        if phoneme == "ˈ":
            # The mark of the stress belongs to the vowel that follows.
            stressed = start
            continue
        letters.append((letter, start if stressed is None else stressed, end))
        stressed = None
    return audio, letters


def main(folder, out=None):
    request = json.loads(sys.stdin.buffer.read().decode("utf8"))
    pitch, speed = float(request.get("pitch", 1)), float(request.get("speed", 1))
    file_name, _, speaker = request["voice"].partition("#")
    voice = PiperVoice.load(f"{folder}/{file_name}.onnx", include_alignments=True)
    # A lower voice is the same sound played slower: it is said faster first, so that it lasts as long.
    config = SynthesisConfig(length_scale=pitch / speed, speaker_id=voice.config.speaker_id_map[speaker] if speaker else None)
    rate = round(voice.config.sample_rate * pitch)
    parts, letters, now = [], [], 0
    for sentence in re.findall(r"[^.!?…]*[A-Za-z][^.!?…]*[.!?…]?", request["text"]):
        if parts:
            parts.append(np.zeros(int(SILENCE / speed * rate)))
            now += len(parts[-1])
        audio, held = said(voice, sentence, config)
        audio = dried(audio, voice.config.sample_rate, float(request.get("dry", 0)))
        parts.append(audio / max(np.abs(audio).max(), 1e-6) * 0.9)
        letters += [[letter, (now + start) / rate, (now + end) / rate] for letter, start, end in held]
        now += len(audio)
    sound = np.concatenate(parts) if parts else np.zeros(1)
    file = io.BytesIO()
    with wave.open(file, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(rate)
        wav.writeframes((sound * 32767).astype("<i2").tobytes())
    if out:
        open(out, "wb").write(file.getvalue())
    print(json.dumps({"wav": base64.b64encode(file.getvalue()).decode(), "duration": len(sound) / rate, "letters": letters}))


if __name__ == "__main__":
    main(*sys.argv[1:])
