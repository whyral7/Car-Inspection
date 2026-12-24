# Brand photographs

`wall-phone.jpg`, `wall-wide.jpg` and `wall-detail.jpg` are the masters: a white Maruti 800 by a limewashed wall with the Treadmark tick painted on it. `node brand/scripts/build-photos.mjs` makes the small web files in `public/photos`. The sample report's car photos (`public/sample/*.webp`) are the same car and place, one for each of the 20 angles.

They are ray-traced in Blender, not photographs, so never caption them as a real inspection. `render/` holds the scripts (`pip install bpy==5.3.1`): `strip2.py` trims the car model and takes its badges off, `imp.py` makes the .blend, `mural.mjs` draws the painting from `lib/brand/artwork.ts`, `scene.py` renders, `shots.sh` lists the cameras. For the engine bay, chassis plate, odometer, boot and spare, `strip3.py` keeps the engine and opens the lids (`python3 strip3.py Bonnet,Tailgate cars/m800f.glb`, then `imp.py` on that file, saved as `carf.blend`); `x_plate.py`, `x_odo.py` and `x_spare.py` add the plate, the odometer reading and the spare wheel. Run them in one folder with the model and the HDR beside them.

- Car: Maruti 800 model by azaanO9, https://github.com/azaanO9/maruti-800-studio (v0.6.0). Its README says "Anyone may download and use the project"; there is no formal licence file, so get it in writing or use a real photograph before a large launch.
- Light: `san_giuseppe_bridge_2k.hdr` from the three.js examples.
- The number plate MH 12 AB 1234 and everything on the chassis plate are invented. The odometer shows the sample report's 48,250 km: change both together.
