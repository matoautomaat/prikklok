// What is not a text: [file, from, to]. Each is a piece of source that stands there exactly so; once changed it is left alone.
export const EDITS = [
  ['web/sky/texts.js', "const LANGS = ['nl', 'zh'];", "const LANGS = ['en', 'zh'];"],
  ['web/sky/texts.js', 'every word on the screen, in Dutch and Chinese. Whoever uses\n// another language sees Dutch.', 'every word on the screen, in English and Chinese. Whoever uses\n// another language sees English.'],
  ['web/sky/texts.js', 'as [Dutch, Chinese]\n', 'as [English, Chinese]\n'],
  ['web/sky/texts.js', '// a [Dutch, Chinese] pair', '// an [English, Chinese] pair'],
  ['web/sky/play.js', "navigator.language || 'nl'", "navigator.language || 'en'"],
  ['web/sky/play.html', '<html lang="nl">', '<html lang="en">'],
  ['web/sky/play.html', '<title>Wolkentuin</title>', '<title>Echo Isles</title>'],
  ['web/sky/main.js', "lang = 'nl'", "lang = 'en'"],
  ['web/sky/main.js', "String(mb).replace('.', lang === 'zh' ? '.' : ',')", 'String(mb)'],
  ['web/sky/combat/reward_parts.js', "{ lang: 'nl',", "{ lang: 'en',"],
  ['web/sky/combat/reward_words.js', "(zh ? String(v) : String(v).replace('.', ','))", 'String(v)'],
  ['web/sky/echo/arena.js', "  nl: { ea_win", "  en: { ea_win"],
  ['web/sky/echo/arena.js', "lang = 'nl'", "lang = 'en'"],
  ['web/sky/echo/arena.js', "=== 'zh' ? 'zh' : 'nl'", "=== 'zh' ? 'zh' : 'en'"],
  // a point in numbers, never a comma
  ['web/sky/echo/duel_info.js', "String(k).replace('.', t.lang === 'zh' ? '.' : ',')", 'String(k)'],
  ['web/sky/echo/friends.js', "s.toFixed(1).replace('.', t.lang === 'zh' ? '.' : ',')", 's.toFixed(1)'],
  ['web/sky/echo/book_finds.js', ".toFixed(1).replace('.', t.lang === 'zh' ? '.' : ',')", '.toFixed(1)'],
  ['web/sky/echo/trials.js', ".toFixed(1).replace('.', zh ? '.' : ',')", '.toFixed(1)'],
  ['web/sky/echo/race.js', "${zh ? '.' : ','}", '.'],
  ['web/sky/echo/race.js', '1:23,4 (Dutch) or 1:23.4 (Chinese)', '1:23.4'],
  // an Android keyboard also `composes` plain words: "you'll" and "we've" are English, not two Chinese syllables
  ['web/sky/echo/chat.js', "/\\s|'[a-z]{2}|", "/\\s|'(?!(?:ll|re|ve)$)[a-z]{2}|"],
  ['web/sky/echo/chat.js', 'Only an Android phone set to Dutch also', 'Only an Android phone without Chinese also'],
  ['web/sky/echo/chat.js', ', dutch = /Android/i', ', plain = /Android/i'],
  ['web/sky/echo/chat.js', '(!dutch || han ||', '(!plain || han ||'],
  // the one place where the staff app names the game
  ['web/app.js', "T('Wolkentuin', '云上花园', 'Felhőkert', 'Jardin des nuages')", "T('Echo Isles', '云上花园', 'Echo Isles', 'Echo Isles')"],
  ['web/app.js', "T('Ontdek zwevende eilanden en word vrienden met wie er woont.', '探索空中群岛，和岛上的生灵做朋友。', 'Fedezd fel a lebegő szigeteket, és barátkozz össze a lakóikkal.', 'Explore des îles flottantes et deviens ami avec leurs créatures.')", "T('Explore floating islands and make friends with those who live there.', '探索空中群岛，和岛上的生灵做朋友。', 'Explore floating islands and make friends with those who live there.', 'Explore floating islands and make friends with those who live there.')"],
];
