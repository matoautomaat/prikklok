// Who your blow is for, when several animals stand near you: the lowest number goes first (nearby in integration.js). Pure.
//   d: how far, metres   a: how far from the middle of your view, radians   within: your blow reaches it   chosen: the one you practise with   tale: it came for your story (echo/rules/tale_foes.js)
// Who stands within your blow goes before who you look at further on; of two like that, who came for your story before who only grazes there.
export const rank = ({ d, a, within, chosen, tale }) => d + a * 2 - (chosen ? 8 : 0) - (within ? 9 : 0) - (tale ? 5 : 0);
