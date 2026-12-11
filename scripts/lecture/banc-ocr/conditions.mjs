// Banc d'essai OCR : conditions de prise de vue (de la plus facile à la plus dure)
// coins : hg, hd, bd, bg de la feuille dans la photo (fractions de la photo)
export const CONDITIONS = [
  { id: 'scan', params: { L: 1240, H: 1754, coins: [[0, 0], [1, 0], [1, 1], [0, 1]], lumiere: 0.97, qualite: 0.92 } },
  {
    id: 'photo',
    params: { L: 1700, H: 2300, coins: [[0.07, 0.06], [0.93, 0.05], [0.95, 0.95], [0.05, 0.94]], lumiere: 0.92, degrade: { x: 0.6, y: 0.4, force: 0.2 }, bruit: 6, flou: 0.6, qualite: 0.85, teinte: [1, 0.98, 0.93] },
  },
  {
    id: 'travers',
    params: { L: 1700, H: 2300, coins: [[0.16, 0.07], [0.9, 0.13], [0.86, 0.97], [0.03, 0.9]], lumiere: 0.9, degrade: { x: 0.2, y: 0.8, force: 0.25 }, bruit: 7, flou: 0.7, qualite: 0.82, teinte: [1, 0.97, 0.9] },
  },
  {
    id: 'sombre',
    params: { L: 1700, H: 2300, coins: [[0.05, 0.08], [0.94, 0.04], [0.97, 0.93], [0.07, 0.96]], lumiere: 0.6, teinte: [1, 0.9, 0.72], ombre: { x: 0.75, y: 0.7, r: 0.35, force: 0.45 }, bruit: 14, flou: 1, qualite: 0.75, fond: [70, 60, 50] },
  },
  {
    id: 'livre',
    voisine: true,
    params: { L: 1700, H: 2300, coins: [[0.26, 0.05], [0.97, 0.07], [0.96, 0.95], [0.25, 0.97]], lumiere: 0.88, courbure: 45, degrade: { x: -0.4, y: 0.3, force: 0.15 }, bruit: 8, flou: 0.8, qualite: 0.8, teinte: [1, 0.96, 0.88] },
  },
  {
    id: 'flou',
    params: { L: 1150, H: 1560, coins: [[0.06, 0.05], [0.95, 0.07], [0.94, 0.96], [0.05, 0.95]], lumiere: 0.85, bruit: 10, flou: 1.5, qualite: 0.6, teinte: [1, 0.97, 0.92] },
  },
]
