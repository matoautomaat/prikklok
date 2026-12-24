"""WOLKENTUIN - everybody in the restaurant: how tall, how built, which skin. Shared by body, clothes and heads. Nobody has a name here.
size: the rest pose of rig.py (1.56 m to the crown, 1.62 with hair) times this. head: the head of rig.py times this, before size: who is
tall has a smaller head for that body, a child a bigger one. skin: the colour of face, neck, hands and legs. neck: half its width in the rest pose."""
#            cm, build, skin,      neck
_L = dict(
    g02=(175, 'f', '#F6CBA6', .038), g03=(162, 'f', '#FBD9BC', .037), g04=(188, 'm', '#B5794E', .052), g05=(157, 'f', '#F4BE95', .038), g07=(171, 'm', '#EFBE98', .046),
    g08=(112, 'k', '#FBD0AC', .036), g09=(177, 'm', '#F8CFAE', .045), g10=(185, 'm', '#F6C6A0', .049), g11=(192, 'm', '#8E5636', .050), g12=(168, 'f', '#9A5F3C', .038),
    g13=(173, 'f', '#C08352', .038), g14=(160, 'f', '#FBD6B8', .038), g15=(179, 'f', '#F2C09A', .037), g16=(170, 'f', '#F0BC92', .037), g17=(155, 'f', '#F3BE93', .037),
    g18=(195, 'm', '#EDB88F', .046), g19=(174, 'm', '#DDA377', .046), s1=(166, 'f', '#F6CBA6', .037), s2=(178, 'm', '#F2C39C', .047), s3=(174, 'm', '#F3C09A', .055),
    s4=(180, 'm', '#EDB88F', .046), s5=(170, 'f', '#F8D2B2', .037), s6=(163, 'f', '#EFC29C', .038), s7=(181, 'm', '#E8B68E', .046))
WHO = {k: dict(cm=c, build=b, skin=s, neck=n, size=round(c / 162, 4), head=round((c / 162) ** -.45, 4)) for k, (c, b, s, n) in _L.items()}
IDS = list(WHO)
# the sheet: 2048 x 2048, three columns of eight people, 680 x 256 each: first the head (296 x 256), then the clothes (384 x 256)
SHEET, SLOT, HEAD_W = 2048, (680, 256), 296
def slot(i): return (i % 3) * 680, (i // 3) * 256
def head_cell(who): x, y = slot(IDS.index(who)); return x, y, 296, 256
def body_cell(who): x, y = slot(IDS.index(who)); return x + 296, y, 384, 256
