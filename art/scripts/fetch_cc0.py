"""Downloads the CC0 art the real rooms use from Poly Haven (every id here is listed in
art/textures/LICENSES.md):

- CP51: textures into art/textures/cc0/<id>.jpg (diffuse, 1K or 2K);
- CP59 (D89): models into art/models/cc0/<id>/ (glTF at 1K: .gltf, .bin and its textures),
  imported into the room .blend files by art/scripts/kit/assets.py.

    python3 art/scripts/fetch_cc0.py
"""
import json
import os
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "art", "textures", "cc0")
MODELS_OUT = os.path.join(ROOT, "art", "models", "cc0")
# id: resolution. Floors and walls at 2K (seen large), the rest at 1K.
TEXTURES = {
    "wooden_floor_02": "2k", "grey_plaster_02": "2k", "rough_linen": "1k", "cotton_jersey": "1k",
    "dirty_carpet": "1k", "oak_veneer_01": "1k", "natural_walnut_veneer": "1k", "brown_leather": "1k",
    "wool_boucle": "1k",
}
# CP59: CC0 models (glTF, 1K textures).
MODELS = (
    # 602, the sleepless bedroom
    "painted_wooden_cabinet_02", "wooden_table_02", "desk_lamp_arm_01", "potted_plant_04",
    "ceiling_fan", "book_encyclopedia_set_01", "hanging_picture_frame_01",
    "Shelf_01",
    # 404, the tea living room
    "ArmChair_01", "fancy_picture_frame_01", "potted_plant_02", "side_table_01", "ceramic_vase_03",
    # 811, the study with letters
    "dining_chair_02", "painted_wooden_cabinet", "cardboard_box_01", "wall_clock",
    "hanging_industrial_lamp", "wicker_basket_02",
    # 203, the photograph room
    "metal_stool_01", "Camera_01", "plastic_bottle_gallon", "steel_frame_shelves_02",
    # 905, the radio room
    "SchoolChair_01", "metal_toolbox", "industrial_wall_lamp", "vintage_radio_transceiver",
    # 307, Grace's room
    "sofa_02", "painted_wooden_chair_01", "throw_pillows_01",
    # CP61: the glimpse sets (D88's gap)
    "vintage_electric_kettle", "round_wooden_table_02", "vintage_suitcase", "potted_plant_01",
    "planter_pot_clay",
)

UA = {"User-Agent": "art-fetch/1.0"}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA))


def save(url, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with get(url) as r, open(dst, "wb") as f:
        f.write(r.read())
    print(f"fetch_cc0: {os.path.relpath(dst, ROOT)}")


def files(asset_id):
    with get(f"https://api.polyhaven.com/files/{asset_id}") as r:
        return json.load(r)


def main():
    os.makedirs(OUT, exist_ok=True)
    for tid, res in TEXTURES.items():
        dst = os.path.join(OUT, f"{tid}.jpg")
        if not os.path.exists(dst):
            f = files(tid)
            save((f.get("Diffuse") or f.get("diffuse"))[res]["jpg"]["url"], dst)
    for mid in MODELS:
        folder = os.path.join(MODELS_OUT, mid)
        if os.path.exists(os.path.join(folder, f"{mid}.gltf")):
            continue
        g = files(mid)["gltf"]["1k"]["gltf"]
        save(g["url"], os.path.join(folder, f"{mid}.gltf"))
        for rel, inc in g["include"].items():
            save(inc["url"], os.path.join(folder, rel))


main()
