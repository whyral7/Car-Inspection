# Step 3: bash shots.sh <angle or phone|wide|detail> ... Writes s_<angle>.png and g_<shot>.png
B='"blend":"octavia.blend","wall":"#ddd6c9","mural":"mural.png","plates":[],"paint":"#dfdedb","valance":0,"hide":"^Hatch_trim"'; SP=${SP:-26}; W=${W:-800}; H=$((W*3/4))
r(){ python3 scene.py "{$B,$2,\"w\":$W,\"h\":$H,\"spp\":$SP,\"out\":\"s_$1.png\"}" > $1.log 2>&1; echo "$1 $(date +%T)"; }
g(){ python3 scene.py "{$B,$2,\"out\":\"g_$1.png\"}" > $1.log 2>&1; echo "$1 $(date +%T)"; }
IN='"hide":"zzz","shadow":0,"f":11,"extra":"x_cabin.py"'; BT='"az":-30,"hide":"^Shelf|^Boot_","extra":"x_boot.py","f":8'
one(){ case $1 in
front) r $1 '"cam":[-8.3,-0.4,1.3],"at":[0,0,0.72],"lens":62,"az":-150';;
front_left) r $1 '"cam":[-6.3,-5.5,1.45],"at":[0,0,0.7],"lens":55';;
left) r $1 '"cam":[0,-8.7,1.4],"at":[0,0,0.74],"lens":56,"az":-120';;
rear_left) r $1 '"cam":[6.3,-5.5,1.45],"at":[0,0,0.7],"lens":55,"az":-55';;
rear) r $1 '"cam":[8.3,-0.4,1.3],"at":[0,0,0.72],"lens":62,"az":-30';;
rear_right) r $1 '"turn":1,"cam":[-6.3,-5.5,1.45],"at":[0,0,0.7],"lens":55';;
right) r $1 '"turn":1,"cam":[0,-8.7,1.4],"at":[0,0,0.74],"lens":56,"az":-120';;
front_right) r $1 '"turn":1,"cam":[6.3,-5.5,1.45],"at":[0,0,0.7],"lens":55,"az":-55';;
engine) r $1 '"cam":[-3.75,-0.25,2.05],"at":[-1.62,0,0.82],"lens":42,"focus":2.4,"f":8,"extra":"x_bay.py"';;
chassis) r $1 '"cam":[-1.87,-0.72,1.13],"at":[-1.665,-0.725,0.88],"lens":68,"focus":0.33,"f":16,"extra":"x_plate.py","px":-1.67,"py":-0.725,"pz":1.2,"hide":"^zz"';;
odometer) r $1 '"cam":[-0.40,0.35,1.035],"at":[-0.735,0.35,0.949],"lens":38,"focus":0.34,"exp":1.3,'"$IN";;
dashboard) r $1 '"cam":[0.25,-0.02,1.14],"at":[-0.75,0.08,0.84],"lens":18,"focus":0.8,"exp":0.95,'"$IN";;
front_seats) r $1 '"cam":[-0.42,0.0,1.17],"at":[0.6,0,0.75],"lens":17,"focus":0.8,"exp":0.95,'"$IN";;
rear_seats) r $1 '"cam":[0.22,0.0,1.2],"at":[1.0,0,0.72],"lens":17,"focus":0.7,"exp":0.95,'"$IN";;
boot) r $1 '"cam":[4.2,-0.3,1.75],"at":[1.75,0,0.78],"lens":40,"focus":2.5,'"$BT";;
spare) r $1 '"well":1,"cam":[3.35,-0.2,1.85],"at":[1.7,0,0.6],"lens":36,"focus":2,'"$BT";;
tyre_fl) r $1 '"cam":[-2.85,-1.55,0.48],"at":[-1.42,-0.8,0.33],"lens":45,"focus":1.5,"f":5.6';;
tyre_fr) r $1 '"turn":1,"az":-55,"cam":[2.85,-1.55,0.48],"at":[1.42,-0.8,0.33],"lens":45,"focus":1.5,"f":5.6';;
tyre_rl) r $1 '"az":-55,"cam":[2.68,-1.55,0.48],"at":[1.25,-0.8,0.33],"lens":45,"focus":1.5,"f":5.6';;
tyre_rr) r $1 '"turn":1,"cam":[-2.68,-1.55,0.48],"at":[-1.25,-0.8,0.33],"lens":45,"focus":1.5,"f":5.6';;
phone) g $1 '"mdx":0.5,"mdz":-0.2,"cam":[-6.6,-7.4,1.4],"at":[-0.05,0.1,1.55],"lens":63,"w":960,"h":1600,"spp":30';;
wide) g $1 '"mdx":0.35,"mdz":-0.1,"cam":[-6.8,-9.4,1.55],"at":[-2.3,0.1,1.85],"lens":38,"w":1920,"h":1067,"spp":26';;
detail) g $1 '"cam":[-4.7,-3.6,1.0],"at":[-1.2,0.0,0.86],"lens":46,"f":2.8,"w":1200,"h":900,"spp":30';;
esac; }
for k in "$@"; do one $k; done
