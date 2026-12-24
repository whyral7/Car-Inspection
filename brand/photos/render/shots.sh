B='"wall":"#ddd6c9","mural":"mural.png"'
r(){ bv/bin/python scene.py "{$B,$2,\"out\":\"g_$1.png\"}" 2>&1 | grep -E 'Error|line'; echo $1 $(date +%T); }
r phone '"mdx":0.85,"mdz":-0.38,"cam":[-6.2,-6.6,1.3],"at":[0.05,0.1,1.36],"lens":76,"w":960,"h":1600,"spp":32'
r wide '"mdx":0.45,"mdz":-0.1,"cam":[-6.0,-8.6,1.45],"at":[-1.8,0.1,1.75],"lens":44,"w":1920,"h":1067,"spp":28'
r detail '"cam":[-3.6,-2.9,0.95],"at":[-0.75,0.3,0.86],"lens":50,"f":2.4,"w":1200,"h":900,"spp":32'
SP=20 bash samples.sh front front_left left rear_left rear rear_right right front_right tyre_fl tyre_fr tyre_rl tyre_rr dashboard front_seats rear_seats
