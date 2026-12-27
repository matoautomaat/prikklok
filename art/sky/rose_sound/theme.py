"""Elowen's waltz. The melody grows out of the lullaby of her rosebuds in 'The Longest Nap' (tune [3, 1, 2, 0, 3] of the notes 0 2 4 7 of the five-tone scale):
E' E A C E' - the first three bars of the tune, note for note. All the rest is our own. Notes are half tones above the key note (0), beats in quarters."""
LULLABY = [16, 4, 9, 0, 16]
A = [[(0, 2, 16), (2, 1, 4)], [(0, 2, 9), (2, 1, 0)], [(0, 3, 16)], [(0, 1, 14), (1, 1, 12), (2, 1, 11)],
     [(0, 2, 14), (2, 1, 2)], [(0, 2, 7), (2, 1, -1)], [(0, 3, 14)], [(0, 1, 12), (1, 1, 11), (2, 1, 9)]]
B = [[(0, 1, 9), (1, 1, 12), (2, 1, 17)], [(0, 2, 17), (2, 1, 16)], [(0, 2, 16), (2, 1, 12)], [(0, 1, 13), (1, 1, 16), (2, 1, 19)],
     [(0, 2, 17), (2, 1, 14)], [(0, 1, 17), (1, 1, 14), (2, 1, 8)], [(0, 2, 11), (2, 1, 14)], [(0, 3, 12)]]
# a chord for each bar: the bass and three notes above it
C, Am, F, G, Dm, G7, Em, Am2 = (0, (4, 7, 12)), (-3, (4, 9, 12)), (-7, (5, 9, 12)), (-5, (2, 7, 11)), (2, (5, 9, 12)), (-5, (5, 7, 11)), (4, (4, 7, 11)), (-3, (4, 7, 12))
CA = [C, Am, F, G, Dm, G7, Em, Am2]
CB = [F, (5, (4, 9, 12)), (7, (4, 7, 12)), (9, (4, 7, 13)), Dm, (5, (5, 8, 14)), G7, C]
# the chorus of the song of the film (《林子醒了》, art/sky/music/): as she sings it from 31.75 on, four bars to a line, measured in the recording. The dance on the lawn has it without a voice
SONG = [[(0, 2, -5), (2, 1, -5)], [(0, 2, 4), (2, 1, 2)], [(0, 2, 0), (2, 1, 0)], [(0, 3, 2)],
        [(0, 2, 4), (2, 1, 4)], [(0, 2, 7), (2, 1, 7)], [(0, 2, 4), (2, 1, 2)], [(0, 3, 9)],
        [(0, 2, 7), (2, .5, 5), (2.5, .5, 4)], [(0, 1, 2), (1, 1, 4), (2, 1, -1)], [(0, 1, -3), (1, 1, 0), (2, 1, 2)], [(0, 3, -1)],
        [(0, 2, 4), (2, 1, 4)], [(0, 1, 2), (1, 1, 4), (2, 1, 7)], [(0, 3, 7)], [(0, 3, 2)],
        [(0, 2, -5), (2, 1, -5)], [(0, 1, 5), (1, 2, 7)], [(0, 1, 0), (1, 1, 0), (2, 1, 0)], [(0, 3, 0)]]
CS = [C, C, F, G, Am, Em, F, F, C, G, Am, G, C, C, Dm, Dm, C, G, C, C]
