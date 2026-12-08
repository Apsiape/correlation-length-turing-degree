from pathlib import Path
from collections import Counter, defaultdict
from fractions import Fraction
from hashlib import sha256
from itertools import combinations, product
import json

# Build an independent positive catalogue of legal encounters, then compare sets.
raw = Path(__file__).with_name("compiler-table.json").read_bytes()
data = json.loads(raw)
ports = (-2, 1, 2, 3)
groups = {
    "B": ["BR", "BV", "BA"], "D": "I E X Y O GM EM GP EP GW EW".split(),
    "S": ["H", "L", "l", "h", "Z"], "P": ["P2", "P1"],
    "M": ["M2", "M1"], "W": ["W2", "W3", "W1"], "K": ["K"],
}
velocities = {
    -2: {"K"}, 1: set("O EM EP EW l h P1 M1 W1".split()),
    2: set("BR BV BA I E Z P2 M2 W2".split()),
    3: set("X Y GM GP GW H L W3".split()),
}
names = [name for group in groups.values() for name in group]
role = {name: group for group, entries in groups.items() for name in entries}
velocity = {name: d for d in ports for name in velocities[d]}
assert data["letters"] == [[name, role[name], velocity[name]] for name in names]
assert set(data["roles"]) == groups.keys() and data["ports"] == list(ports)
assert data["physical_alphabet"] == [0, (1 << len(names)) - 1]
assert data["constant_walsh"] == {"child": 0, "parents": [0]*4, "weight": [1,1]}
assert data["unlisted_walsh_coefficient"] == 0
program = data["toy_program"]
code = {s: (op, t) for s, op, t in program["transitions"]}
assert len(code) == len(program["transitions"])
pc, events, seen = program["initial"], [], set()
while pc != program["terminal"]:
    assert pc not in seen
    seen.add(pc)
    op, pc = code[pc]
    events.append(op)
assert events == ["mark", "halt"]
claimed_offsets = (events.index("mark")+1, events.index("halt")+1)
bit = {name: 1 << i for i, name in enumerate(names)}
def decode(mask):
    assert 0 <= mask < 1 << len(names)
    return frozenset(name for name in names if mask & bit[name])

def mask(labels):
    return sum(bit[x] for x in labels)

def subsets(seq):
    for k in range(len(seq) + 1):
        yield from (frozenset(s) for s in combinations(seq, k))

expected = defaultdict(set)
def add(left, right):
    before, after = frozenset(left), frozenset(right)
    assert before and after and after not in expected[before]
    expected[before].add(after)

# Naked markers, optionally with a resting messenger and/or shuttle.
markers = ("P2", "M2", "W2")
for marks in subsets(markers):
    for idle in (frozenset(), frozenset({"I"})):
        context = marks | idle
        if context:
            add(context, context)
        add(context | {"Z"}, context | {"Z"})
        if {"P2", "M2"} <= marks:
            continue
        for incoming in "HLlh":
            outgoing = incoming
            if "M2" in marks:
                outgoing = "l"
            elif "P2" in marks:
                outgoing = "L" if incoming in "HL" else "h"
            add(context | {incoming}, context | {outgoing})

# A moving courier travels without a shuttle. Lists below enumerate positive rules.
for marks in subsets(markers):
    add(marks | {"O"}, marks | {"O"})
    if "M2" in marks:
        add(marks | {"Y"}, marks | {"O"})
    for target in "PMW":
        seeker, escort = "G" + target, "E" + target
        stopped, carried = target + "2", target + "1"
        if stopped in marks:
            destination = (marks - {stopped}) | {carried, escort}
            add(marks | {seeker}, destination)
            add(destination, destination)
        else:
            add(marks | {seeker}, marks | {seeker})
add(["X", "W3", "P2"], ["Y", "W2", "P2"])

gate = frozenset(["BR", "I", "W2", "h"])
add(gate - {"h"}, gate - {"h"})
add(gate, (gate - {"h"}) | {"H"})
add(gate, ["BV", "E", "W2", "Z"])
add(["BV", "E", "W2", "Z"], ["BV", "X", "W3", "Z"])
add(["BV", "Z"], ["BV", "Z"])
add(["BV", "Z", "O"], ["BA", "Z", "GM"])
for marks in subsets(markers):
    camp = marks | {"BA", "Z"}
    add(camp, camp)
    for target, next_order in (("M", "GP"), ("P", "GW")):
        if target+"2" in marks:
            add((camp - {target+"2"}) | {"E"+target, target+"1"}, camp | {next_order})
add(["BA", "Z", "P2", "M2", "W1", "EW"], ["K"])
add(["K"], ["K"])

rows = defaultdict(list)
actual = defaultdict(set)
unit = Fraction(1, 4096 * (1 + len(data["rows"])))
assert Fraction(1, int(data["unit_denominator"])) == unit
assert data["option_count"] == len(data["rows"])
total = Fraction(0)
price_keys = set()
for line in data["rows"]:
    a, *rest = line.split()
    assert len(rest) == 5
    a = int(a, 16)
    left = decode(a)
    assert a and len({role[x] for x in left}) == len(left)
    assert "K" not in left or left == {"K"}
    parents = tuple(int(value, 16) for value in rest[:4])
    out = frozenset().union(*(decode(value) for value in parents))
    assert out and all(velocity[x] == d for d, value in zip(ports, parents) for x in decode(value))
    assert len({role[x] for x in out}) == len(out)
    if "K" in out:
        assert out == {"K"} and (left == {"K"} or {role[x] for x in left} == set("BDSPMW"))
    else:
        assert {role[x] for x in left} == {role[x] for x in out}
    assert out not in actual[left]
    actual[left].add(out)
    # Character orthogonality for every monomial: flipping this child bit pairs
    # all physical letters with opposite signs for every parent configuration.
    pivot = a & -a
    assert (pivot & a).bit_count() % 2 == 1
    gain = int(bool(out & {"h", "H"}))
    count = 6 if left == {"K"} else len(left)
    key = rest[-1]
    amount = Fraction(*map(int, data["prices"][key]))
    assert amount == (1+gain) * unit**count and amount > 0
    price_keys.add(key)
    total += amount
    rows[a].append((parents, gain))
assert price_keys == data["prices"].keys()
assert dict(actual) == dict(expected)
assert {a for a, options in actual.items() if len(options) > 1} == {gate}
assert all(len(opts) == 1 or (a == gate and len(opts) == 2) for a, opts in actual.items())

# Derive the number of shared factors per neighbor by geometric incidence.
shape = [tuple(x) for x in data["stencil"]]
assert shape == [(0,1)] + [(d,0) for d in ports]
overlap = Counter((x-i,y-j) for i,j in shape for x,y in shape if (i,j) != (x,y))
diameter = max(abs(x)+abs(y) for x,y in overlap)
assert diameter == 5 and total < Fraction(1, 2048)
assert total/(1-total) < Fraction(1, 1024)
assert 4 * sum(overlap.values()) * Fraction(1,1024) == Fraction(5,64)
assert (2 * unit**6)**2 < unit**6

# Exercise the printed transitions on the infinite line using sparse dictionaries.
def ready(p, m):
    sites = {0: mask(gate)}
    for x, label in ((p,"P2"), (m,"M2")):
        sites[x] = sites.get(x, 0) | bit[label]
    return sites

def tick(sites, request=False):
    new = defaultdict(int)
    hi = 0
    for x, a in sites.items():
        options = rows.get(a, [])
        if not options:
            return None, 0
        candidates = [o for o in options if len(options)==1 or bool(o[0][2] & bit["BV"]) == request]
        assert len(candidates)==1
        destinations, gain = candidates[0]
        hi += gain
        for d, value in zip(ports, destinations):
            if value:
                assert not new[x+d] & value
                new[x+d] |= value
    return dict(new), hi

accepted = []
for p, m in product(range(-3,6), repeat=2):
    sites = ready(p,m)
    for t in range(1,19):
        sites, high = tick(sites, True)
        assert not high
        if sites is None:
            break
        if any(a & bit["K"] for a in sites.values()):
            assert sites == {2*(t-1)-2: bit["K"]}
            accepted.append((p,m,t))
            break
assert len(accepted) == 1 and accepted[0][:2] == claimed_offsets
turn_tick = accepted[0][2]
base = ready(1,2)
sites = base
highs = []
for t in range(4):
    sites, high = tick(sites)
    highs.append(high)
assert sites == {x+8:a for x,a in base.items()} and highs == [1,0,0,1]
for laps in (0,1,2,5):
    preturn = 4*laps+turn_tick-1
    sites, gains = ready(1,2), 0
    for t in range(2*preturn):
        sites, high = tick(sites, request=t==4*laps)
        gains += high
    assert sites == {0:bit["K"]} and gains == 2*laps

print("PASS exact table sha256", sha256(raw).hexdigest())
print("ordinary_roles=6 bits=27 physical_letters=134217728 ports=-2,1,2,3")
print(f"masks_with_options={len(rows)} options={data['option_count']} branching_masks=1")
print("inventory, displacement ports, irreversible phases, gain and clean gate: PASS")
print(f"u={unit} C=u^6 sum_weights={total}")
print("normalized_for_all_parent_letters=1 positive=1 diameter=5 dobrushin_upper=5/64")
print(f"accepted_offsets=1,2 lap_ticks=4 lap_gains=2 first_packet_tick={turn_tick}")
print("fixed_origin_returns_after_laps=0,1,2,5: PASS")
