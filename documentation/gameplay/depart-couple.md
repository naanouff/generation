# Départ à deux, feu, puits et eau

**Statut :** livré, à relire en jeu  
**Étape :** 2 — maquette gameplay  
**Date :** 2026-12-28  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Dossier :** [README.md](README.md)

## Demande

Une partie commence avec un homme et une femme, sans hutte ni feu. Le feu de camp se construit, en premier. L’entrepôt augmente les stocks. Un puits couvre le besoin en eau. Les agents ne se bloquent plus, arrivent au travail à x4, et ne se superposent pas sur un même lieu.

## Règles

| Sujet | Règle |
| ----- | ----- |
| Départ | Awa et Tor, adultes. 20 frais, 25 bois, 4 pierre, 8 eau. Aucun bâtiment. |
| Feu de camp | 6 bois, 4 pierre, 1 point. Un seul, chantier compris. S’allume une fois debout. |
| Bois du feu | 1 par jour en été, 2 en automne, 4 en hiver. Il était de 2, 3 et 6 pour six habitants. |
| Eau | 1 par adulte et par jour, 0,6 par enfant. Réserve de 12 sans puits. |
| Soif | +35 par jour sans eau, −35 quand la ration est bue. Au-delà de 50, rendement divisé par deux. À 100, la santé perd 25 par jour. |
| Poste Eau | 6 par jour à la rivière, 15 avec un puits debout. |
| Puits | 8 bois, 12 pierre, 4 points. Ajoute 30 de réserve d’eau. |
| Entrepôt | Inchangé : 18 bois, 8 pierre, 5 points, +120 pour frais, séché, bois et pierre. L’eau n’y va pas. |

L’échec reste « moins de 2 survivants » : à deux, le premier décès termine la partie.

Équilibrage contrôlé par simulation : sans travail, le couple meurt au jour 10. Un joueur simple atteint le printemps 6 fois sur 8. La graine 1 est figée en test, avec feu, hutte et puits.

## Trajets

- Le trajet vers le travail va plus vite que la flânerie : 2,4 m/s au lieu de 1,3 m/s, multiplié par la vitesse de jeu.
- Les demandes de trajet de travail partent ensemble. Seuls les flâneurs attendent leur tour.
- Celui qui va travailler a la priorité ; le flâneur s’écarte.
- Un détour ne reconstruit plus le navmesh. L’autre rive, inatteignable, en est retirée.
- Chaque lieu de travail distribue des places séparées de 0,98 m, tournées vers l’ouvrage. Le ralliement au feu aussi.
- Un atelier debout reçoit ses travailleurs là où il est posé, plus à l’ancien poste fixe.

## Ce qui est modulaire

| Ajout | À écrire |
| ----- | -------- |
| Ressource | Une entrée dans `resources.ts`, et sa case dans la barre du haut (`index.html`). |
| Métier | Son nom dans `JOBS`, son poste dans `campPreset.ts`, son libellé, son icône et sa couleur. |
| Bâtiment | Une entrée dans `structures.ts` (coût, logement, chaleur, atelier, stockage), un modèle dans `structureModels.ts`, un libellé dans `structureLabels.ts`. |
| Atelier de transformation | La recette `inputs` / `outputs` du bâtiment. Le règlement du jour l’exécute sans code neuf. |

Fantôme, scène, sélection, contour, fiche, obstacle de navigation et menu de construction lisent ces tables.

Limites : une seule recette active par métier ; cueillette, chasse, bois et pierre gardent leurs règles propres ; l’ordre du règlement du jour reste écrit dans `runner.ts`.

## Modèle du puits

`r8-s34-puits-camp.glb` est un modèle d’auteur, préparé par [`scripts/prepare-author-models.py`](../../scripts/prepare-author-models.py) : couleur 2048 en source, 1024 en jeu. Il mesure 2,3 m de haut. Le modèle arrive sans fond : le script y pose une nappe d’eau.

## Conséquences à connaître

- `VAB` protégeait `hut:0` et `hut:1`. Ces abris de départ n’existent plus : l’exception est à retirer de [variete-abris.md](variete-abris.md) avant son code.
- La terre nue de l’ancien camp a disparu le 29 déc. 2026, et l’entrepôt a été verrouillé, puis rendu au joueur : [finition-etape-2.md](finition-etape-2.md).
- La naissance n’arrive qu’au bilan de printemps : le camp reste à deux pendant toute la saison. Choix confirmé par l’auteur le 28 déc. 2026. Depuis l’étape 4, elle arrive au premier jour de chaque printemps.
