"""Make the site's pictures: WebP at a few widths from the 3D renders and the app screenshots.

    python tools/build_images.py            (run from the website folder)

Sources stay in _src/ (not deployed). Output: assets/img/<name>-<width>.webp, plus <name>.jpg
for the share cards. Re-run after changing a source; it overwrites.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
R, S = ROOT / "_src/renders", ROOT / "_src/storypalace-shots"
OUT = ROOT / "assets/img"

# name: (source, widths, optional crop box as fractions l,t,r,b)
PICS = {
    "study-desk": (R / "KidsStudyRoom__CAM_Close_Desk.png", (640, 960, 1280, 1920)),
    "study-room": (R / "KidsStudyRoom__CAM_Main_DeskAndBoard.png", (640, 960, 1280, 1920)),
    "lab": (R / "ChemistryLab__CAM_Main_Lab.png", (640, 960, 1280, 1920)),
    "lab-board": (R / "ChemistryLab__CAM_Board_View.png", (640, 960, 1280, 1920)),
    "bowood-experiment": (R / "Bowood1774__CAM_Experiment.png", (640, 960, 1280, 1920)),
    "bowood-priestley": (R / "Bowood1774__CAM_Priestley.png", (640, 960, 1280, 1920)),
    "bowood-window": (R / "Bowood1774__CAM_Window.png", (640, 960, 1280, 1920)),
    "edinburgh-experiment": (R / "Edinburgh1772__CAM_Experiment.png", (640, 960, 1280, 1920)),
    "edinburgh-table": (R / "Edinburgh1772__CAM_Table.png", (640, 960, 1280, 1920)),
    "bowood-table": (R / "Bowood1774__CAM_Table.png", (640, 960, 1280, 1920)),
    "paris-table": (R / "Paris1886__CAM_Table.png", (640, 960, 1280, 1920)),
    "edinburgh-entrance": (R / "Edinburgh1772__CAM_Entrance.png", (640, 960, 1280, 1920)),
    "edinburgh-furnace": (R / "Edinburgh1772__CAM_Furnace_Windows.png", (640, 960, 1280, 1920)),
    "edinburgh-rutherford": (R / "Edinburgh1772__CAM_Rutherford.png", (640, 960, 1280, 1920)),
    "paris-experiment": (R / "Paris1886__CAM_Experiment.png", (640, 960, 1280, 1920)),
    "paris-battery": (R / "Paris1886__CAM_Battery.png", (640, 960, 1280, 1920)),
    "paris-moissan": (R / "Paris1886__CAM_Moissan.png", (640, 960, 1280, 1920)),
    "carbon-clearing": (R / "CarbonMine__CAM_Clearing.png", (640, 960, 1280, 1920)),
    "carbon-tunnel": (R / "CarbonMine__CAM_Tunnel.png", (640, 960, 1280, 1920)),
    "carbon-lens": (R / "CarbonMine__CAM_LensAndDiamond.png", (640, 960, 1280, 1920)),
    "bowood-clay": (R / "clay__Bowood1774__CAM_Library.png", (640, 960, 1280, 1920)),
    "sp-home": (S / "01_home.png", (640, 960, 1440)),
    "sp-editor": (S / "03_editor_selected.png", (640, 960, 1440)),
    "sp-walk": (S / "06_run_mid.png", (640, 960, 1440)),
    "sp-score": (S / "11_test_done.png", (640, 960, 1440)),
    "sp-reveal": (S / "10_test_revealed.png", (640, 960, 1440)),
    "sp-map": (S / "map_1.png", (640, 815)),
    "sp-3d": (S / "12_run_3d.png", (640, 960, 1440)),
    "sp-rooms": (S / "14_room_picker.png", (640, 960, 1440)),
    "sp-pictures": (S / "15_picture_picker.png", (640, 960, 1440)),
}


def find(p: Path) -> Path:
    if p.exists():
        return p
    hits = sorted(p.parent.glob(p.name.split("_")[0] + "_*.png"))  # screenshots are numbered: 03_*.png
    if not hits:
        raise FileNotFoundError(p)
    return hits[0]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for name, (src, widths, *crop) in PICS.items():
        im = Image.open(find(src)).convert("RGB")
        if crop:
            l, t, r, b = crop[0]
            im = im.crop((int(l * im.width), int(t * im.height), int(r * im.width), int(b * im.height)))
        for w in widths:
            w = min(w, im.width)
            out = OUT / f"{name}-{w}.webp"
            im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(out, "WEBP", quality=80, method=6)
            total += out.stat().st_size
        print(f"{name}: {im.width}x{im.height} -> {', '.join(str(min(w, im.width)) for w in widths)}")
    print(f"total {total / 1e6:.1f} MB in {OUT}")


if __name__ == "__main__":
    main()
