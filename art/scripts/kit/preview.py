"""Blender reference renders of a real room (brief §15 J): one Cycles frame from each
standpoint in content/world/stage.ts, lit by the bake lights, before the materials are
flattened to the baked atlas. Compared with the browser captures of the same views.

Standpoints are room-local glTF (+Z out of the window, yaw 0 looks out, positive yaw
toward +X); Blender window-local is (x, -z, y)."""

import math
import os
import re

import bpy
from mathutils import Vector


def standpoints(root, room):
    """Reads the room's standpoints from stage.ts (id, position, yaw, pitch)."""
    src = open(os.path.join(root, "content", "world", "stage.ts")).read()
    key = f'"{room}": {{' if f'"{room}": {{' in src else f"  {room}: {{"
    block = src[src.index(key):]
    block = block[: block.index("\n    ],")]
    pat = r'id: "([^"]+)", position: \[([^\]]+)\], yaw: (-?[\d.]+), pitch: (-?[\d.]+)'
    out = []
    for sid, pos, yaw, pitch in re.findall(pat, block):
        x, y, z = (float(v) for v in pos.split(","))
        out.append((sid, (x, -z, y), float(yaw), float(pitch)))
    return out


def render(root, room, out_dir, fov=55.0, samples=24, size=(960, 540)):
    os.makedirs(out_dir, exist_ok=True)
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle_y = math.radians(fov)
    cam_data.clip_start = 0.03
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 1.0
    keep = scene.cycles.samples
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    for sid, pos, yaw, pitch in standpoints(root, room):
        y, p = math.radians(yaw), math.radians(pitch)
        d = Vector((math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p)))
        cam.location = pos
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(out_dir, f"{room}-blender-{sid}.png")
        bpy.ops.render.render(write_still=True)
        print(f"preview: {scene.render.filepath}")
    scene.cycles.samples = keep
    scene.cycles.use_denoising = False
    bpy.data.objects.remove(cam, do_unlink=True)
