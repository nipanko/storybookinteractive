"""Render a clay view of an ELEMENTZ room (Workbench: one grey material, cavity and outlines), the
"how we build it" picture for the studio section. Headless, never saves the .blend.
    blender.exe -b <room.blend> -P render_clay.py -- <out.png> <CAMERA> [width] [height]
"""
import sys
from pathlib import Path
import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
out, cam_name = Path(argv[0]), argv[1]
w = int(argv[2]) if len(argv) > 2 else 1920
h = int(argv[3]) if len(argv) > 3 else 1080
scene = bpy.context.scene
try:
    scene.render.engine = "BLENDER_WORKBENCH"
except TypeError as e:
    print("engines:", e); raise
sh = scene.display.shading
sh.light = "STUDIO"
sh.color_type = "SINGLE"
sh.single_color = (0.80, 0.78, 0.74)
sh.show_cavity = True
sh.cavity_type = "BOTH"
sh.show_object_outline = True
sh.object_outline_color = (0.06, 0.06, 0.16)
sh.show_shadows = True
sh.shadow_intensity = 0.35
sh.background_type = "VIEWPORT"
sh.background_color = (0.043, 0.043, 0.141)
scene.display.render_aa = "16"
r = scene.render
r.film_transparent = False
r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
r.image_settings.file_format = "PNG"
cam = bpy.data.objects.get(cam_name)
if not cam or cam.type != "CAMERA":
    raise SystemExit(f"NO CAMERA {cam_name}")
scene.camera = cam
r.filepath = str(out)
bpy.ops.render.render(write_still=True)
print("RENDERED", out)
# never saved: the room's .blend stays as the 3D studio left it
