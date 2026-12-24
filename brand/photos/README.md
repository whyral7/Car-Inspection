# Brand photographs

Two kinds of picture, never passed off as each other:

- **Real photos** of one owner's white Skoda Octavia (2017 to 2020 facelift), used with their permission: the sample report (`public/sample`), the 20-photo grid and the report card on the landing page (`detail.jpg`). The number plate is replaced with a TREADMARK plate, and other plates, address signs and location data are taken out. The originals are not in this repository; keep it that way.
- **3D renders** of the same car: the landing hero and login page (`wall-phone.jpg`, `wall-wide.jpg`, `wall-detail.jpg`), the example shown for each angle while taking photos (`public/guide`), and the four sample angles not photographed yet: engine bay, chassis plate, boot and spare tyre. Ray-traced in Blender, so never caption them as a real inspection.

`node brand/scripts/build-photos.mjs` makes the small web files in `public/photos` and `public/sample/small`. To replace a render with a real photo, save it over `public/sample/<angle>.webp`, take that angle out of `NOT_SHOT` in `render/guide.mjs`, change the sample banner in `lib/strings.ts` and `lib/strings.hi.ts`, and run the script.

## Before Treadmark charges anyone

**Two of the models used here do not allow commercial use.** The nose, tail and body come from them, so clear the rights with their author or swap the pictures before taking payments.

The street mural behind some of the real photos is an artist's work: get permission, or use photos without it, before advertising with them.

| Model | Author | Licence | Used for |
| --- | --- | --- | --- |
| [2014 Skoda Octavia](https://sketchfab.com/3d-models/2014-skoda-octavia-2569b00bd4424316a9c4b7965056213a) | BloxBloger | CC BY-NC 4.0, **no commercial use** | Body, doors, glass, boot lid |
| [2017 Skoda Octavia Combi](https://sketchfab.com/3d-models/2017-skoda-octavia-combi-2dbd7963c22240bebf7cb12e77da7f30) | BloxBloger | CC BY-NC 4.0, **no commercial use** | Nose, bumpers, lamps, wheel badge |
| [2019 Skoda Octavia TSI 280](https://sketchfab.com/3d-models/2019-skoda-octavia-tsi-280-a9be7fdcc7e645489db7a34fb6e1c3d0) | 007 | CC BY 4.0, credit the author | Cabin |
| [Škoda Octavia (2024)](https://sketchfab.com/3d-models/skoda-octavia-2024-4ee0fe652bd44bfdb9f79a7af39cc938) | geyges | Sketchfab Standard | Tyres, brakes, arch liners |

All four were cut up, reshaped, joined and repainted. The rims, mudflaps, boot lip, plates, rear screen, radio, climate panel, dials and seat stitching are our own. Skoda's name and badge are its trademarks: the pictures show a car, they must never suggest Skoda is behind Treadmark.

Keep the model files out of this repository.

## Making them again

`render/` holds the scripts (`pip install bpy==5.3.1 scipy opencv-python-headless pillow`). In a work folder put `render/*` at the top, `render/car/*` in `mk3/`, the light in `hdri/`, a licensed plate font as `cars/plate.ttf`, `mural.png` from `mural.mjs`, and the unzipped models where the `*_in.py` scripts look for them.

1. `node mk3/art/art.mjs` draws the dials, radio and lamp artwork.
2. Import and line up the models (`combi_in.py`, `tsi_in.py`, `y14_a.py`, `y14_b.py`, `warp.py`, `archp.py`, `tailpairs.py`), then `join3.py` joins the body, `cabin2.py` builds the cabin and `ext.py` finishes the outside. The last one writes the car: save it as `octavia.blend`.
3. `bash shots.sh front_left engine boot phone ...` renders each picture (cameras are listed there).
4. `node brand/photos/render/guide.mjs <folder>` writes `public/guide` and the four sample angles.

- The engine bay, boot, spare wheel well and chassis plate are not in the models: `x_bay.py`, `x_boot.py` and `x_plate.py` build them from simple parts. They look plausible; they are not the real Octavia's layout.
- Light: `san_giuseppe_bridge_2k.hdr` from the three.js examples.
- The number plates read TREADMARK in place of a number. Everything on the chassis plate is invented. The sample report's 1,08,513 km is what the real dials photo shows: change both together.
