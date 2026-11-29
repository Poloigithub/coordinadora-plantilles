// Galeria d'imatges ja preparades per a la foto en riso: coloms i bandades, CC0 (domini públic) de Wikimedia Commons,
// més l'edifici en obres (foto pròpia de la Coordinadora). Es processen amb el mateix procés que una foto pujada: prenen el color del tema,
// passen a negre en B/N i es tornen a tramar a 300 ppp en exportar.
//   fitxer     font a public/galeria/ (els coloms ja retallats; els cels ja passats a blanc)
//   ajust      'contain' (sencera dins de la zona) o 'cover' (omple la zona)
//   fonsBlanc  el transparent compta com a paper (per a siluetes retallades)
//   mode       'riso' (trama de punts) o 'silueta' (tinta plana; per a bandades)

export const GALERIA = [
  {
    id: 'colom-posat',
    nom: 'Colom posat',
    fitxer: 'colom-posat.png',
    ajust: 'contain',
    fonsBlanc: true,
    origen: 'https://commons.wikimedia.org/wiki/File:Pigeon_in_London.jpg',
  },
  {
    id: 'colom-cable',
    nom: 'Colom al cable',
    fitxer: 'colom-cable.png',
    ajust: 'contain',
    fonsBlanc: true,
    origen: 'https://commons.wikimedia.org/wiki/File:Rock_Dove_perched_on_wire.jpg',
  },
  {
    id: 'colom-volant',
    nom: 'Colom volant',
    fitxer: 'colom-volant.png',
    ajust: 'contain',
    fonsBlanc: true,
    origen: 'https://commons.wikimedia.org/wiki/File:Pigeons_flying_over_Swayambhunath_Stupa.jpg',
  },
  {
    id: 'bandada',
    nom: 'Bandada',
    fitxer: 'bandada.jpg',
    ajust: 'cover',
    fonsBlanc: false,
    mode: 'silueta', // guia v2: bandades i elements menuts, en silueta (tinta plana)
    origen: 'https://commons.wikimedia.org/wiki/File:Birds_flying_2023.jpg',
  },
  {
    id: 'coloms-neu',
    nom: 'Coloms a la neu',
    fitxer: 'coloms-neu.jpg',
    ajust: 'cover',
    fonsBlanc: false,
    origen: 'https://commons.wikimedia.org/wiki/File:Columba_livia_Krak%C3%B3w_01.jpg',
  },
  {
    id: 'edifici-grua',
    nom: 'Edifici en obres',
    fitxer: 'edifici-grua.jpg',
    ajust: 'cover',
    fonsBlanc: false,
    origen: 'Foto de la Coordinadora (cel passat a blanc)',
  },
];

export const imatgeGaleria = (id) => GALERIA.find((g) => g.id === id) ?? GALERIA[0];
