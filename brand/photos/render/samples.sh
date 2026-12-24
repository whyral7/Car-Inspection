B='"wall":"#ddd6c9","mural":"mural.png"'; SP=${SP:-26}; W=${W:-800}; H=$((W*3/4))
r(){ bv/bin/python scene.py "{$B,$2,\"w\":$W,\"h\":$H,\"spp\":$SP,\"out\":\"s_$1.png\"}" 2>&1 | grep -E 'Error|line'; }
one(){ case $1 in
front) r $1 '"cam":[-6.6,-0.35,1.25],"at":[0,0,0.72],"lens":62,"az":-150';;
front_left) r $1 '"cam":[-5.0,-4.4,1.4],"at":[0,0,0.7],"lens":55';;
left) r $1 '"cam":[0,-6.4,1.3],"at":[0,0,0.72],"lens":54,"az":-120';;
rear_left) r $1 '"cam":[5.0,-4.4,1.4],"at":[0,0,0.7],"lens":55,"az":-55';;
rear) r $1 '"cam":[6.6,-0.35,1.25],"at":[0,0,0.72],"lens":62,"az":-30';;
rear_right) r $1 '"turn":1,"cam":[-5.0,-4.4,1.4],"at":[0,0,0.7],"lens":55';;
right) r $1 '"turn":1,"cam":[0,-6.4,1.3],"at":[0,0,0.72],"lens":54,"az":-120';;
front_right) r $1 '"turn":1,"cam":[5.0,-4.4,1.4],"at":[0,0,0.7],"lens":55,"az":-55';;
tyre_fl) r $1 '"cam":[-2.15,-1.25,0.42],"at":[-1.08,-0.62,0.27],"lens":45,"focus":1.15,"f":5.6';;
dashboard) r $1 '"cam":[0.02,-0.02,1.02],"at":[-0.95,0.08,0.72],"lens":19,"focus":0.8,"f":11,"exp":2.4,"shadow":0';;
front_seats) r $1 '"cam":[-0.52,0.0,1.06],"at":[0.35,0,0.66],"lens":17,"focus":0.8,"f":11,"exp":2.4,"shadow":0';;
rear_seats) r $1 '"cam":[0.3,0.0,1.1],"at":[1.1,0,0.62],"lens":17,"focus":0.7,"f":11,"exp":2.2,"shadow":0';;
tyre_fr) r $1 '"turn":1,"az":-55,"cam":[2.15,-1.25,0.42],"at":[1.08,-0.62,0.27],"lens":45,"focus":1.15,"f":5.6';;
tyre_rl) r $1 '"az":-55,"cam":[2.15,-1.25,0.42],"at":[1.08,-0.62,0.27],"lens":45,"focus":1.15,"f":5.6';;
tyre_rr) r $1 '"turn":1,"cam":[-2.15,-1.25,0.42],"at":[-1.08,-0.62,0.27],"lens":45,"focus":1.15,"f":5.6';;
engine) r $1 '"blend":"carf.blend","cam":[-2.6,-0.2,1.75],"at":[-1.2,0,0.80],"lens":40,"focus":1.6,"f":8,"hide":"Rocker_relief"';;
chassis) r $1 '"blend":"carf.blend","cam":[-1.03,-0.47,1.12],"at":[-0.858,-0.462,0.91],"lens":58,"focus":0.27,"f":16,"extra":"x_plate.py","px":-0.858,"py":-0.462,"hide":"^Bonnet"';;
odometer) r $1 '"blend":"carf.blend","cam":[0.02,0.335,0.985],"at":[-0.34,0.330,0.893],"lens":66,"focus":0.37,"f":11,"exp":3.0,"shadow":0,"extra":"x_odo.py"';;
boot) r $1 '"blend":"carf.blend","cam":[3.0,-0.25,1.45],"at":[1.3,0,0.66],"lens":36,"focus":1.6,"f":8,"az":-30,"exp":0.35';;
spare) r $1 '"blend":"carf.blend","cam":[1.75,-0.12,1.62],"at":[1.25,0.0,0.56],"lens":36,"focus":1.0,"f":8,"az":-30,"exp":0.6,"extra":"x_spare.py","hide":"Parcel_shelf|^Tailgate|^Hatch_stay","wx":1.22,"wy":-0.13';;
esac; }
for k in "$@"; do one $k; done
