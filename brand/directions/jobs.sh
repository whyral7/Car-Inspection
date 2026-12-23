# jobs.sh scale spp
H='"cam":[-6.2,-6.6,1.3],"at":[0.05,0.1,1.36],"lens":76'
R='"cam":[6.4,-6.4,1.45],"at":[0.1,0,0.82],"lens":78,"az":-55'
F='"cam":[-8.2,-3.6,1.15],"at":[-0.1,0.0,0.8],"lens":92'
P=$1; w(){ echo $(( $1*P/100 )); }
run(){ bv/bin/python scene.py "{$2,\"wall\":\"$3\",\"w\":$(w $4),\"h\":$(w $5),\"spp\":$SPP,\"out\":\"$1.png\"}" 2>&1 | grep -E 'Error|line' ; }
SPP=$2; shift 2
for k in ${@:-a_hero b_hero c_hero a_rep b_rep c_rep}; do case $k in a_*) W='#1f4437';; b_*) W='#2c3a4f';; c_*) W='#ddd6c9';; esac; case $k in *_hero) run $k "$H" $W 900 1500;; a_rep|b_rep) run $k "$R" $W 1200 860;; *) run $k "$F" $W 1200 860;; esac; done
