// The plan of the big lands as data: docs/world/map.mjs draws it and works out how long every road takes. A sketch to build from: the builder of a
// land may move things, as long as the measures in PLAN.md hold. x east, z south, metres. moved: [what, old middle, new middle]: a whole old
// piece goes along with everything on it, so its homes, finds and giant keep their ids and stand the same to each other.
export const RUN = 7;
export const LANDS = {
  skerry: {
    name: 'Ebbstone Coast', size: 3, old: { hx: 75, hz: 55 },
    extra: [[-185, 113, 28], [-167, 117, 19], [-204, 115, 18], [-185, 127, 22], [-169, 129, 16], [-201, 129, 16]],
    regions: [
      ['Wharf and dunes', 0, 118, 62, '#e3cf95', 'warm sand, sea grass; ropes and gulls'], ['Coral Beach', -178, 92, 46, '#f3e2b4', 'white sand, palms; music, surf'],
      ['Basalt Field', -72, 18, 62, '#8d93a3', 'grey columns, echo, blue shade'], ['Rime Flats', -150, -82, 56, '#cfe4ee', 'pale ice sand, thin mist, cranes'],
      ['Sleeping Shore', 112, -92, 62, '#a9a68c', 'the empty sea bed; a slow breath'], ['Tide Pools', 142, 48, 60, '#7fc4bd', 'green water, crabs, drip and splash']],
    passes: [['Whale Rib Gate', -98, 96, 'ribs as an arch'], ['The Comb', -122, -28, 'gorge between columns'], ['Ebb Road', -20, -108, 'tide flat, open 24 h, planks when wet'], ['Slipway', 82, 112, 'sunken road between dunes'], ['Kelp Stair', 158, -22, 'steps under hanging kelp']],
    ridges: [[[-60, 128], [-92, 116], [-112, 128]], [[-150, 52], [-190, 28], [-212, 8]], [[-128, 10], [-168, -14], [-196, -30]], [[-28, -50], [12, -66], [44, -48]], [[46, 74], [60, 34], [48, -6]], [[86, -14], [118, -28], [138, -20]], [[182, -34], [204, -20]]],
    water: [[158, 62, 16], [128, 36, 12], [116, 74, 11], [172, 26, 10], [-40, -128, 18], [-4, -132, 20], [36, -128, 20], [78, -140, 14]],
    mark: ['The Ebb Light', 6, -28, 'a cracked beacon on a basalt needle, 46 m'],
    mains: { arrival: [0, 148], beach: [-172, 92], rime: [-150, -88], Skerrok: [112, -82] },
    roads: [
      ['arrival', 'beach', [[0, 148], [4, 122], [-16, 102], [-42, 88], [-26, 54], [-58, 48], [-84, 62], [-98, 92], [-122, 104], [-138, 88], [-150, 72], [-172, 92]]],
      ['beach', 'rime', [[-172, 92], [-140, 66], [-112, 52], [-94, 26], [-60, 20], [-66, -14], [-98, -22], [-122, -28], [-138, -50], [-172, -62], [-150, -88]]],
      ['rime', 'Skerrok', [[-150, -88], [-118, -104], [-96, -74], [-66, -82], [-46, -110], [-20, -108], [8, -96], [34, -110], [58, -94], [74, -60], [112, -82]]],
      ['arrival', 'Skerrok', [[0, 148], [26, 128], [54, 116], [82, 112], [104, 98], [98, 58], [124, 54], [146, 76], [172, 48], [146, 20], [156, -6], [158, -22], [172, -52], [146, -66], [112, -82]]]],
    small: [[-22, 112, 'cave'], [-46, 74, 'gulls'], [-66, 60, 'wreck'], [-130, 98, 'view'], [-106, 40, 'organ'], [-52, 4, 'chest'], [-84, -20, 'cave'], [-140, -40, 'cranes'], [-186, -74, 'ice'], [-112, -104, 'tracks'], [-66, -96, 'bell buoy'], [-10, -92, 'wreck'], [32, -94, 'chest'], [66, -78, 'view'], [40, 124, 'nest'], [92, 84, 'crabs'], [118, 66, 'puzzle'], [160, 82, 'cave'], [184, 44, 'view'], [140, 4, 'kelp'], [176, -70, 'bones']],
    moved: [['wharf', [0, 40], [0, 148]], ['Coral Beach', [-60, 52], [-185, 110]], ['Rime Flats', [-46, -26], [-150, -82]], ['Skerrok', [6, -23], [112, -92]], ['pools', [30, 14], [142, 48]], ['basalt', [-33, 8], [-72, 18]]] },
  bellwater: {
    name: 'Bellwater Reach', size: 3, old: { hx: 75, hz: 55 }, extra: [], rock: [150, 166, 22],
    regions: [
      ['Wharf Meadows', -8, 116, 60, '#cfd98c', 'long gold grass, larks, small bells'], ['Reed Marsh', -168, 34, 56, '#8fae8a', 'reeds, green mist, frogs'],
      ['Bell Terraces', -66, -104, 64, '#e7d2a2', 'pale stone steps, wind bells'], ['River Gorge', 34, -8, 48, '#7fb0c0', 'spray, blue rock, thunder of water'],
      ['Maple Grove', 160, -48, 62, '#d98d55', 'red leaves, low sun, drums far off'], ['Spire Bay', 142, 112, 48, '#b9c9e6', 'cool light, one high tone']],
    passes: [['Heron Causeway', -104, 78, 'planks through reeds'], ['Hundred Steps', -134, -44, 'stair cut in the cliff'], ['Ringers\' Bridge', 40, -62, 'hanging bridge over the falls'], ['Leaf Gate', 168, 28, 'two old maples grown together']],
    ridges: [[[-78, 100], [-96, 112], [-130, 100]], [[-150, -20], [-190, -34], [-208, -20]], [[-112, 6], [-86, -30], [-104, -62]], [[-58, -40], [-34, -56], [-20, -78]], [[84, 20], [112, 34], [132, 12]], [[70, -112], [104, -120], [126, -104]], [[94, 74], [120, 72], [186, 66]]],
    water: [[30, -140, 14], [34, -112, 12], [36, -84, 12], [34, -56, 13], [30, -28, 13], [36, 0, 14], [46, 28, 14], [56, 56, 14], [64, 84, 15], [70, 112, 16], [74, 138, 16], [-178, 48, 22], [-150, 60, 14], [-192, 12, 14]],
    mark: ['The Old Ringer', 6, -40, 'a leaning bell tower on the gorge rock, 48 m'],
    mains: { arrival: [0, 148], Croaker: [-172, 30], Bellhart: [-66, -112], Plough: [164, -56], princess: [150, 150] },
    roads: [
      ['arrival', 'Croaker', [[0, 148], [-6, 120], [-34, 104], [-54, 78], [-40, 50], [-66, 42], [-84, 66], [-104, 78], [-128, 74], [-140, 46], [-126, 20], [-150, 12], [-172, 30]]],
      ['Croaker', 'Bellhart', [[-172, 30], [-154, 0], [-128, -8], [-122, -34], [-134, -44], [-162, -58], [-168, -84], [-138, -92], [-124, -118], [-100, -132], [-84, -108], [-98, -88], [-66, -76], [-66, -112]]],
      ['Bellhart', 'Plough', [[-66, -112], [-36, -124], [-14, -108], [-6, -76], [14, -62], [40, -62], [66, -62], [84, -84], [66, -100], [92, -100], [118, -84], [106, -52], [132, -36], [164, -56]]],
      ['Plough', 'princess', [[164, -56], [192, -36], [186, -6], [158, -6], [146, 14], [168, 28], [196, 36], [200, 62], [186, 84], [160, 92], [132, 84], [112, 100], [120, 122], [150, 124], [150, 150]]],
      ['arrival', 'Plough', [[0, 148], [16, 116], [2, 90], [18, 62], [2, 36], [10, 4], [-8, -20], [14, -62], [40, -62], [66, -62], [84, -40], [112, -26], [132, -36], [164, -56]]]],
    small: [[-20, 96, 'hives'], [-58, 58, 'mill'], [-76, 54, 'chest'], [-116, 84, 'herons'], [-134, 58, 'puzzle'], [-190, 40, 'boat'], [-146, -10, 'cave'], [-164, -72, 'view'], [-132, -108, 'foundry'], [-96, -124, 'bells'], [-52, -88, 'chest'], [-24, -116, 'goats'], [0, -86, 'view'], [52, -72, 'falls cave'], [78, -94, 'swing'], [112, -70, 'boars'], [140, -30, 'drum'], [196, -20, 'view'], [152, 6, 'shrine'], [190, 52, 'owls'], [166, 96, 'tide door'], [118, 110, 'echo'], [10, 74, 'ferry']],
    moved: [['wharf', [0, 40], [0, 148]], ['Croaker marsh', [-37, 1.5], [-168, 34]], ['Bellhart bells', [-22, -27], [-66, -112]], ['Plough grove', [43.5, 8.6], [164, -56]], ['bridge and river', [4, 5], [40, -62]], ['spire', [30, 92], [150, 166]]] },
};
export const long = pts => { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l; };
export const blobs = L => [[0, 0, 54], [-22, 0, 50], [22, 0, 50], [-41, 0, 35], [41, 0, 35]].map(b => b.map(v => v * L.size)).concat(L.extra);
