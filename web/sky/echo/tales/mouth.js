// WOLKENTUIN: the open mouth of a hidden princess while she speaks: her own lips, opened (art/sky/tales_say.py). It is one small picture that travels in the head of her pack (say: where it
// lies, of how wide a sheet, webp in base64). Here it is laid in a corner of her large picture where nothing looks, so that one itself never has to be packed again: her face stays as it is.
export async function spoken(img, extras) {
  const all = Object.values(extras.folk || {}).filter(F => F.say); if (!all.length) return img;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); if (!g) { for (const F of all) F.say = null; return img; }
  g.drawImage(img, 0, 0); g.imageSmoothingQuality = 'high';
  for (const F of all) { const { at: [x, y, w, h], of, pic } = F.say, k = img.width / of, i = new Image(); i.src = 'data:image/webp;base64,' + pic; try { await i.decode(); g.drawImage(i, x * k, y * k, w * k, h * k); } catch { F.say = null; } }
  return cv;
}
