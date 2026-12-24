"""Checks the content before publishing: python3 check.py"""
import glob
import json
import os
import re

VIETNAMESE = re.compile("[ăâđêôơưĂÂĐÊÔƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹáàãéèíìóòõúùýĩũ]")
# Fields written in Vietnamese. Everything else must be in English.
EXPLAIN = {"vi", "why", "scene", "job", "h", "p", "table", "note", "notes", "name", "wrong", "out", "when", "focus", "topic", "you", "do", "task", "answer", "checks", "mission", "can"}
TURNS = {"a1": (6, 8), "a2": (8, 12), "b1": (12, 16), "b2": (16, 20)}
LEAST = {"words": 12, "quick": 6, "phrases": 8, "sounds": 4, "traps": 3, "stuck": 3, "mistakes": 3, "scenes": 3}
QUESTIONS = {"main": 2, "listen": 5, "read": 4}
err = []


def load(path):
    return json.load(open(path, encoding="utf-8"))


def english(where, x, key=""):
    if isinstance(x, dict):
        for k, v in x.items():
            # "mission" holds a whole conversation in a unit file and "you" names the learner's part in a dialogue
            if k not in EXPLAIN or isinstance(v, dict) and k == "mission":
                english(where, v, k)
    elif isinstance(x, list):
        for v in x:
            english(where, v, key)
    elif isinstance(x, str) and VIETNAMESE.search(re.sub("café", "", x, flags=re.I)):
        err.append(f"{where}: Vietnamese in the English field '{key}': {x[:60]}")


def scene(where, s, hints):
    for name, turns in [("turns", s["turns"]), ("twist", s.get("twist", {}).get("turns", []))]:
        for i, x in enumerate(turns):
            for k in ["t", "do", "model"] + (["hint"] if hints else []):
                if not x.get(k):
                    err.append(f"{where}, {name} {i + 1}: no '{k}'")
    if len(s["turns"]) < 4:
        err.append(f"{where}: fewer than 4 turns")


def answers(at, q):
    if not q.get("why"):
        err.append(f"{at}: no explanation")
    if "opts" in q:
        if not (isinstance(q["a"], int) and 0 <= q["a"] < len(q["opts"])) or len(set(q["opts"])) < 3:
            err.append(f"{at}: needs three different choices, one of them the answer")
    elif q["q"].count("{}") != 1:
        err.append(f"{at}: needs exactly one gap")


def unit(uid):
    level, number = uid.split("-")
    base = f"data/{level}/{number}"
    u = load(base + ".json")
    sound = load(base + ".audio.json") if os.path.exists(base + ".audio.json") else {}
    english(uid, u)
    if "=>" in json.dumps(u):
        err.append(f"{uid}: a drafting mark (=>) was left in the text")
    if u["id"] != uid:
        err.append(f"{uid}: the file says it is {u['id']}")
    for k, n in LEAST.items():
        if len(u[k]) < n:
            err.append(f"{uid}: {len(u[k])} {k}, needs {n}")
    low, high = TURNS[level]
    if not low <= len(u["main"]["script"]) <= high:
        err.append(f"{uid}: the dialogue has {len(u['main']['script'])} turns, {level} needs {low} to {high}")
    if len(u["main"]["voices"]) < 2 or len(set(u["main"]["voices"].values())) < 2:
        err.append(f"{uid}: the dialogue needs two different voices")
    if not u["scenes"][0].get("twist"):
        err.append(f"{uid}: the first role-play has no surprise")
    words = [w["t"].lower() for w in u["words"]]
    if len(set(words)) != len(words):
        err.append(f"{uid}: a word is listed twice")
    for w in u["words"]:
        if not re.search(rf"\b{re.escape(w['t'])}\b", w["eg"], re.I):
            err.append(f"{uid}: the example of '{w['t']}' does not use the word in this form")
    drills = u["grammar"]["questions"]
    if len(drills) < 6 or [q["n"] for q in drills] != list(range(1, len(drills) + 1)):
        err.append(f"{uid}: needs at least 6 grammar questions, numbered from 1")
    for q in drills:
        answers(f"{uid}, grammar question {q['n']}", q)
    ns = []
    for part, least in QUESTIONS.items():
        p = u[part]
        texts = [x["t"] for x in p["script"]] if "script" in p else p["paras"]
        if len(p["questions"]) < least:
            err.append(f"{uid} {part}: {len(p['questions'])} questions, needs {least}")
        for q in p["questions"]:
            at = f"{uid}, question {q['n']}"
            ns.append(q["n"])
            if not any(q["ev"] in x for x in texts):
                err.append(f"{at}: the evidence is not in the text")
            answers(at, q)
            if "opts" not in q and not any(re.search(rf"\b{re.escape(a)}\b", q["ev"], re.I) for a in q["a"]):
                err.append(f"{at}: no accepted answer is in the evidence")
    if ns != list(range(1, len(ns) + 1)):
        err.append(f"{uid}: question numbers are not in sequence")
    for s in u["scenes"]:
        scene(f"{uid} {s['id']}", s, True)
    scene(f"{uid} mission", u["mission"], False)
    for w in [u["write"], u["mission"]]:
        n = len(w["model"].split())
        if not w["min"] <= n <= w["max"]:
            err.append(f"{uid}: a model answer has {n} words, the limit is {w['min']} to {w['max']}")

    # Every line has a recording that was made from its present text.
    from tools.make_audio import SPEED, jobs, name_of
    for key, lines in jobs(u):
        for _, text in lines:
            if re.search(r"\d", text):
                err.append(f"{uid}: the voice would have to guess the number in '{text}'")
        x = sound.get(key)
        if not x or not os.path.exists(x["src"]):
            err.append(f"{uid}: no recording for {key}. Run tools/make_audio.py")
        elif name_of(SPEED[level], lines) not in x["src"]:
            err.append(f"{uid}: the text of {key} changed after it was recorded. Run tools/make_audio.py")
        elif len(lines) > 1 and len(x["at"]) != len(lines):
            err.append(f"{uid}: {key} has {len(lines)} lines but {len(x['at'])} times")


course, notes = load("data/units.json"), load("data/notes.vi.json")
english("units.json", course)
ids = [u["id"] for u in course["units"]]
if len(ids) != 48 or len(set(ids)) != 48:
    err.append(f"units.json: {len(set(ids))} different units, needs 48")
for l, common, branch in [("a1", 10, 0), ("a2", 10, 0), ("b1", 6, 4), ("b2", 6, 4)]:
    got = [sum(bool(re.fullmatch(f"{l}-{p}", i)) for i in ids) for p in [r"\d\d", r"c\d", r"t\d"]]
    if got != [common, branch, branch]:
        err.append(f"units.json: {l} has {got}, needs {[common, branch, branch]}")
ready = [u["id"] for u in course["units"] if u.get("ready")]
for u in course["units"]:
    if not u.get("focus") or not u.get("topic"):
        err.append(f"units.json: {u['id']} has no grammar focus or word topic")
for i in ready:
    unit(i)

# Every piece of interface text has its Vietnamese gloss.
code = "".join(open(f, encoding="utf-8").read() for f in glob.glob("js/*.js"))
used = set(re.findall(r"""(?<![\w$.])t\('((?:[^'\\]|\\.)+)'\)""", code)) | set(re.findall(r"part\('([^']+)'", code))
used |= {x for x in re.findall(r"'([A-Z][^']*)'", code) if x in notes["ui"]} | {a for a, _ in notes["how"]}
for x in sorted(used - set(notes["ui"])):
    err.append(f"notes.vi.json: no gloss for '{x}'")
for x in sorted(set(notes["ui"]) - used - {"Work", "School"}):
    err.append(f"notes.vi.json: the gloss for '{x}' is not used")

print("\n".join(err) if err else f"All good: {len(ids)} units listed, {len(ready)} ready ({', '.join(ready)}).")
raise SystemExit(bool(err))
