# Étape 1 — Spécification

**Statut :** maquette DA validée  
**Cadrage :** [cadrage.md](cadrage.md)  
**Maquettes :** [mocup/](mocup/README.md)

La définition macro est figée. Cette spécification dit ce que la maquette DA doit montrer, avant toute scène. Les illustrations d’aide à la décision se génèrent avec [mocup/prompts-gemini-da.md](mocup/prompts-gemini-da.md).

![Cible : vallée néolithique, jour](mocup/illustrations/01-vallee-jour.jpg)

## Objectif

Montrer le lieu, la lumière et la caméra du néolithique. La maquette n’est pas jouable.

## Lieu

Une seule vallée, déjà le lieu de toute la partie.

- Relief lisible : fond de vallée, pentes, un point haut pour la vue de gestion.
- Une rivière ou un cours d’eau.
- Bois, pierre, clairière où poser le camp.
- Le hors-champ reste du paysage, pas une carte à conquérir.

![Fiche r8 : arbre](mocup/illustrations/assets-r8/r8-v1-arbre.png)

![Fiche r8 : rivière](mocup/illustrations/assets-r8/r8-l2-riviere.png)

![Fiche r8 : gros bloc](mocup/illustrations/assets-r8/r8-r1-gros-bloc.png)

## Camp

Quelques volumes suffisent :

- un feu central ;
- deux ou trois abris simples ;
- un stock visible (bois, peaux, nourriture) ;
- quatre à six personnages stylisés, un petit groupe, reconnaissables comme des gens au travail ou près du feu. Corps, vêtements et outil lisibles. Pas des bonhommes bâton, pas d’ultra-réalisme.

Pas de HUD de production. Pas de boucle de jeu.

Les volumes du camp se lisent aussi sur les fiches isolées de `r8`. Catalogue : [mocup/illustrations/assets-r8/](mocup/illustrations/assets-r8/README.md). Dans la maquette, le blocking du camp, des arbres et des rochers porte les GLB `r8`. Le feu central brûle en particules, hors mesh du foyer. Les six habitants portent les six corps types. Ils jouent `Short_Breathe_and_Look_Around`, retargeté depuis l’homme adulte. Les adolescents et les enfants sont réduits. L’herbe porte un semis plus rare de cailloux, buissons, pierres et fleurs. Le vent couche les fleurs, les buissons et les arbres. Quelques nénuphares flottent sur la rivière et suivent les ondulations de l’eau. Des iris et des joncs poussent au bord de l’eau. Le sapin `r8-v8` pousse avec le feuillu `r8-v1`. Une petite forêt mixte tient la colline gauche, avec position, rotation et échelle variées, validée. Les six habitants marchent au hasard sur le navmesh du camp : [mocup/navmesh-habitants.md](mocup/navmesh-habitants.md). Le mesh garde un rayon de corps et écarte huttes, pierres et buissons. La marche suit une courbe tendue, avec des virages en Bézier, et n’avance que dans l’axe du corps. Marche et idle se mélangent. Deux habitants ne se traversent pas. Un parcours coincé se débloque. Un habitant poussé hors du navmesh revient sur la case valide la plus proche. Quand deux habitants se font face, l’un des deux fait demi-tour. Deux chemins restent à deux rayons d’emprise. Si le pas droit quitte le mesh, le marcheur contourne. Dans la prairie, l’herbe plie sous leurs pieds. Les routes se calculent hors du thread principal. La tête et le cou prennent le regard. `NMH-6` validé.

![Fiche r8 : hutte gauche](mocup/illustrations/assets-r8/r8-h1-hutte-gauche.png)

![Fiche r8 : foyer](mocup/illustrations/assets-r8/r8-f1-foyer.png)

![Fiche r8 : tas de bûches](mocup/illustrations/assets-r8/r8-s2-tas-buches.png)

## Caméra

- Vue de gestion 3/4 au-dessus de la vallée.
- Zoom du camp entier jusqu’aux abris.
- Orbite limitée.
- Pas de première personne.

L’isométrie orthographique reste une option si la vue 3/4 perd en lisibilité.

![Zoom camp, métiers lisibles](mocup/illustrations/05-zoom-camp.jpg)

![Comparaison de caméra : 3/4 et isométrie](mocup/illustrations/04-camera-34-vs-iso.jpg)

## Lumière et palette

Néolithique coloré : verts francs, terre chaude, ciel clair, feu orange.

- Jour : soleil lisible, ombres en cascades, ciel clair.
- Nuit : le feu devient le point chaud, le reste baisse sans devenir gris.
- Contact au sol : HBAO.
- Cycle automatique de la skybox, avec bascule jour / nuit. Ciel sans nuage, étoiles de nuit immobiles.
- Atelier de relecture masquable : lumière, herbe, météo, rendu, caméra, FPS, navmesh, vision, waypoints et emprise. Plan : [mocup/atelier-ui.md](mocup/atelier-ui.md).
- Rivière animée, validée. Essais météo validés : pluie, brouillard, neige. La pluie et la neige tombent sur la vallée.
- Flaques d’eau PBR, sur la terre nue, seulement sous Pluie. `MFP-4` validé. Plan : [mocup/flaques-pluie.md](mocup/flaques-pluie.md). Sprint : [mocup/sprint-flaques-pluie.md](mocup/sprint-flaques-pluie.md).

Le détail vient des formes et des couleurs, pas des textures. Sur le sol : terre du village, chemins, berges, variation d’herbe, champ d’herbe en relief. Plan : [mocup/details-sol.md](mocup/details-sol.md).

![Même lieu, nuit](mocup/illustrations/02-vallee-nuit.jpg)

![Habitants stylisés](mocup/illustrations/03-planche-personnages.jpg)

## Rendu

- w3dts uniquement.
- Look Nintendo : coloré, simplifié, non réaliste.
- Cible visuelle : [mocup/illustrations/](mocup/illustrations/README.md).
- La maquette 3D navigateur revoit cette cible à la baisse : volumes lisibles, moins de props, végétation simple, personnages stylisés sans le détail peint des planches.
- Budget visuel retenu : niveau B lissé des [planches runtime](mocup/illustrations/runtime/README.md). Surfaces douces, sans facettes low-poly. Densité de `r8` écartée.

![Budget B : densité de la maquette](mocup/illustrations/runtime/r2-niveau-b-jour.jpg)

![Lissage r8 retenu pour les surfaces](mocup/illustrations/runtime/r8-relance-b-lisse.jpg)

- Terrain du moteur autorisé pour le blockout, s’il reste lisible et coloré.
- Arbres de maquette : primitives lisses, tronc et houppier. Le package végétation réaliste attend.
- Primitives et volumes autorisés pour le camp. Les personnages de maquette restent stylisés : volumes habitables, vêtements, silhouette de métier.
- Sprint d’implémentation : [mocup/sprint-maquette-da.md](mocup/sprint-maquette-da.md).
- Sprint des détails de sol : [mocup/sprint-details-sol.md](mocup/sprint-details-sol.md).
- Sprint de l’atelier UI : [mocup/sprint-atelier-ui.md](mocup/sprint-atelier-ui.md).
- Sprint du navmesh habitants : [mocup/sprint-navmesh-habitants.md](mocup/sprint-navmesh-habitants.md).
- Sprint des flaques de pluie : [mocup/sprint-flaques-pluie.md](mocup/sprint-flaques-pluie.md).

## Critères de validation

La maquette est bonne si :

- on reconnaît une vallée habitée, pas un viewer technique ;
- le camp se lit en vue de gestion ;
- on sent un petit groupe qui pourrait grandir, pas une ville déjà faite ;
- le lieu est coloré et simple, dans l’esprit Nintendo ;
- on reconnaît la cible des illustrations, au budget B lissé ;
- le jour et la nuit changent l’envie de regarder ;
- on a envie d’y poser les yeux et d’y jouer plus tard.

## Hors spécification

Boucle jouable, UI de gestion de partie, lore, ères suivantes, assets finaux, équilibrage. L’atelier de relecture reste masquable, hors HUD de jeu.
