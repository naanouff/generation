# Optimisation 4K — fin de l’étape 2

Le début de partie est le moment le plus léger du jeu. Il doit tenir 100 images par seconde en 3840 × 2160, herbe active, pour laisser de la place à la suite. L’image ne change pas.

## Mesures

RTX 3070 Ti, écran à 100 Hz, 29 décembre 2026. Une autre partie était ouverte dans un second onglet pendant les mesures. L’écran plafonne à 100.

| Situation, en 4K avec herbe | Avant | Après |
| --- | --- | --- |
| Vue de départ | 36 | 100 |
| Vue de départ, partie lancée | — | 100 |
| Vue de départ, nuit | — | 98 |
| Zoom camp | — | 100 |
| Vue rasante, selon l’angle | — | 84 à 97 |
| Vallée enneigée sous la neige | — | 79 |
| Navmesh affiché | 16 | un seul dessin, sans coût visible |

Temps GPU sur la vue de départ, en millisecondes :

| Poste | Avant | Après |
| --- | --- | --- |
| Sol, herbe et objets | 16,1 | 6,4 |
| Brouillard | 5,4 | 0 par temps clair, 1,0 sinon |
| Occlusion ambiante (HBAO) | 3,3 | 1,1 à 1,4 |
| Contours de survol et de sélection | 0,7 | 0 sans survol ni sélection |

## Ce qui a changé

- **Motif du sol.** Il se recalculait à chaque pixel, pour le sol et pour l’herbe. La carte graphique le calcule maintenant une fois au chargement, dans deux textures (`groundFields.ts`). Les seuils restent dans le shader : les bords des taches gardent leur netteté.
- **Sol après l’herbe.** Le sol a sa passe, `02a_Ground`. Ce que l’herbe cache n’est plus calculé.
- **Brouillard et occlusion en demi-résolution**, puis remis à l’échelle en respectant les bords des objets.
- **Passes sautées** quand elles ne montrent rien : brouillard, contours (`optionalValleyPasses`).
- **Gabarit d’éclairage.** `pbr_master_node.wgsl` ne lit plus les textures des effets qu’un matériau n’utilise pas.
- **Navmesh.** Un seul mesh, refait seulement quand le navmesh change, au lieu de milliers de lignes par image.

Les textures du sol passent par `baseColorTexture` et `emissiveTexture` : le moteur n’a plus de place libre pour d’autres noms sur un matériau PBR.

## Essayé, sans suite

Dessiner les cases d’herbe de la plus proche à la plus lointaine : moins de 0,3 ms.

## Compteur

En bas à gauche : images par seconde, durée d’une image, dessins, RAM des scripts, VRAM. La VRAM est la somme des textures et des tampons créés par le jeu, à partir de 64 Ko. Il se coupe dans l’atelier.

## Ce qui reste

- **Vues rasantes et neige.** Le coût restant est l’éclairage de l’herbe.
- **VRAM : environ 2 Go en 4K.** Le moteur crée deux fois chaque image intermédiaire, une pour l’éditeur et une pour le jeu : environ 600 Mo de trop. Il réserve aussi 16 cartes d’ombre (256 Mo) et 244 Mo pour les objets ombrés. C’est à revoir dans w3dts.
