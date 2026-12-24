"""WOLKENTUIN - the eighteen people who play with you at the six temples of the home world. Invented, grown up, each dressed for the work they love.
Made with the wardrobe and the brushes of village.py (read that one first).
  python art/sky/trainers.py [who ...]    writes web/sky/assets/trainers.pack and trainers.webp, trainers_s.webp
Who they are: web/sky/echo/rules/temples.js; where they stand and how: web/sky/echo/temples.js. t11 = zone 1 (meadow), 1 the easy one; 2 the master, 3 the rare one."""
import sys, os
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import village as V
from village import dress, straps, frogs, bag, scarf, both_, w, m, hexa, mix, tones, DARKB, HAZEL, BLUE, BROWN
import body_list, head_who, cloth_who

GREEN = ['#234A30', '#4F8A5A', '#A8D2A0']
L = dict( # height in cm, build, skin, half the neck
    t11=(176, 'm', '#E8B088', .046), t12=(165, 'f', '#F3C49C', .037), t13=(155, 'f', '#F8D2B2', .037),
    t21=(170, 'm', '#F8CDAA', .044), t22=(182, 'm', '#A86E48', .050), t23=(168, 'f', '#F9DCC2', .036),
    t31=(174, 'm', '#EDB88F', .046), t32=(185, 'm', '#C58A5C', .051), t33=(169, 'f', '#8E5636', .037),
    t41=(173, 'm', '#F0BE94', .050), t42=(172, 'f', '#C68E62', .039), t43=(171, 'm', '#EFC29C', .045),
    t51=(183, 'm', '#74442C', .049), t52=(175, 'm', '#EAB68C', .047), t53=(166, 'f', '#FBDCC4', .037),
    t61=(168, 'm', '#F3C8A6', .045), t62=(170, 'f', '#F6D0AE', .036), t63=(187, 'm', '#E4B48E', .052))
WHO, IDS = body_list.WHO, body_list.IDS
WHO.clear(); WHO.update({k: dict(cm=c, build=b, skin=s, neck=n, size=round(c / 162, 4), head=round((c / 162) ** -.45, 4)) for k, (c, b, s, n) in L.items()}); IDS[:] = list(L)
FACE = dict(
    t11=m(style='messy', hair=tones('#6A4428', '#B08050'), iris=HAZEL, browt=4.8, eye=(.0465, 1.3490, .0262, .0156), jaw=1.04, point=.8),
    t12=w(style='bun', hair=tones('#2B211E', '#75605A'), browt=3.2, eye=(.0468, 1.3450, .0272, .0180), lips=('#CC6E62', .55), wing=.6),
    t13=w(style='bun', hair=tones('#D6D3D8', '#FFFFFF', .42), browc='#9A969C', browt=2.8, eye=(.0460, 1.3430, .0252, .0146), browtilt=.1, tilt=-.02, lips=('#D08A80', .45), blushk=.6, glasses='thin', frame='#B4854A', wing=.3),
    t21=m(style='messy', hair=tones('#B5602C', '#F2A868'), iris=GREEN, browc='#9A5230', browt=4.2, eye=(.0466, 1.3485, .0264, .0170), jaw=1.0, point=.9, blushk=.5),
    t22=m(style='curls', hair=tones('#2E211C', '#70503E'), beard=tones('#2E211C', '#6A4C3A'), beardc='#2A1C17', browt=6.2, iris=DARKB, jaw=1.12, eye=(.0465, 1.3485, .0256, .0142)),
    t23=w(style='straight', hair=tones('#2C2A4A', '#8C8AC0'), browt=3., iris=['#2A2A5A', '#6A6AB8', '#B8B8F0'], eye=(.0470, 1.3450, .0276, .0196), lips=('#B87090', .5), tilt=.10, silver=1),
    t31=m(style='bucket', hair=tones('#6A5A50', '#A8988A'), hatc='#8FA070', beard=tones('#7A6A60', '#B4A498'), beardc='#6A5A50', stache=1, browt=5.4, eye=(.0463, 1.3485, .0252, .0132), jaw=1.08),
    t32=m(style='short', hair=tones('#241C1A', '#645048'), browt=6., iris=DARKB, jaw=1.14, wide=1.01, eye=(.0465, 1.3490, .0256, .0140), nosew=1.15),
    t33=w(style='afro', fine=4, hair=tones('#3A2822', '#8A6450'), browt=3.8, nosew=1.2, iris=DARKB, eye=(.0470, 1.3458, .0276, .0192), lips=('#A8564A', .6), laugh=1, gold=1),
    t41=m(style='chef', hair=tones('#2E2422', '#6A5450'), hatc='#F6F1E6', stache=1, beard=tones('#2E2422', '#6A5450'), browt=5.8, wide=1.05, jaw=1.14, point=.3, cheek=.006, eye=(.0466, 1.3480, .0254, .0146), blushk=.5),
    t42=w(style='shortbob', hair=tones('#7A2E22', '#C86A4A'), browt=3.8, iris=BROWN, eye=(.0468, 1.3460, .0270, .0166), lips=('#A8483E', .6), tilt=.12, gold=1),
    t43=m(style='silver', hair=tones('#8E8782', '#E2DCD4', .38), beard=tones('#A8A09A', '#F0EBE4', .44), beardc='#B6AEA8', browc='#6E6A72', browt=5.8, old=1, iris=DARKB, eye=(.0462, 1.3478, .0246, .0130), jaw=1.04),
    t51=m(style='cap', hair=tones('#2A1D1A', '#6A4A3E'), hatc='#C8502E', browt=5.8, nosew=1.3, iris=DARKB, jaw=1.08, lips=('#8A4636', .5), eye=(.0465, 1.3488, .0258, .0146), mouthw=16.),
    t52=m(style='short', hair=tones('#4E4A50', '#A8A4AC', .30), beard=tones('#4E4A50', '#8E8A92'), browt=5.2, iris=HAZEL, jaw=1.08, eye=(.0463, 1.3485, .0252, .0134)),
    t53=w(style='waves', hair=tones('#D8B070', '#FFEEC8', .34), browc='#A8824E', iris=BLUE, browt=2.8, eye=(.0474, 1.3445, .0270, .0204), glasses='frame', frame='#5E86B0', lips=('#D8847A', .45), wing=.6),
    t61=m(style='messy', hair=tones('#A8A4B0', '#F0EEF6', .36), browc='#7A7682', iris=['#2E3A4E', '#6E86A8', '#C0D4EC'], browt=4.4, eye=(.0465, 1.3488, .0262, .0158), jaw=1.0, point=.9),
    t62=w(style='waves', hair=tones('#1E2430', '#5E7080'), part=.5, browt=3.2, iris=GREEN, eye=(.0468, 1.3455, .0274, .0176), tilt=.12, lips=('#B8504A', .6), silver=1),
    t63=m(style='cap', hair=tones('#6A4A34', '#A8805E'), hatc='#5A6496', beard=tones('#7A5638', '#B48A64'), beardc='#6A4A30', stache=1, browt=5.4, wide=1.03, jaw=1.14, point=.4, eye=(.0466, 1.3478, .0250, .0128), blushk=.55, tilt=-.04))
for i, (k, p) in enumerate(FACE.items()): # as in village.py
    e = p['eye']; p['eye'] = (e[0], e[1], e[2] * 1.03, e[3] * 1.08); b = WHO[k]; p.update(id=k, skin=b['skin'], neck=b['neck'] / b['head'], seed=511 + i * 7, mouth_y=(p['my'] - p['long'] * .55) * 1000); s = hexa(b['skin']); dark = sum(s) < 420
    p['shade'] = tuple(a * f for a, f in zip(s, (.80, .70, .68) if dark else (.90, .765, .72))); p['line'] = tuple(a * f for a, f in zip(s, (.42, .32, .32) if dark else (.56, .36, .32))); p['brows'] = p.get('browc') or mix(p['hair'][2], p['hair'][0], .45)
    if dark: p['blush'] = mix(b['skin'], '#C8452C', .5)
head_who.WHO.clear(); head_who.WHO.update(FACE)

ALL = dict(
    # the meadow: a herdsman in a woollen waistcoat, a tea picker, a grandmother
    t11=lambda: dress('t11', .150, (1.02, .96, .96), top=dict(col='#F2EAD6', hem=.79, room=.018, sleeve=.62, sr=(.062, .058, .050), neck='collar'), over=dict(col='#8E9A5E', pat=('knit', 40), gap=(.36, .42, .52, .78), hem=.80, room=.028), legs_=dict(kind='long', col='#8A6A48', w=(.069, .058, .052), stack=.35), shoe=('boot', '#6E4A30', '#2E2018'), extra=scarf('#C8502E', '#F2D9A0'), sz=1.05),
    t12=lambda: dress('t12', .128, (.98, .96, 1.0), top=dict(col='#3F8A72', hem=.72, room=.022, sleeve=.80, sr=(.060, .058, .048), neck='stand', trim='#E9D9A8'), legs_=dict(kind='long', col='#2E4650', w=(.066, .060, .056), end=.12), shoe=('flat', '#8A5A34', '#E8CFA0'), extra=both_(frogs('#E9D9A8'), bag('#C9A45E')), sz=.96),
    t13=lambda: dress('t13', .129, (1.0, 1.08, 1.06, .014), top=dict(col='#FBF4E6', hem=.93, sr=(.060, .056, .040), neck='collar'), over=dict(col='#D88A92', pat=('knit', 56), arms=1, gap=(.34, .38, .44, .70), hem=.79, room=.026), robe=dict(col='#7A8E5C', pat=('flower', '#F2E2B0', 8, 9, 3.6), hem=.20, wide=.215, waves=.026, n=10, tights='#CDB59A'), shoe=('flat', '#6A4038', '#2E2018'), sz=.95, arm=.97),
    # the grove: who looks for mushrooms, who carves wood, who picks up dreams
    t21=lambda: dress('t21', .146, (.98, .92, .94), top=dict(col='#C8742E', hem=.76, room=.026, sr=(.062, .060, .040), neck='hood', trim='#8E4A20', loose=.9), legs_=dict(kind='long', col='#56603E', w=(.066, .056, .050), stack=.4), shoe=('chunky', '#7A5638', '#2E2018', dict(lace='#E8C46A')), extra=bag('#6E7E4A'), sz=1.03),
    t22=lambda: dress('t22', .157, (1.08, 1.0, .98), top=dict(col='#E9DDC4', pat=('check', (('#7A9A6A', .3, 3., .8), ('#5A7A52', .8, 1.4, .8)), 7), hem=.78, room=.016, sleeve=.60, sr=(.064, .060, .052), neck='collar'), legs_=dict(kind='long', col='#7A5232', w=(.071, .060, .054), stack=.3), shoe=('boot', '#4E3526', '#2E2018'), extra=straps('#7A5232'), sz=1.09),
    t23=lambda: dress('t23', .126, (.97, .90, .98), top=dict(col='#3C3F78', pat=('dots', '#E8D9A0', 13, 7, 1.8), hem=.93, room=.016, sr=(.058, .062, .054), neck='stand', trim='#B9A8E0'), robe=dict(col='#3C3F78', pat=('dots', '#E8D9A0', 10, 11, 2.0), hem=.10, wide=.235, waves=.034, n=10, belt='#B9A8E0', band='#8E86C8', tights='#2A2A48'), shoe=('flat', '#8E86C8', '#2A2A48'), sz=.96),
    # the falls: an angler, a builder of bridges, who runs after rainbows
    t31=lambda: dress('t31', .150, (1.02, 1.06, 1.0, .018), top=dict(col='#CFDCE0', pat=('stripe', '#5E86A0', 12, .030), hem=.79, sleeve=.62, sr=(.060, .056, .050), room=.014), over=dict(col='#7E8A5A', gap=(.50, .54, .60, .82), hem=.79, room=.024), legs_=dict(kind='long', col='#4E5E58', w=(.070, .062, .060), stack=.5), shoe=('boot', '#3E5A4E', '#24302A'), sz=1.06),
    t32=lambda: dress('t32', .160, (1.10, .98, .98), top=dict(col='#F4ECD8', hem=.79, sleeve=.62, sr=(.064, .060, .052), neck='rib'), over=dict(col='#3E6E9A', pat=None, gap=(.42, .48, .56, .78), hem=.79, room=.024), legs_=dict(kind='long', col='#A8885A', w=(.071, .060, .056), stack=.35, belt='#5A3A26'), shoe=('boot', '#8A5A34', '#2E2018'), extra=bag('#5A3A26'), sz=1.10),
    t33=lambda: dress('t33', .130, (.98, .92, 1.0), top=dict(col='#F2C24A', pat=('stripe', '#E2643C', 5, .070), hem=.78, room=.018, sr=(.058, .054, .038), neck='roll', trim='#5AA8B8'), legs_=dict(kind='shorts', col='#4E7EB0', w=(.066, .072), end=.52, sock=.23, sockc='#F6F1E8', sockl='#8E5AA8'), shoe=('sneaker', '#8E5AA8', '#F6F1E8', dict(line='#F2C24A', heel='#5AA8B8')), sz=.98),
    # the ember hills: who pulls noodles, who casts bells, who makes fireworks
    t41=lambda: dress('t41', .158, (1.06, 1.12, 1.04, .030), top=dict(col='#FAF5EA', hem=.76, room=.022, sleeve=.60, sr=(.064, .062, .054), neck='stand', trim='#C8402E'), legs_=dict(kind='long', col='#4A4650', w=(.071, .062, .056), stack=.3), shoe=('clog', '#7A5232', '#2E2018'), extra=straps('#C8402E'), sz=1.05),
    t42=lambda: dress('t42', .134, (1.02, .96, 1.0), top=dict(col='#E6D2AE', hem=.78, room=.016, sleeve=.56, sr=(.060, .056, .050), neck='collar'), legs_=dict(kind='long', col='#4E4A56', w=(.067, .058, .054), stack=.35), shoe=('boot', '#5A3A2A', '#2E2018'), extra=straps('#8A4A2E'), sz=1.0),
    t43=lambda: dress('t43', .148, (1.0, 1.02, 1.0, .010), top=dict(col='#7E2430', hem=.70, room=.028, sr=(.062, .066, .056), neck='stand', trim='#E6B34A', loose=1.), legs_=dict(kind='long', col='#2E2A38', w=(.069, .068, .058), stack=.3), shoe=('flat', '#2E2A30', '#F0E8D8'), extra=frogs('#E6B34A'), sz=1.02),
    # the crags: a guide, who twists ropes, who counts clouds
    t51=lambda: dress('t51', .154, (1.05, .94, .96), top=dict(col='#3E8A8E', pat=('block', '#F2C24A', .28, .40), hem=.775, room=.022, sr=(.062, .060, .040), neck='collar', trim='#2A5E64'), legs_=dict(kind='shorts', col='#8E7A52', w=(.071, .075), end=.50, sock=.27, sockc='#C8502E', calf=1.08), shoe=('chunky', '#7A4A2A', '#2E2018', dict(lace='#F2C24A')), extra=bag('#C8502E'), sz=1.08),
    t52=lambda: dress('t52', .152, (1.04, .98, .97), top=dict(col='#B4C4D4', pat=('up', '#8098B0', 26, .010), hem=.76, room=.020, sleeve=.60, sr=(.062, .060, .052), neck='collar'), over=dict(col='#8A6A4A', gap=(.38, .42, .50, .76), hem=.78, room=.026), legs_=dict(kind='long', col='#4A5470', w=(.069, .060, .055), stack=.35, belt='#D9B27C'), shoe=('boot', '#6A4A34', '#2E2018'), sz=1.05),
    t53=lambda: dress('t53', .128, (.97, .92, 1.0), top=dict(col='#8EBCE0', pat=('dots', '#FFFFFF', 9, 5, 4.6), hem=.93, room=.016, sr=(.060, .058, .042), neck='collar', trim='#FFFFFF'), robe=dict(col='#8EBCE0', pat=('dots', '#FFFFFF', 6, 7, 6.0), hem=.30, wide=.235, waves=.038, n=9, belt='#FFFFFF', tights='#F0E8DA'), shoe=('sneaker', '#FFFFFF', '#F3EEE4', dict(line='#8EBCE0')), extra=scarf('#F2D27A'), sz=.97),
    # the moon isle: who rubs silver, who plays the reed flute, who sings you to sleep
    t61=lambda: dress('t61', .146, (.99, .94, .95), top=dict(col='#EEF0F6', hem=.79, room=.016, sleeve=.62, sr=(.060, .056, .048), neck='collar'), over=dict(col='#7C88A8', pat=('up', '#A8B4D0', 24, .010), gap=(.26, .30, .40, .72), hem=.79, room=.020), legs_=dict(kind='long', col='#3E4664', w=(.066, .056, .050), stack=.25), shoe=('loafer', '#2E3048', '#1A1A28'), sz=1.02),
    t62=lambda: dress('t62', .126, (.97, .90, .98), top=dict(col='#7FB8B0', hem=.93, room=.018, sr=(.058, .066, .060), neck='stand', trim='#F4F0DC'), robe=dict(col='#7FB8B0', pat=('up', '#A8D6CC', 14, .020), hem=.09, wide=.225, waves=.030, n=10, belt='#F4F0DC', band='#F4F0DC', tights='#3E6460'), shoe=('flat', '#F4F0DC', '#3E6460'), sz=.96),
    t63=lambda: dress('t63', .160, (1.10, 1.14, 1.04, .030), top=dict(col='#8E9AD0', pat=('yoke', '#F6EFD8', '#5A6496'), hem=.765, room=.026, sr=(.066, .064, .042), trim='#8E9AD0', neck='roll', loose=.9), legs_=dict(kind='long', col='#5E5A6E', w=(.072, .064, .058), stack=.4), shoe=('loafer', '#C8A070', '#F0E8D8'), sz=1.11))
cloth_who.ALL.clear(); cloth_who.ALL.update(ALL)
SKIRT = ('t13', 't23', 't53', 't62')
if __name__ == '__main__': V.main(sys.argv[1:], 'trainers', SKIRT)
