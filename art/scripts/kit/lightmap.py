"""Lightmap groups and UV2 ("Lightmap" -> glTF TEXCOORD_1). Shared by the build and
bake scripts. Each baked object gets extras.lightmap = group, read by the runtime."""

import bpy

GROUPS = {
    # Seen up close: a dense atlas.
    "facade": {
        "size": 2048,  # 4K ETC1S would be ~3.7 MB > the 2.0 MB budget (spec §11)
        "objects": ("BLD_Frame", "BLD_Infill", "BLD_Trim", "BLD_Ground", "BLD_StairTower", "BLD_Rails"),
    },
    # Facade C (rear, CP37): its own atlas, so the front keeps its texel density.
    "rear": {
        "size": 2048,
        "objects": ("BLD_FrameC", "BLD_InfillC", "BLD_TrimC", "BLD_GroundC", "BLD_RailsC"),
    },
    # The street carries the lamp pools and the spill from the ground floor.
    "street": {"size": 1024, "objects": ("BLD_Pavement", "BLD_Road")},
    # Seen at a distance or at grazing angles.
    "context": {"size": 512, "objects": ("BLD_Sides", "BLD_Roof", "BLD_RoofProps", "BLD_FarGround", "BLD_GhostSign", "BLD_Tree", "BLD_Bins")},
}
UV2 = "Lightmap"


def unwrap(group: str):
    """Pack every object of a group into one shared 0..1 UV2 space."""
    spec = GROUPS[group]
    objs = [bpy.data.objects[n] for n in spec["objects"] if n in bpy.data.objects]
    return unwrap_objects(objs, group, spec["size"])


def unwrap_objects(objs, group: str, size: int):
    bpy.ops.object.mode_set(mode="OBJECT") if bpy.context.object else None
    for o in bpy.data.objects:
        o.select_set(False)
    for o in objs:
        if "UVMap" not in o.data.uv_layers:  # CP51: kit meshes have none; it must stay TEXCOORD_0
            o.data.uv_layers.new(name="UVMap", do_init=False)
        layer = o.data.uv_layers.get(UV2) or o.data.uv_layers.new(name=UV2)
        o.data.uv_layers.active = layer  # bake + unwrap target; render UV stays UVMap
        o["lightmap"] = group
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    margin = 4.0 / size  # about 4 px between islands
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=margin, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")
    for o in objs:
        o.data.uv_layers.active = o.data.uv_layers["UVMap"]
        o.data.uv_layers["UVMap"].active_render = True
        o.select_set(False)
    return objs
