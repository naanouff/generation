"""Download the real instruments that play the title screen: 838 WAV files, 1.3 GB, outside the repository.

    python scripts/fetch-instruments.py [folder]

Both libraries are by Versilian Studios, under CC0. A file already there, at its full size, is not fetched again.
"""

import json
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else "J:/_assetsLibrary/Music/Instruments CC0")
WANTED = {
    "VCSL": (
        "Ocarina, Typical", "Baroque Tenor Recorder", "Frame Drum", "Darbuka", "Shaker, Small", "Shaker, Large", "Slit Drum", "Folk Harp",
        "Psaltery, Bowed and Plucked", "Hand Bells, Nepalese", "Anvil", "Renaissance Organ", "Harpsichord, Italian", "Snare Drum, Rope Tension", "Wine Glasses",
    ),
    "VSCO-2-CE": (
        "Brass/OldTrombone/Buzz", "Brass/Tenor Trombone/sus", "Brass/F Horn/sus", "Brass/Trumpet/sus", "Brass/Tuba/sus", "Woodwinds/Oboe/Sus",
        "Strings/Solo Violin/Arco Vib", "Strings/Violin Section/susVib", "Strings/Viola Section/susvib", "Strings/Cello Section/susvib",
        "Strings/Solo Contrabass/SusNV", "Percussion/Timpani", "Keys/Upright Nr1",
    ),
}


def files(repo, folders):
    with urllib.request.urlopen(f"https://api.github.com/repos/sgossner/{repo}/git/trees/master?recursive=1") as reply:
        tree = json.load(reply)["tree"]
    for entry in tree:
        path = entry["path"]
        if path == "LICENSE" or (path.lower().endswith(".wav") and any(f"/{folder}/" in f"/{path}" for folder in folders)):
            yield repo, path, entry["size"]


def fetch(job):
    repo, path, size = job
    if ".." in path.split("/") or ":" in path or path.startswith("/"):
        raise ValueError(path)
    target = ROOT / repo / path
    if target.exists() and target.stat().st_size == size:
        return 0
    target.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(4):
        try:
            with urllib.request.urlopen(f"https://raw.githubusercontent.com/sgossner/{repo}/master/{urllib.parse.quote(path)}", timeout=60) as reply:
                data = reply.read()
            if len(data) == size:
                target.write_bytes(data)
                return size
        except OSError:
            if attempt == 3:
                raise
    raise OSError(f"{path}: wrong size")


if __name__ == "__main__":
    jobs = [job for repo, folders in WANTED.items() for job in files(repo, folders)]
    with ThreadPoolExecutor(8) as crew:
        got = list(crew.map(fetch, jobs))
    print(f"{len(jobs)} files, {sum(job[2] for job in jobs) / 1e6:.0f} MB, {sum(got) / 1e6:.0f} MB fetched now, in {ROOT}")
