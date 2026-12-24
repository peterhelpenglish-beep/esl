"""Makes the recordings of one unit with the open-source voice model Kokoro-82M.

    python3 tools/make_audio.py a2-01 /path/to/model-folder

The folder needs kokoro-v1.0.onnx and voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases. Also needed: pip install kokoro-onnx, and ffmpeg.

Reads data/a2/01.json and writes audio/a2-01/*.mp3 plus data/a2/01.audio.json, which says which file
belongs to which line. Files are named after their text and voice, so only changed lines are made again.
"""
import hashlib
import json
import os
import subprocess
import sys

SPEED = {"a1": 0.8, "a2": 0.9, "b1": 1.0, "b2": 1.0}
VOICE = "af_heart"  # phrases and pronunciation lines
GAP = 0.45  # seconds between two turns of a dialogue
RATE = 24000


def jobs(unit):
    """Yields (key, [(voice, text), ...]) for every recording the unit needs."""
    for part in ["main", "listen"]:
        p = unit[part]
        yield part, [(p["voices"][x["who"]], x.get("say", x["t"])) for x in p["script"]]
    for part in ["phrases", "sounds", "traps", "stuck"]:
        for i, x in enumerate(unit[part]):
            yield f"{part}/{i}", [(VOICE, x.get("say", x["t"]))]
    for scene in unit["scenes"] + [unit["mission"]]:
        for name, turns in [("turns", scene["turns"]), ("twist", scene.get("twist", {}).get("turns", []))]:
            for i, x in enumerate(turns):
                yield f"{scene['id']}/{name}/{i}", [(scene["voice"], x.get("say", x["t"]))]
                yield f"{scene['id']}/{name}/{i}/model", [(scene["myVoice"], x.get("modelSay", x["model"]))]


def name_of(speed, lines):
    return hashlib.sha1(json.dumps([speed, [list(x) for x in lines]]).encode()).hexdigest()[:10]


def trim(s):
    import numpy as np
    loud = np.flatnonzero(np.abs(s) > 0.01)
    return s[max(0, loud[0] - 1200):loud[-1] + 2400]


def main(uid, folder):
    import numpy as np
    from kokoro_onnx import Kokoro
    level, number = uid.split("-")
    unit = json.load(open(f"data/{level}/{number}.json", encoding="utf-8"))
    out, model, index, keep = f"audio/{uid}", None, {}, set()
    os.makedirs(out, exist_ok=True)
    timing = f"data/{level}/{number}.audio.json"
    old = json.load(open(timing)) if os.path.exists(timing) else {}
    known = {x["src"]: x for x in old.values()}
    for key, lines in jobs(unit):
        src = f"{out}/{name_of(SPEED[level], lines)}.mp3"
        keep.add(os.path.basename(src))
        if not (src in known and os.path.exists(src)):
            model = model or Kokoro(f"{folder}/kokoro-v1.0.onnx", f"{folder}/voices-v1.0.bin")
            sound, at = [], []
            for voice, text in lines:
                s, _ = model.create(text, voice=voice, speed=SPEED[level], lang="en-gb" if voice[0] == "b" else "en-us")
                at.append(round(sum(map(len, sound)) / RATE, 2))
                sound += [trim(s), np.zeros(int(GAP * RATE), dtype=np.float32)]
            whole = np.concatenate(sound[:-1])
            whole = whole * (0.89 / np.abs(whole).max())
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-b:a", "48k", src],
                           input=whole.astype("<f4").tobytes(), check=True)
            known[src] = {"src": src, "dur": round(len(whole) / RATE, 2), **({"at": at} if len(at) > 1 else {})}
            print(key, known[src]["dur"], "s")
        index[key] = known[src]
    for f in set(os.listdir(out)) - keep:
        os.remove(f"{out}/{f}")
    with open(timing, "w", encoding="utf-8") as f:
        f.write("{\n" + ",\n".join(f" {json.dumps(k)}: {json.dumps(v)}" for k, v in index.items()) + "\n}\n")
    print(len(keep), "files in", out)


if __name__ == "__main__":
    main(*sys.argv[1:3])
