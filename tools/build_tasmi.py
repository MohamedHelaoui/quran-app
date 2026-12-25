#!/usr/bin/env python3
"""Build tasmi/ref.json and tasmi/map.json for «التسميع» (js/12j-tasmi.js).
The recitation engine (@tilawa/core, MIT) follows a Hafs reference made of phonemes. Here that reference is moved to Qalun:
wherever the KFGQPC Qalun text differs from Hafs, the word gets the Qalun pronunciation (the Hafs one stays accepted),
and the plural meem also accepts silah (the two ways of Qalun).
map.json gives, for every word of the reference, its place in qaloon.json; a negative number = the two riwayat differ there,
so the engine's own opinion on that word is not used; "r" gives for those words [Qalun forms, Hafs forms] for js/12k-tasmi-judge.js.
usage: python3 tools/build_tasmi.py PATH/TO/@tilawa/core/assets/ref-v3.json"""
import json, re, difflib, os, sys
src = os.path.abspath(sys.argv[1]); here = os.path.dirname(os.path.abspath(__file__))
os.chdir(os.path.join(here, ".."))
code = open("tools/build_qh.py", encoding="utf-8").read()
ns = {"re": re}; exec(code[code.index("num = "):code.index("def kind")], ns); norm = ns["norm"]; num = ns["num"]
q = json.load(open("qaloon.json", encoding="utf-8")); ref = json.load(open(src, encoding="utf-8"))
qh = json.load(open("qh.json", encoding="utf-8"))["d"]
diff = {(s, a, w) for s, a, i, j, *_ in qh for w in range(i, j + 1)}
CONS = "بتثجحخدذرزسشصضطظعغفقكلمنهوي"
HAM = {"ء": "ء", "أ": "ء", "إ": "ء", "ؤ": "ء", "ئ": "ء"}
SV = {"َ": "a", "ُ": "u", "ِ": "i"}; LONG = {"a": "A", "u": "U", "i": "I"}
TAN = {"ً": "a", "ٗ": "a", "ٌ": "u", "ٞ": "u", "ٍ": "i", "ٖ": "i"}
def phon(w):
    """(joined, stopped) phonemes of one Qalun word, without assimilation to the next word"""
    w = re.sub("ٰٔ(?![َُِ])", "أْ", w)      # يَسْتَٰٔخِرُونَ: a sakin hamza over a small alif, read as a hamza
    w = re.sub("نۢ", "م", w); w = re.sub("[ۖۚۗۘۛۜ۞۩ۣۭۢۨ]", "", w); w = re.sub("[ـياىوے]?([ًٌٍَُِْٰ۪۬]*)[ٕٔ]", lambda m: "ء" + m.group(1), w).replace("ـ", "")
    U = re.findall("([^\u064b-\u065f\u0670\u06d6-\u06ed])([\u064b-\u065f\u0670\u06d6-\u06ed]*)", w)
    o = []; tan = ""; ta = False
    for k, (c, m) in enumerate(U):
        v = next((SV[x] for x in m if x in SV), ""); t = next((TAN[x] for x in m if x in TAN), "")
        last = o[-1] if o else ""
        nx = U[k + 1] if k + 1 < len(U) else ("", ""); n2 = U[k + 2] if k + 2 < len(U) else ("", "")
        art = nx[0] == "ل" and not (nx[1] and set(nx[1]) & set(SV)) and ("ْ" in nx[1] or "ّ" in n2[1] or n2[0] in "ذتل")   # the article (or الذي)
        if c == "ا" and k == 1 and U[0][0] in "وفبكت" and (art or not v and (set(nx[1]) & set("ّْ") or nx[1] == "" and nx[0] == "ن")): continue
        if c == "ل" and k and U[k - 1][0] == "ا" and k <= 2 and not v and not "ْ" in m:                        # its lam before a sun letter
            if nx[0] in "ذت" and "ّ" not in nx[1]: o += ["ل", "a"]
            continue
        if c == "ا":
            if k == 0 and ("۬" in m or "۪" in m or v): o += ["(ء)", v or "a"] if v else ["(ء)", "i" if "۪" in m else "a"]
            elif k == 0: o += ["(ء)", "a"]
            elif v: o += ["ء", v]
            elif last == "a": o[-1] = "A"
        elif c in "ىے" or c == "ي":
            if "ٰ" in m and last == "a" and not v: o[-1] = "A"
            elif c == "ى" and t: pass
            elif not v and not t and "ّ" not in m and last == "i": o[-1] = "I"
            elif c == "ى" and last == "a": o[-1] = "A"
            elif last in ("I", "A") and c == "ى": pass
            else: o.append("ي"); o += [v] if v else []
        elif c == "و":
            if "ٰ" in m and last == "a" and not v: o[-1] = "A"
            elif last == "u" and "ْ" in m: pass
            elif not v and not t and "ّ" not in m and last == "u": o[-1] = "U"
            else: o.append("و"); o += [v] if v else []
        elif c == "ة": o.append("ت"); ta = True; o += [v] if v else []
        elif c == "آ": o += ["ء", "A"]
        elif c in HAM: o.append("ء"); o += [v] if v else ["A"] if "ٓ" in m else []
        elif c in CONS: o.append(c); o += [v] if v else []
        else: continue
        if "ٰ" in m and c not in "ىےيو" and o[-1] in "a": o[-1] = "A"
        if "ٰ" in m and c in "يو" and v == "a": o[-1] = "A"
        if "ۥ" in m and o[-1] == "u": o[-1] = "U"
        if ("ۦ" in m or "ۧ" in m) and o[-1] == "i": o[-1] = "I"
        if t: tan = t
    o2 = []
    for x in o:                                    # a doubled letter counts once, as in the reference
        if o2 and x == o2[-1] and x in CONS: continue
        o2.append(x)
    o = o2; wasl = o and o[0] == "(ء)"
    if wasl: o[0] = "ء"
    j = "".join(o[2:] if wasl else o) + (tan + "ں" if tan else "")
    p = list(o)
    if tan: p += ["A"] if tan == "a" and not ta else []
    elif p and p[-1] in "aiu": p.pop()
    elif p and p[-1] in "UI" and U[-1][0] == "ه": p.pop()
    if ta and p[-1] == "ت": p[-1] = "ه"
    full = "".join(o) + (tan + "ں" if tan else ""); p = "".join(p)
    if wasl and U[1][0] == "ل" and "ِ" not in U[1][1]: p = "ءa" + p[2:]; full = "ءa" + full[2:]
    p = re.sub("iي$", "I", re.sub("uو$", "U", p))
    fin = lambda x: re.sub("ن(?=[تثجدذزسشصضطظفقك])", "ں", re.sub("(?<=ل)aه(?=[aiu]?$)", "Aه", x) if re.search("لل[َّ]*هِ?|للّ", w) or "للَّه" in w else x)
    return fin(j), fin(p), fin(full)
H = {}
for y in ref["ayahs"]: H.setdefault(y["s"], []).append(y)
riw = {}
out = {}; st = {"differ": 0, "patched": 0, "meem": 0, "nomap": 0}; chk = [0, 0]; bad = []
add = lambda L, *f: [L.append(x) for x in f if x and x not in L]
for s in range(1, 115):
    QW = [(a + 1, i, w) for a, t in enumerate(q["t"][s - 1]) for i, w in enumerate(num.sub("", t).split(" "))]
    QW = [x for x in QW if norm(x[2])]
    HW = [(y, i, w) for y in H[s] for i, w in enumerate(y["w"])]
    # without vowels first (same skeleton = same word), so vowel differences stay paired
    sk = lambda w: re.sub("[" + ns["V"] + "ءايوى]", "", norm(w)) or norm(w)
    a, b = [sk(x[2]) for x in QW], [sk(x[2]) for x in HW]; pair = {}
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal" or (op == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1): pair[j1 + k] = (i1 + k, True)
        elif op in ("replace", "delete", "insert"):
            for k in range(j2 - j1):
                if i2 > i1: pair[j1 + k] = (min(i1 + k, i2 - 1), False)
    new = {}
    m = []
    for y in H[s]: m.append([0] * len(y["w"]))
    ai = {id(y): n for n, y in enumerate(H[s])}
    for n, (y, i, w) in enumerate(HW):
        if n not in pair: st["nomap"] += 1; bad.append((s, y["a"], w)) ; continue
        qa, qw, qt = QW[pair[n][0]]; d = (s, qa, qw) in diff or not pair[n][1]
        m[ai[id(y)]][i] = (-1 if d else 1) * (qa * 1000 + qw + 1)
        wq, iso = y["waqf"][i], y["iso"][i]
        if d:
            st["differ"] += 1
            if pair[n][1]:
                j, p, full = phon(qt); st["patched"] += 1
                hf = list(dict.fromkeys([y["p"].split("|")[i], *wq, *iso])); qf = list(dict.fromkeys([j, p, full]))
                if full[2:] == j and p[2:] not in qf: qf.append(p[2:])      # joined to the word before, then a stop
                if full.startswith("ءaء"): qf += [x.replace("ءaء", "ءAء", 1) for x in qf]
                hf = [x for x in hf if x not in qf]
                if hf: riw["%d:%d:%d" % (s, qa, qw)] = [qf, hf]
                new[(id(y), i)] = j; add(wq, p); add(iso, p, full, j)
                if j.startswith("ءa") and "ءaء" in j: add(iso, j.replace("ءaء", "ءAء", 1), p.replace("ءaء", "ءAء", 1))   # two hamzas with a long vowel between
        else:
            j, p, full = phon(qt); chk[1] += 1
            if {p, re.sub('^ء[aiu]', '', p), full} & {*wq, *iso, re.sub('^ء[aiu]', '', iso[0])}: chk[0] += 1
            elif len(bad) < 40: bad.append((s, qa, qt, p, wq))
        if re.search("(ه[ui]|كu|تu)م$", iso[0]) and qt.rstrip("ۖ").endswith(("مْ", "م")):
            st["meem"] += 1; add(iso, iso[0] + "U", iso[0] + "u")
    for y in H[s]:
        W = y["p"].split("|"); A = {k: v for k, v in y["aux"].items()}
        parts = {k: [v[y["o"][i]:y["o"][i] + len(W[i])] for i in range(len(W))] for k, v in A.items()}; hit = False
        for i in range(len(W)):
            j = new.get((id(y), i))
            if j and j != W[i]:
                add(y["iso"][i], W[i]); W[i] = j; hit = True
                for k in parts: parts[k][i] = "0" * len(j)
        if hit:
            y["p"] = "|".join(W); o = 0; y["o"] = []
            for x in W: y["o"].append(o); o += len(x) + 1
            for k in parts: y["aux"][k] = "0".join(parts[k])
        assert all(len(v) == len(y["p"]) for v in y["aux"].values())
    out[s] = m
os.makedirs("tasmi", exist_ok=True)
D = lambda f, x: json.dump(x, open(f, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
D("tasmi/ref.json", ref); D("tasmi/map.json", {"v": 2, "m": [out[s] for s in range(1, 115)], "r": riw})
print(st, "phonemizer agrees on %d/%d unchanged words" % tuple(chk)); print(*bad[:45], sep="\n")
