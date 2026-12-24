#!/bin/sh
# Renders every image of the niche set into ./out (about three and a half hours on four cores).
# Needs a Python with bpy, numpy and scikit-image:  PYTHON=/path/to/python ./all.sh
cd "$(dirname "$0")" || exit 1
P=${PYTHON:-python3}
[ -f out/molar.npz ] || $P tooth.py
$P niche.py 1600
$P objs.py 1040 40 cosmetic,implant,care,ortho,child,level1,level2,level3,smile,diastema,gum,denture,shade,wisdom,crown,canal,scaling
for a in 0 12 24 36; do $P turn.py 800 24 $a $((a + 12)); done
$P assembly.py 800 24 "range(48)"
for a in 0 16 32 48; do $P seq.py 800 24 "list(range($a,$a+16))" seq; done
