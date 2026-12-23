#!/usr/bin/env python3
"""Check wath.json (groups and rules of the book «واذكروا», Qalun numbering) against qaloon.json:
every place exists, every quote {surah:ayah:first word:last word} points at real words, and no Quran text is typed by hand between « ».
usage: python3 tools/check_wath.py"""
import json, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
Q = json.load(open("qaloon.json", encoding="utf-8"))["t"]
words = lambda s, a: re.sub("[ \u00a0][٠-٩]+$", "", Q[s - 1][a - 1]).split(" ")
G = json.load(open("wath.json", encoding="utf-8"))["g"]
bad, quotes, rules = [], 0, 0
for g in G:
    for s, a in g[1]:
        if not (1 <= s <= 114 and 1 <= a <= len(Q[s - 1])): bad.append((g[0], "place", s, a))
    if len(g) < 3: continue
    rules += 1
    for m in re.finditer(r"\{(\d+):(\d+):(\d+):(\d+)\}", g[2]):
        s, a, i, j = map(int, m.groups()); quotes += 1
        if not (1 <= a <= len(Q[s - 1]) and 0 <= i <= j < len(words(s, a))): bad.append((g[0], "quote", m.group(0)))
    for q in re.findall("«([^»]*)»", g[2]):
        left = re.sub(r"\{[\d:]+\}|[\s.…،—()]", "", q)
        if len(left) > 6: bad.append((g[0], "typed text", q))
print(len(G), "groups,", rules, "rules,", quotes, "quotes,", len(bad), "problems"); [print(b) for b in bad]
sys.exit(1 if bad else 0)
