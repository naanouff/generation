"""Give a sung line the voice of somebody who agreed to lend it. Started by lender.py, with the Python of SoulX-Singer.

Each line read on the input names a file with the guide and the pitch wanted every 20 ms; the answer is the file sung.
https://github.com/Soul-AILab/SoulX-Singer (Apache 2.0)
"""

import sys
from functools import partial
from pathlib import Path

home, model_path, prompt = map(Path, sys.argv[1:4])
sys.path.insert(0, str(home))

import librosa
import numpy as np
import torch
import soulxsinger.models.modules.whisper_encoder as ears
from soulxsinger.models.soulxsinger_svc import SoulXSingerSVC
from soulxsinger.utils.file_utils import load_config

RATE, HOP = 24000, 480

# The ear that follows the words is read beside the rest, and never fetched again.
for kind in (ears.WhisperFeatureExtractor, ears.WhisperModel):
    kind.from_pretrained = partial(lambda read, _: read(home.parent / "whisper-base", local_files_only=True), kind.from_pretrained)

config = load_config(str(home / "soulxsinger/config/soulxsinger.yaml"))
voice = SoulXSingerSVC(config)
# Only the weights are read, never code hidden in the file.
voice.load_state_dict(torch.load(model_path, weights_only=True, map_location="cpu")["state_dict"])
voice.half().eval().to("cuda")
voice.mel.float()

spoken, _ = librosa.load(prompt, sr=RATE, mono=True)


def heard(sound, low, high):
    """The pitch every 20 ms, 0 where nothing is sung."""
    pitch, voiced, _ = librosa.pyin(sound, fmin=low, fmax=high, sr=RATE, frame_length=2048, hop_length=HOP)
    return np.where(voiced, np.nan_to_num(pitch), 0)


pitch = heard(spoken, 50, 300)


def tensor(values):
    return torch.from_numpy(np.asarray(values, np.float32))[None].to("cuda")


print("ready", flush=True)
for line in sys.stdin:
    path = Path(line.strip())
    with np.load(path) as file:
        asked = dict(file)
    guide = librosa.resample(asked["sound"].astype(np.float32), orig_sr=int(asked["rate"]), target_sr=RATE)
    sings = asked["voiced"] if "voiced" in asked else heard(guide, float(asked["low"]), 900) > 0
    wanted = asked["pitch"][: len(sings)] * sings[: len(asked["pitch"])]
    torch.manual_seed(7)
    with torch.no_grad():
        sung, _ = voice.infer(tensor(spoken), tensor(guide), tensor(pitch), tensor(wanted), n_steps=int(asked["steps"]), cfg=float(asked["hold"]), use_fp16=True)
    np.save(path.with_suffix(".npy"), sung.squeeze().float().cpu().numpy())
    print("done", round(torch.cuda.max_memory_allocated() / 1e9, 1), flush=True)
