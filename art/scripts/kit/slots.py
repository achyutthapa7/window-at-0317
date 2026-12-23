"""Slot identity rules, kept identical to src/shared/slots/catalog.ts (checked by check_nodes.py)."""

CATALOG_SEED = "w0317-building-v1"
NEVER_STORY_COUNT = 15


def fnv1a(text: str) -> int:
    h = 0x811C9DC5
    for ch in text:
        h ^= ord(ch)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def slot_id(facade: str, floor: int, bay: int) -> str:
    return f"WIN_F{floor:02d}_B{bay:02d}_{facade}"


def all_slots():
    out = []
    for facade, bays in (("A", 9), ("B", 4)):
        for floor in range(1, 12):
            for bay in range(1, bays + 1):
                out.append((slot_id(facade, floor, bay), facade, floor, bay))
    return out


def never_story(slots) -> set:
    ranked = sorted(slots, key=lambda s: fnv1a(CATALOG_SEED + s[0]))  # stable, like Array.sort
    chosen = []
    for floor in range(1, 12):
        chosen.append(next(s[0] for s in ranked if s[2] == floor))
    for s in ranked:
        if len(set(chosen)) >= NEVER_STORY_COUNT:
            break
        if s[0] not in chosen:
            chosen.append(s[0])
    return set(chosen)


def frame_variant(sid: str) -> str:
    roll = fnv1a("frame:" + sid) % 100
    return "steel" if roll < 65 else "upvc" if roll < 90 else "wood"
