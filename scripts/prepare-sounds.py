"""Prepare the noises and the lines of the cut scenes, in public/sounds/.

- From the sound bank of the author: `banque-*.opus`, ignored by Git. The repository is public, the bank is not ours to hand out.
- Computed here: the breaths and the cicadas. They stand in until the real ones are recorded.
- Said by Piper (see documentation/voix.md), then given the voice Tor sings with (lender.py, documentation/gdd/chanson.md): the lines.
  Their text and the moment of each letter go to cinematics/lines.json.

Every file comes out at a known strength, so that the volumes of the studio compare. Needs numpy, scipy, imageio-ffmpeg.
Usage: python scripts/prepare-sounds.py [names...]   (no name: all of them)
"""
import base64
import io
import json
import os
import subprocess
import sys
import wave
from math import gcd
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "sounds"
LINES = ROOT / "cinematics" / "lines.json"
BANK = Path(os.environ.get("SOUND_BANK", "J:/_assetsLibrary/SFX/Universal Sound FX"))
PIPER = Path(os.environ.get("PIPER", Path.home() / "piper"))
RATE = 48000
# Strengths, in dB: the mean of what lasts, the peak of what strikes.
LASTING, STRIKING = -24, -6

# One file of the bank that lasts, and loops. A number: nothing above this many hertz, for what is heard through a wall or from afar.
LOOPS = {
    "tempete": ("WIND/WIND_Storm_Blowing_01_loop_stereo.wav", None),
    "tempete-hurle": ("WIND/WIND_Storm_Blowing_Howling_01_loop_mono.wav", None),
    "tempete-etouffee": ("WIND/WIND_Storm_Blowing_Deep_01_loop_mono.wav", 380),
    "vent-lointain": ("WIND/WIND_Storm_Blowing_Howling_05_loop_mono.wav", 1800),
    "foyer": ("ELEMENTS/Fire/FIRE_Campfire_Calm_Smooth_01_loop_mono.wav", None),
    "braise": ("ELEMENTS/Fire/FIRE_Campfire_Calm_02_loop_mono.wav", None),
    "torrent": ("ELEMENTS/Water/Waterfalls/WATERFALL_Distant_Huge_loop_mono.wav", None),
    "pluie": ("ELEMENTS/Water/Rain/RAIN_Summer_Heavy_loop_stereo.wav", None),
    "vent-doux": ("AMBIENCES/Nature/AMBIENCE_Forest_Wind_17sec_loop_stereo.wav", None),
    "riviere": ("AMBIENCES/Nature/AMBIENCE_Forest_Wind_Stream_10sec_loop_stereo.wav", None),
}
STEP = "HUMAN/Footsteps/_{0}_Footsteps/FOOTSTEP_{0}_Walk_0{1}_RR0{2}_mono.wav"
# Struck once. Each starts on its attack: its place on the timeline is the moment one sees.
STRIKES = {
    **{f"pas-{name}-{take}": STEP.format(ground, kind, take) for name, ground, kind in
       [("neige", "Snow", 1), ("roche", "Rock", 1), ("terre", "Dirt", 1), ("galets", "Gravel", 1), ("herbe", "Grass", 1)] for take in range(1, 7)},
    "pierres-roulent": "ELEMENTS/Earth/EARTH_Rocks_Pebbles_Fall_01_mono.wav",
    "pierres-bougent": "ELEMENTS/Earth/EARTH_Rocks_Pebbles_Move_01_mono.wav",
    "eau-glissade": "ELEMENTS/Water/Splashes/SPLASH_Small_04_mono.wav",
    "truite-sort": "ELEMENTS/Water/Splashes/SPLASH_Small_06_mono.wav",
    "truite-retombe": "ELEMENTS/Water/Splashes/SPLASH_Small_07_mono.wav",
    "baton": "IMPACTS/Wood/IMPACT_Wood_Plank_On_Wood_Pile_16_Stick_mono.wav",
    "brindille": "IMPACTS/Wood/IMPACT_Wood_Stick_On_Wood_Post_01_mono.wav",
    "fagot": "IMPACTS/Wood/IMPACT_Wood_Plank_On_Wood_Pile_15_Multiple_mono.wav",
    "semelle": "FABRIC_CLOTHING/FABRIC_Flap_08_mono.wav",
    "etoffe-1": "FABRIC_CLOTHING/FABRIC_Movement_Short_RR1_mono.wav",
    "etoffe-2": "FABRIC_CLOTHING/FABRIC_Movement_Short_RR2_mono.wav",
    "etoffe-longue": "FABRIC_CLOTHING/FABRIC_Movement_Long_mono.wav",
    "canard": "ANIMALS/ANIMAL_Duck_07_mono.wav",
}
# Two pebbles in two hands: the crack alone is too short to be heard, so a fuller knock lies under it. The last number turns each down.
KNOCKS = {
    "galet-1": [("IMPACTS/Stone/IMPACT_Stone_On_Stone_05_mono.wav", 1), ("IMPACTS/Stone/IMPACT_Stone_On_Stone_08_mono.wav", 0.9), ("IMPACTS/Stone/IMPACT_Stone_Deep_mono.wav", 0.35)],
    "galet-2": [("IMPACTS/Stone/IMPACT_Stone_On_Stone_06_mono.wav", 1), ("IMPACTS/Stone/IMPACT_Stone_On_Stone_08_mono.wav", 0.9), ("IMPACTS/Stone/IMPACT_Stone_Deep_mono.wav", 0.25)],
}
CRICKETS = [f"ANIMALS/INSECT_Crickets_Segment_0{take}_mono.wav" for take in range(1, 5)]

# The voices the author chose: src/avatarStudio/castVoices.ts.
TOR = {"voice": "es_ES-davefx-medium", "pitch": 0.93, "speed": 0.8, "dry": 1}
# How many semitones the line goes down once it has the voice of the song.
LOWER = 4
# `pause`: the silence between two sentences, in seconds.
SAID = {
    "tor-un-autre-hiver": {"actor": "tor", "text": "Surko olta ino, e min muna uli.", "french": "Un autre hiver ici, et on meurt aussi.", "pause": 0.5},
    "tor-on-s-arrete-ici": {"actor": "tor", "text": "Eku nalu, karu e kora. Min tolma ino.", "french": "Il y a de l’eau, du bois et de la pierre. On s’arrête ici.", "pause": 0.6},
}


def read(path):
    """A file of the bank: one row per moment, one column per channel."""
    with wave.open(str(BANK / path)) as file:
        width, channels, rate = file.getsampwidth(), file.getnchannels(), file.getframerate()
        raw = np.frombuffer(file.readframes(file.getnframes()), np.uint8).reshape(-1, width)
    # Whatever the width, the samples end on the high bytes of a 32-bit number.
    wide = np.zeros((len(raw), 4), np.uint8)
    wide[:, 4 - width:] = raw
    sound = wide.reshape(-1).view("<i4").reshape(-1, channels) / 2**31
    shared = gcd(rate, RATE)
    return sound if rate == RATE else resample_poly(sound, RATE // shared, rate // shared, axis=0)


def decibels(value):
    return 10 ** (value / 20)


def lasting(sound):
    """At the mean strength of what lasts, without ever reaching the ceiling."""
    gain = decibels(LASTING) / np.sqrt((sound**2).mean())
    return sound * min(gain, decibels(-1) / np.abs(sound).max())


def striking(sound):
    return sound * decibels(STRIKING) / np.abs(sound).max()


def from_attack(sound):
    """Cut what comes before the attack, and close the end softly."""
    level = np.abs(sound).max(axis=1)
    start = max(0, int(np.argmax(level > 0.25 * level.max())) - int(0.006 * RATE))
    held = np.nonzero(level > 0.004 * level.max())[0][-1] + 1
    cut = sound[start:held].copy()
    rise, fall = int(0.003 * RATE), min(len(cut) // 3, int(0.06 * RATE))
    cut[:rise] *= np.linspace(0, 1, rise)[:, None]
    cut[-fall:] *= np.linspace(1, 0, fall)[:, None]
    return cut


def under(sound, hertz):
    """Three turns, and only the middle one is kept: the loop stays without a seam."""
    low = sosfiltfilt(butter(2, hertz, fs=RATE, output="sos"), np.concatenate([sound] * 3), axis=0)
    return low[len(sound):2 * len(sound)]


def knock(layers):
    parts = [striking(from_attack(read(path))) * share for path, share in layers]
    sound = np.zeros((max(map(len, parts)), 1))
    for part in parts:
        sound[:len(part)] += part
    # The very top of the crack is rounded off: the body of the knock comes up.
    return np.tanh(3 * sound / np.abs(sound).max())


def band(low, high, seconds, seed, order=2):
    noise = np.random.default_rng(seed).standard_normal(int(seconds * RATE))
    return sosfilt(butter(order, [low, high], "bandpass", fs=RATE, output="sos"), noise)


def curve(seconds, points):
    """A strength that passes through these points, without a corner."""
    times, values = zip(*points)
    at = np.arange(int(seconds * RATE)) / RATE
    edges = np.clip(np.searchsorted(times, at, "right") - 1, 0, len(times) - 2)
    times, values = np.array(times), np.array(values)
    share = np.clip((at - times[edges]) / (times[edges + 1] - times[edges]), 0, 1)
    return values[edges] + (values[edges + 1] - values[edges]) * share**2 * (3 - 2 * share)


def air(seconds, seed, tones, points):
    """Breath: noise through the shape of a mouth, never quite steady."""
    sound = sum(share * band(low, high, seconds, seed + at) for at, (low, high, share) in enumerate(tones))
    tremble = sosfilt(butter(1, 14, fs=RATE, output="sos"), np.random.default_rng(seed + 9).standard_normal(len(sound)))
    return sound * curve(seconds, points) * np.clip(1 + 0.18 * tremble / tremble.std(), 0.4, 1.7)


INHALE = [(900, 2600, 0.7), (2600, 6500, 0.5)]
EXHALE = [(350, 1300, 1), (1300, 3000, 0.4)]
# Lips nearly shut: the air hisses lower and fuller.
BLOW = [(250, 900, 1), (900, 2800, 0.7), (2800, 7000, 0.25)]


def blowing(seconds, seed):
    """She takes air for 0.7 s, then blows on the ember for `seconds`."""
    length = 0.7 + seconds + 0.35
    return air(length, seed, INHALE, [(0, 0), (0.45, 0.35), (0.62, 0.1), (0.7, 0), (length, 0)]) + air(
        length, seed + 20, BLOW, [(0, 0), (0.66, 0), (0.85, 1), (0.7 + 0.75 * seconds, 0.8), (length, 0)])


def calm():
    return air(3, 3, INHALE, [(0, 0), (0.55, 0.45), (1.05, 0), (3, 0)]) + air(3, 31, EXHALE, [(0, 0), (1.15, 0), (1.5, 0.8), (2.9, 0), (3, 0)])


def sigh():
    return air(2, 7, INHALE, [(0, 0), (0.35, 0.5), (0.6, 0), (2, 0)]) + air(2, 71, EXHALE, [(0, 0), (0.6, 0), (0.8, 1), (1.95, 0), (2, 0)])


def cicadas():
    """Three of them, each with its note, its pulse and its slow swell. Every pulse fits the loop a whole number of times."""
    seconds = 8
    at = np.arange(seconds * RATE) / RATE
    sides = np.zeros((len(at), 2))
    for index, (note, pulse, swell, phase, left) in enumerate([(4700, 118, 3, 0, 0.75), (5500, 142.5, 2, 2.1, 0.3), (6300, 97.25, 5, 4, 0.5)]):
        hiss = band(note - 260, note + 260, seconds * 3, 50 + index, 3)[seconds * RATE:]
        fade = np.linspace(0, 1, RATE)
        loop = hiss[:len(at)].copy()
        # Its start takes over from what would follow its end.
        loop[:RATE] = loop[:RATE] * np.sqrt(fade) + hiss[len(at):len(at) + RATE] * np.sqrt(1 - fade)
        pulses = np.clip(np.sin(2 * np.pi * pulse * at), 0, 1) ** 1.5
        slow = 0.6 + 0.4 * np.sin(2 * np.pi * swell * at / seconds + phase)
        voice = loop / loop.std() * pulses * slow
        sides += voice[:, None] * np.sqrt([left, 1 - left])
    return sides


def crickets():
    """Short chirps of the bank, laid over each other at uneven moments, near and far."""
    seconds, chance = 12, np.random.default_rng(5)
    bed = np.zeros((seconds * RATE, 2))
    for near, left, every in [(1, 0.35, 1.9), (0.4, 0.8, 2.3), (0.25, 0.15, 1.6)]:
        when = chance.uniform(0, 0.8)
        while when < seconds - 0.3:
            chirp = read(CRICKETS[chance.integers(len(CRICKETS))])[:, 0] * near
            places = (int(when * RATE) + np.arange(len(chirp))) % len(bed)
            bed[places] += chirp[:, None] * np.sqrt([left, 1 - left])
            when += every * chance.uniform(0.85, 1.25)
    return bed


COMPUTED = {
    "souffle-calme": calm,
    "souffle-braise-court": lambda: blowing(0.8, 100),
    "souffle-braise-faible": lambda: blowing(0.8, 200),
    "souffle-braise-long": lambda: blowing(1.3, 300),
    "souffle-soupir": sigh,
}


def write(name, sound):
    sound = np.asarray(sound, "<f4")
    channels = 1 if sound.ndim == 1 else sound.shape[1]
    subprocess.run(
        [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", str(channels), "-i", "-",
         "-map_metadata", "-1", "-fflags", "+bitexact", "-c:a", "libopus", "-b:a", "128k" if channels > 1 else "80k", str(OUT / f"{name}.opus")],
        input=sound.tobytes(), check=True)
    print(f"{name}.opus  {len(sound) / RATE:.2f} s")


def lent(sound):
    """The same words at the same moments, in the voice Tor sings with."""
    import lender
    import singer

    quiet = int(0.3 * singer.RATE)
    spoken = np.pad(resample_poly(sound, singer.RATE // 300, RATE // 300), quiet)
    sung = lender.speak(spoken, LOWER)[quiet:-quiet]
    edge = int(0.02 * singer.RATE)
    sung[:edge] *= np.linspace(0, 1, edge)
    sung[-edge:] *= np.linspace(1, 0, edge)
    return resample_poly(sung, RATE // 300, singer.RATE // 300)


def say(name, line):
    """The line, from its first letter to its last, and when each letter is heard."""
    request = json.dumps({"text": line["text"], **TOR})
    python = PIPER / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    answer = json.loads(subprocess.run([str(python), str(ROOT / "scripts" / "speak.py"), str(PIPER / "voices")], input=request.encode(), capture_output=True, check=True).stdout)
    with wave.open(io.BytesIO(base64.b64decode(answer["wav"]))) as file:
        rate, sound = file.getframerate(), np.frombuffer(file.readframes(file.getnframes()), "<i2") / 32768
    letters = [(start, end) for _, start, end in answer["letters"]]
    lead, tail = 0.05, 0.22
    parts, moments, now = [], [], 0.0
    first = 0
    for at in range(1, len(letters) + 1):
        if at < len(letters) and letters[at][0] - letters[at - 1][1] < line["pause"]:
            continue
        start, end = letters[first][0] - lead, letters[at - 1][1] + tail
        part = sound[int(start * rate):int(end * rate)].copy()
        edge = int(0.02 * rate)
        part[:edge] *= np.linspace(0, 1, edge)
        part[-3 * edge:] *= np.linspace(1, 0, 3 * edge)
        moments += [[round(now + moment - start, 3) for moment in letters[index]] for index in range(first, at)]
        parts.append(part)
        now += len(part) / rate
        if at < len(letters):
            silence = np.zeros(int((line["pause"] - lead - tail) * rate))
            parts.append(silence)
            now += len(silence) / rate
        first = at
    shared = gcd(rate, RATE)
    write(name, striking(lent(resample_poly(np.concatenate(parts), RATE // shared, rate // shared))))
    return {"actor": line["actor"], "text": line["text"], "french": line["french"], "duration": round(now, 3), "letters": moments}


def main(names):
    wanted = lambda name: not names or name in names
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (path, hertz) in LOOPS.items():
        if wanted(f"banque-{name}"):
            sound = read(path)
            write(f"banque-{name}", lasting(sound if hertz is None else under(sound, hertz)))
    for name, path in STRIKES.items():
        if wanted(f"banque-{name}"):
            write(f"banque-{name}", striking(from_attack(read(path))))
    for name, layers in KNOCKS.items():
        if wanted(f"banque-{name}"):
            write(f"banque-{name}", striking(knock(layers)))
    if wanted("banque-grillons"):
        write("banque-grillons", lasting(crickets()))
    if wanted("cigales"):
        write("cigales", lasting(cicadas()))
    for name, compute in COMPUTED.items():
        if wanted(name):
            write(name, striking(compute()))
    lines = json.loads(LINES.read_text("utf8")) if LINES.exists() else {}
    for name, line in SAID.items():
        if wanted(name):
            lines[f"{name}.opus"] = say(name, line)
    rows = ",\n".join(f"  {json.dumps(file)}: {json.dumps(line, ensure_ascii=False)}" for file, line in lines.items())
    LINES.write_text(f"{{\n{rows}\n}}\n", "utf8", newline="\n")


if __name__ == "__main__":
    main(sys.argv[1:])
