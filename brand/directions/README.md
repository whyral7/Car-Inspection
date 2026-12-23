# Brand directions to choose from

Three looks on the same screens: `direction-A-racing-green.jpg`, `direction-B-slate-blue.jpg`, `direction-C-limewash.jpg`. Nothing here is used by the app yet.

The photos are ray-traced in Blender (`pip install bpy==5.3.1`): `strip2.py` trims the car model and removes its badges, `imp.py` makes the .blend, `scene.py` and `jobs.sh` render, `board.py` lays out the screens. Paths in the scripts point at a scratch folder.

- Car: Maruti 800 model by azaanO9, https://github.com/azaanO9/maruti-800-studio (release v0.6.0). Its README says "Anyone may download and use the project"; there is no formal licence file.
- Light: `san_giuseppe_bridge_2k.hdr` from the three.js examples.
- The number plate MH 12 AB 1234 is a placeholder.
