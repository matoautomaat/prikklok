# run.sh <tag> "<query>" "js1@@js2..."   pictures shots/<tag>_0.png ... and a sheet <tag>.jpg
cd "$(dirname "$0")"; n=$(python3 -c "import sys; print(len(sys.argv[1].split('@@')))" "$3"); f=$(seq -s, -f "$1_%g.png" 0 $n); rm -f shots/$1_*.png
PORT=8151 DPR=${DPR:-2} TIER=${TIER:-medium} WAIT=${WAIT:-900} timeout ${T:-110} bash ../slot.sh node shot.cjs "$2" "$f" "$3" ${W:-390} ${H:-844}; ../blend/bin/python sheet.py shots/$1.jpg ${SH:-900} $(ls shots/$1_*.png | sort -V)
