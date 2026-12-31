# Passage en 3D — néolithique

**Statut :** lots 1 à 18 reçus, lot 19 à venir  
**Date :** 30 déc. 2026  
**Images de départ :** [references-assets/](references-assets/README.md#néolithique)  
**Liste de production :** [assets-par-ere.md](assets-par-ere.md#1-néolithique)

Décision de l’auteur : la génération 2D s’arrête faute de crédits. On passe en 3D ce qui manque au jeu et dont l’image est validée. Les personnages, repris ensuite, ont tous leur image.

## À passer dans Meshy

Les huit images du lot 19 sont prêtes. Prompts, limites et gestes manquants : [prompts-neolithique.md](prompts-neolithique.md). **En pause, 31 déc. 2026 :** ne pas les payer, des [pièces à combiner](bases-gros-plan.md#des-pièces-à-combiner) les remplaceraient.

| Lot | N° | Pièces | Triangles au plus | À livrer |
| --- | -- | ------ | ----------------- | -------- |
| 19. Têtes | `N-14` | Huit têtes, une par fichier | 3 000 chacune | Tête, cou et épaules, sans squelette. Une seule d’abord, pour essai |

- **Livraison des personnages :** un GLB avec squelette, comme la tenue d’hiver de la femme. Mêmes noms d’os, un clip de marche pour vérifier. Vêtements détachés pour les tenues.

Plus aucune tenue n’est faite par script. L’œuf, dans le nid et les paniers, reste fait par script : une forme lisse d’une seule couleur suffit.

## Réglages

Le nom des options peut changer d’une version à l’autre.

- **Image vers 3D**, une seule image, celle du tableau.
- Symétrie : désactivée, sauf pour la jarre si le couvercle est retiré.
- Texture : couleur seule. Le jeu ne lit ni le relief ni la rugosité.
- Lumière retirée de la texture, si l’option existe.
- Maillage en triangles, au nombre du tableau. Si l’outil dépasse, garder le bon modèle : il se réduit dans Blender.
- Export : GLB, texture 2048. Ni squelette ni animation, sauf pour les animaux et les personnages.

**Avant de payer la texture**, regarder la forme seule, de dos et de dessous. Refaire si un poteau manque, si un creux est bouché ou si deux pièces ont fondu ensemble.

## Déjà reçus

Lots 1 à 18, au complet. « Prêt » : le modèle attend son système, il n’est pas encore dans la scène.

**Lot 1, reçu le 30 déc. 2026 :** le grenier (7 356 triangles) et le sac de graines (1 898). Fidèles à leur image. Ils arrivent en facettes : la préparation les lisse et garde les arêtes des planches. Le grenier est **en jeu** depuis `NEO-3`. L’auteur y a vu des trous : il manquait des planches au plancher des deux côtés, et une moitié de pignon était ouverte. `scripts/repair-granary.py` les comble avec le bois des planches voisines : 7 424 triangles. Le sac attend encore sa place au camp.

**Lot 2, reçu le 30 déc. 2026 :** six modèles, tous fidèles et sous leur cible de triangles.

| Modèle | Triangles | Poids en jeu | État |
| --- | --- | --- | --- |
| Atelier de couture | 5 963 | 540 Ko | **En jeu**, à la place de la forme provisoire |
| Poste de pêche | 5 956 | 579 Ko | **En jeu**, offert par le savoir Pêche. Les lignes et les hameçons d’os sont bien sortis |
| Jarre de graines | 2 242 | 109 Ko | Prêt |
| Tas de peaux | 1 992 | 126 Ko | Prêt. Le tas en jeu grandit peau par peau, celui-ci est d’un bloc |
| Tas d’os | 2 987 | 232 Ko | Prêt. Le jeu compte les os sans les montrer |
| Souche | 1 991 | 145 Ko | Prêt |

**Lots 3 et 4, reçus le 30 déc. 2026 :** sept modèles, tous fidèles.

| Modèle | Triangles | Poids en jeu | État |
| --- | --- | --- | --- |
| Polissoir | 1 969 | 85 Ko | **En jeu**, offert par le savoir Pierre polie. Le dessus était troué : refermé |
| Hache polie | 1 680 | 114 Ko | **En jeu**, en main des bûcherons dès Pierre polie. Redressée, manche allongé |
| Grattoir | 950 | 106 Ko | **En jeu**, en main de ceux qui grattent. Ils travaillaient à mains nues |
| Jeune arbre | 2 648 | 224 Ko | **En jeu**, pour tout feuillu qui grandit encore. Facettes brunes du feuillage reverdies |
| Grande hutte | 6 078 | 652 Ko | Prêt. Attend la crise de l’ère |
| Tombe | 2 254 | 155 Ko | Prêt. Le jeu n’enterre pas encore ses morts |
| Couche du chien | 1 894 | 180 Ko | Prêt. Attend le chien |

**Lot 5, reçu le 30 déc. 2026 :** trois modèles, fidèles. Le cadre et la canne provisoires quittent le jeu.

| Modèle | Triangles | Poids en jeu | État |
| --- | --- | --- | --- |
| Cadre à peaux, plein | 4 114 | 490 Ko | **En jeu**, tant qu’il reste une peau brute au camp |
| Cadre à peaux, vide | 3 295 | 497 Ko | **En jeu**, quand il n’y a plus de peau brute. Trois rubans parasites le traversaient : retirés |
| Canne à pêche | 914 | 90 Ko | **En jeu**, en main des pêcheurs. Branche affinée à 2,20 m. La ligne est refaite par script jusqu’à l’eau, avec un flotteur et l’hameçon de l’auteur |

**Lot 7, reçu le 30 déc. 2026 :** six outils, fidèles, corde et anses entières. Plus aucun outil n’est fabriqué par script.

| Modèle | Triangles | Poids en jeu | État |
| --- | --- | --- | --- |
| Hache de pierre | 1 332 | 121 Ko | **En jeu**, en main des bûcherons avant Pierre polie |
| Pic | 1 132 | 96 Ko | **En jeu**, en main des tailleurs de pierre |
| Maillet | 926 | 87 Ko | **En jeu**, en main des bâtisseurs |
| Arc | 830 | 55 Ko | **En jeu**, en main des chasseurs |
| Panier | 2 578 | 205 Ko | **En jeu**, en main des cueilleurs. Les paniers des réserves restent plus simples |
| Jarre d’eau | 2 132 | 106 Ko | **En jeu**, en main et dans les réserves. Une corde ajoutée aux anses permet de la porter |

**Lot 6, reçu le 30 déc. 2026 :** la tenue d’hiver de la femme adulte, 4 534 triangles et 439 Ko. **En jeu.** L’auteur l’a livrée déjà détachée et liée à un squelette : essai réussi, rien ne traverse en marche. Elle est recalée de quelques centimètres sur les os du jeu. La tête livrée avec elle, à queue de cheval, est laissée de côté : l’habitante garde son visage en s’habillant. Sous la tenue, le jeu ne dessine que la tête et les mains.

**Bûche et pierre du lot 8, lot 12 entier, reçus le 30 déc. 2026 :** cinq modèles, fidèles, sous 300 triangles. Les cinq partagent un fichier avec les autres pièces des réserves.

| Modèle | Triangles | Taille en jeu | État |
| --- | --- | --- | --- |
| Bûche | 240 | 0,70 m | **En jeu**, une par bois, dans les tas et contre l’entrepôt |
| Pierre taillée | 276 | 0,34 m | **En jeu**, une par pierre. Beige à l’arrivée : passée au gris des rochers |
| Bois de chauffage | 298 | 0,38 m | **En jeu**, près du feu |
| Poutre | 292 | 1,15 m | **En jeu**, sur les chantiers |
| Planche | 298 | 1,10 m | **En jeu**, sur les chantiers |

**Une seule ressource, décision de l’auteur :** le bois reste le bois. Près du feu, un morceau fendu pour trois bois du camp, douze au plus ; plus rien quand le bois manque. Un chantier qui demande du bois commence avec trois poutres et trois planches, qui partent à mesure qu’il avance. Rien ne change dans l’équilibrage. Les planches ne deviennent une ressource qu’au Moyen Âge.

**Fin du lot 8, nid et puits, reçus le 30 déc. 2026 :** huit modèles, fidèles. Les six pièces de réserve partagent le fichier des autres, 687 Ko en tout, truite comprise.

| Modèle | Triangles | Taille en jeu | État |
| --- | --- | --- | --- |
| Grappe de baies | 788 | 0,18 m | **En jeu**. Une feuille arrivait déchirée : son bout flottant est retiré |
| Cuissot | 718 | 0,34 m | **En jeu**, debout dans le panier, os en haut |
| Viande séchée | 996 | 0,30 m | **En jeu**, botte debout dans le panier |
| Peau brute, peau grattée | 496 et 480 | 0,45 m | **En jeu**, aplaties à 8 cm : la pile monte peau par peau |
| Tenue pliée | 927 | 0,44 m | **En jeu**, aplatie de même, col de fourrure en relief |
| Nid | 2 495 | 0,60 m | **En jeu**, vide ou plein. Les trois œufs sont ajoutés par script |
| Puits du camp | 5 407 | 2,30 m | **En jeu**, 537 Ko. Livré sans fond : une nappe d’eau est ajoutée. Le puits à manivelle quitte le jeu, sa source reste pour une ère plus tardive |

**Lots 10 et 11, reçus le 30 déc. 2026 :** quatre bêtes animées, fidèles, squelettes sains dans tous les clips.

| Modèle | Triangles | Poids en jeu | État |
| --- | --- | --- | --- |
| Biche adulte | 3 396 | 425 Ko | **En jeu**, à la place du faon qui servait de biche. 1,55 m aux oreilles, foulées remesurées |
| Faon | 4 106 | 474 Ko | Prêt, hors scène. C’est l’ancienne biche, `animal-faon.glb` |
| Cane | 2 453 | 288 Ko | **En jeu**, une pour deux mâles. Même corps et mêmes gestes que le canard |
| Truite | 796 | 223 Ko | **En jeu**, huit dans la rivière, et dans le panier de poisson. Clips `Saut` et `Mort` pas encore employés |
| Chiot | 2 504 | 398 Ko | Prêt. Attend le chien |

**Lot 17 et tenue d’homme du lot 13, reçus le 30 déc. 2026 :** cinq modèles, fidèles.

| Modèle | Triangles | Poids en jeu | État |
| --- | --- | --- | --- |
| Tenue d’hiver de l’homme | 4 446 | 484 Ko | **En jeu**, bonnet compris. La cuisse perçait le manteau en marche et des cheveux dépassaient du bonnet : corrigé. La peau se voit dans le col ouvert |
| Nasse | 1 819 | 201 Ko | **En jeu**, posée sur le poste de pêche. Un flanc arrivait troué : refermé avec le tressage de l’autre. Personne ne s’en sert encore |
| Bobine de fil | 526 | 79 Ko | **En jeu**, sur le rondin de l’atelier de couture |
| Aiguille d’os | 266 | 27 Ko | **En jeu**, en main de ceux qui cousent. Longue de 16 cm : on la devine à peine à la distance de jeu |
| Pousse | 429 | 45 Ko | **En jeu**, pour un feuillu qui sort de terre. À un quart de sa croissance, il devient le jeune arbre. Racines retirées |

**Tenues d’enfant du lot 13, reçues le 30 déc. 2026 :** une pour le garçon, une pour la fille, 4 296 triangles et 465 Ko chacune. **En jeu.** Tunique à lacet, ceinture de corde, pantalon et bottes. Elles arrivent calées sur les os du jeu : rien ne traverse en marche, aucune retouche. Les six corps portent maintenant une tenue de l’auteur.

**Lots 14 et 15, reçus le 30 déc. 2026 :** quatre modèles, déjà calés sur les os des adultes du jeu.

| Modèle | Triangles | Poids en jeu | État |
| --- | --- | --- | --- |
| Ancien | 7 380 | 685 Ko | **En jeu**, dès qu’un homme devient ancien |
| Ancienne | 7 548 | 623 Ko | **En jeu**, de même pour une femme |
| Habits du voyageur | 4 464 | 509 Ko | **En jeu**, sur l’homme adulte accueilli |
| Habits de la voyageuse | 4 646 | 520 Ko | **En jeu**, sur la femme adulte accueillie |

Les anciens arrivent sans clip : ils reprennent la marche des adultes, au même pas. Les tenues d’hiver des adultes leur vont sans retouche, bonnet compris.

Les voyageurs sont livrés en vêtements détachés, sacoche comprise : ils gardent les visages du jeu. Une personne accueillie garde ses habits de voyage jusqu’à recevoir une tenue de peau, ou jusqu’à devenir ancienne. Ces habits se voient seulement : ils ne tiennent pas plus chaud.

**Lot 16, reçu le 30 déc. 2026 :** les deux tenues d’été, tunique sans manches, ceinture de corde et sandales. **En jeu.**

| Modèle | Triangles | Poids en jeu | Portée par |
| --- | --- | --- | --- |
| Tenue d’été de la femme | 4 775 | 528 Ko | Femme adulte et ancienne |
| Tenue d’été de l’homme | 4 705 | 505 Ko | Homme adulte et ancien |

Un bouchon caché fermait l’ourlet, le col et les manches ; chez l’homme, sa pointe traversait le ventre. Les bouchons sont retirés. Sous la tunique, le jeu montre les bras et les jambes, et cache le ventre et le haut des cuisses, qui perçaient la jupe en marche.

Qui possède une tenue de peau porte la légère en fin d’été et la chaude le reste de l’année : au printemps, il fait plus froid qu’en automne. Seule l’image change, pas la chaleur gagnée. Les enfants gardent leur tunique à lacet toute l’année : celles des adultes leur glissent sous les épaules.

**Lot 18, reçu le 30 déc. 2026 :** les charges des voyageurs, fidèles à leur image. **En jeu.**

| Modèle | Triangles reçus | En jeu, lanières comprises | Poids en jeu | Porté par |
| --- | --- | --- | --- | --- |
| Hotte | 2 393 | 2 953 | 203 Ko | Voyageur, dans le dos |
| Bâton de marche | 480 | 480 | 33 Ko | Voyageur, main droite |
| Sac | 994 | 1 394 | 87 Ko | Voyageuse, sur la hanche gauche |

`scripts/build-travel-loads.py` lisse les objets, les met à la taille du corps et trace les bretelles et la bandoulière. Les lanières sont mesurées sur les habits **en marche** : au repos les bras sont écartés, les épaules hautes, et elles flotteraient. La hotte est ramenée à 0,56 m et un peu aplatie pour tenir contre le dos, le sac à 0,27 m de large. En jeu, le bâton reste droit et son pied touche le sol pendant que le bras balance.

Une personne accueillie garde sa charge le jour de son arrivée. Elle la pose dès qu’elle reçoit un métier, une tenue de peau, ou que la nuit tombe.

## Fait ici, sans crédit

Les deux adolescents portent les tenues d’hiver des adultes, resserrées sur leurs os : 436 Ko pour elle, 434 Ko pour lui. Leurs tenues d’été viennent de même de celles des adultes, 528 et 504 Ko. En hiver, il reste tête nue : ses mèches traverseraient le bonnet.

La terre labourée (`N-26`) n’est pas un modèle, mais une texture de sol, `public/textures/sol-laboure.webp`, réduite à 1 024 pixels depuis [`ref-sol-laboure`](references-assets/ref-sol-laboure.jpg). Le jeu la pose sur des sillons en relief de 40 cm, qui suivent le terrain.

## Ensuite

Chaque GLB reçu est vérifié, posé au sol, mis à l’échelle, allégé en WebP, puis ajouté aux [modèles](../mocup/models/README.md). Un modèle qui remplace une forme provisoire entre en scène. Les autres attendent leur système.
