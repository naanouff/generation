/** Les notes de version, écrites à la main, la plus récente en haut. Une version publiée a toujours la sienne. */
export type ReleaseNote = {
  version: string;
  title: string;
  /** Trois lignes au plus : le joueur les lit sans rien ouvrir. */
  summary: readonly string[];
  details: readonly { title: string; lines: readonly string[] }[];
};

export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    version: '0.4.0',
    title: 'Le tison s’allume',
    summary: ['L’introduction ouvre chaque nouvelle partie.', 'Un nouvel accueil, avec Awa et Tor.', 'La fatigue et les maladies entrent au camp.'],
    details: [
      {
        title: 'L’ouverture',
        lines: [
          'Awa et Tor quittent la montagne avec la dernière braise. Échap ou « Passer » mène droit au jeu.',
          'L’accueil raconte les moments forts de votre camp.',
          'La partie s’enregistre seule et se reprend depuis l’accueil.',
        ],
      },
      {
        title: 'La vie au camp',
        lines: [
          'Les années se suivent : des enfants naissent et grandissent, des gens de passage demandent à rester.',
          'Qui travaille sans repos se fatigue. Des repas variés gardent en bonne santé.',
          'La fièvre, le mal de ventre et la langueur se soignent : c’est un nouveau métier.',
          'Une vie trop dure fait partir les gens.',
          'Un jour de grand froid, le bois manquera : il faudra choisir.',
        ],
      },
      {
        title: 'Les savoirs',
        lines: ['Le travail ouvre la pierre polie, la pêche et les peaux.', 'Une terre défrichée, un champ qui pousse, puis un grenier : l’ère a une fin.'],
      },
    ],
  },
  {
    version: '0.2.0',
    title: 'Une première vallée',
    summary: ['Deux personnes, une saison à tenir.', 'Cueillir, chasser, puiser, bâtir.', 'Le jour, la nuit, la pluie et la neige.'],
    details: [
      {
        title: 'La première version jouable',
        lines: [
          'Awa et Tor bâtissent leur feu, leur hutte et leur puits.',
          'Les gisements s’épuisent, le gibier fuit, les chemins se creusent sous les pas.',
          'Le journal garde tout ce qui s’est passé.',
        ],
      },
    ],
  },
];

/** « Version 0.2.0 », ou ce que ce build montre avant sa publication. */
export function releaseLabel({ version }: ReleaseNote, current: string): string {
  return isLater(version, current) ? 'Prochaine version' : `Version ${version}`;
}

function isLater(left: string, right: string): boolean {
  return left.localeCompare(right, 'en', { numeric: true }) > 0;
}
