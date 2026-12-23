# ROOMS, round two: notes
Own overlay of the game: r2_rooms/web (links to the real web folder, my four files are copies); `python3 link.py` adds links for new files.
Serve: `cd r2_rooms/web && python3 -m http.server 8141`. Pictures: `bash see.sh out.jpg <cols> <w> "at=bar&hour=0.4" w h name:x,y,z,tx,ty,tz,fov ...`
Build: `cd art && ROOMS_WEB=$W/web ROOMS_RAW=$W/raw.npz bash ../../slot.sh ../../blend/bin/python resto_in.py quick` (quick = coarse light; without = fine;
`light` = shapes did not move, take the light of last time).
Parts: resto_in_kit (kit), resto_in_tex (sheet), resto_in_cast (statues, dishes), resto_in (rooms), resto_in_light (light + writing down).
A small thing (u_*, chair, plate) may reach at most 1 m each way from its own middle; a room thing 16 m.
