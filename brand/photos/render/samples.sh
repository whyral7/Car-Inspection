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
odometer) r $1 '"cam":[-0.3,0.33,0.93],"at":[-0.95,0.33,0.78],"lens":40,"focus":0.5,"f":11,"exp":2.8,"shadow":0';;
tyre_fl) r $1 '"cam":[-2.15,-1.25,0.42],"at":[-1.08,-0.62,0.27],"lens":45,"focus":1.15,"f":5.6';;
dashboard) r $1 '"cam":[0.02,-0.02,1.02],"at":[-0.95,0.08,0.72],"lens":19,"focus":0.8,"f":11,"exp":2.4,"shadow":0';;
front_seats) r $1 '"cam":[-0.52,0.0,1.06],"at":[0.35,0,0.66],"lens":17,"focus":0.8,"f":11,"exp":2.4,"shadow":0';;
rear_seats) r $1 '"cam":[0.3,0.0,1.1],"at":[1.1,0,0.62],"lens":17,"focus":0.7,"f":11,"exp":2.2,"shadow":0';;
tyre_fr) r $1 '"turn":1,"az":-55,"cam":[2.15,-1.25,0.42],"at":[1.08,-0.62,0.27],"lens":45,"focus":1.15,"f":5.6';;
tyre_rl) r $1 '"az":-55,"cam":[2.15,-1.25,0.42],"at":[1.08,-0.62,0.27],"lens":45,"focus":1.15,"f":5.6';;
tyre_rr) r $1 '"turn":1,"cam":[-2.15,-1.25,0.42],"at":[-1.08,-0.62,0.27],"lens":45,"focus":1.15,"f":5.6';;
esac; }
for k in "$@"; do one $k; done
