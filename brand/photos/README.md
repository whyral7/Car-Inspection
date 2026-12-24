# Brand photographs

`wall-phone.jpg`, `wall-wide.jpg` and `wall-detail.jpg` are the masters: a white Skoda Octavia by a limewashed wall with the Treadmark tick painted on it. `node brand/scripts/build-photos.mjs` makes the small web files in `public/photos`. The sample report's car photos (`public/sample/*.webp`) are the same car and place, one for each of the 20 angles.

They are ray-traced in Blender, not photographs, so never caption them as a real inspection. `render/` holds the scripts (`pip install bpy==5.3.1`). Copy them into one folder with the light, a licensed font named `plate.ttf`, and `cluster.png` and `mural.png` (made by `cluster.py` and `mural.mjs`), then:

1. `python3 build.py <unzipped model folder>` shuts the doors, mirrors the car to right-hand drive, takes the badges off, fits Indian number plates and writes `octavia.blend`.
2. `bash shots.sh front_left engine boot phone ...` renders each picture (cameras are listed there).
3. `node brand/photos/render/samples.mjs <folder>` adds the sample report's two marks and writes `public/sample`.

- Car: "Škoda Octavia (2024)" by geyges, https://sketchfab.com/3d-models/skoda-octavia-2024-4ee0fe652bd44bfdb9f79a7af39cc938, under the Sketchfab Standard licence (commercial use allowed). Keep the model file out of this repository. The uploader shares many different vehicles, so ask them to confirm it is their own work before a large launch.
- The engine bay, boot, spare wheel well and chassis plate are not in the model: `x_bay.py`, `x_boot.py` and `x_plate.py` build them from simple parts. They look plausible; they are not the real Octavia's layout.
- Light: `san_giuseppe_bridge_2k.hdr` from the three.js examples.
- The number plate MH 12 AB 1234 and everything on the chassis plate are invented. The instrument screen shows the sample report's 48,250 km: change both together.
