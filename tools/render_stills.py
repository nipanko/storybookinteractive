"""Render website stills from the ELEMENTZ rooms in 3D Creation, headless, without saving the .blend.

    blender.exe -b <room.blend> -P render_stills.py -- <out_dir> <CAM_a,CAM_b|all> [width] [height] [samples]

Uses the scene's own lights, camera lenses, AgX look and compositor grade, so the stills match the game rooms.
Output: <out_dir>/<blend stem>__<camera>.png
"""
import sys, time
from pathlib import Path
import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
out, cams = Path(argv[0]), argv[1]
w = int(argv[2]) if len(argv) > 2 else 1920
h = int(argv[3]) if len(argv) > 3 else 1080
samples = int(argv[4]) if len(argv) > 4 else 64

scene = bpy.context.scene
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
r.image_settings.file_format = "PNG"
if hasattr(scene.eevee, "taa_render_samples"):
    scene.eevee.taa_render_samples = samples
out.mkdir(parents=True, exist_ok=True)
stem = Path(bpy.data.filepath).stem
names = [o.name for o in scene.objects if o.type == "CAMERA"] if cams == "all" else cams.split(",")
for name in names:
    cam = bpy.data.objects.get(name)
    if not cam or cam.type != "CAMERA":
        print("NO CAMERA", name); continue
    scene.camera = cam
    r.filepath = str(out / f"{stem}__{name}.png")
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED {name} in {time.time() - t:.1f}s -> {r.filepath}")
# never saved: the room's .blend stays as the 3D studio left it
