# Étape 1 — Spécification

**Statut :** maquette DA validée  
**Cadrage :** [cadrage.md](cadrage.md)  
**Maquettes :** [mocup/](mocup/README.md)

La définition macro est figée. Cette spécification dit ce que la maquette DA doit montrer. Les illustrations d’aide à la décision se génèrent avec [mocup/prompts-gemini-da.md](mocup/prompts-gemini-da.md).

![Cible : vallée néolithique, jour](mocup/illustrations/01-vallee-jour.jpg)

![Maquette w3dts : vue de gestion, jour](mocup/ingame/01-gestion-jour.jpg)

Cible peinte, puis le jeu tel qu’il est en janv. 2027 : les captures de cette page ont été refaites depuis la validation de l’étape. Catalogue ingame : [mocup/ingame/](mocup/ingame/README.md).

## Objectif

Montrer le lieu, la lumière et la caméra du néolithique. La maquette n’est pas jouable.

## Lieu

Une seule vallée, déjà le lieu de toute la partie.

- Relief lisible : fond de vallée, pentes, un point haut pour la vue de gestion.
- Une rivière ou un cours d’eau.
- Bois, pierre, clairière où poser le camp.
- Le hors-champ reste du paysage, pas une carte à conquérir.

Les fiches isolées aident la DA : [mocup/illustrations/assets-r8/](mocup/illustrations/assets-r8/README.md). Dans la maquette, le heightfield porte le relief. La rivière, la forêt mixte et le semis de prairie se relisent dans [mocup/README.md](mocup/README.md).

![Maquette : rivière](mocup/ingame/05-riviere.jpg)

![Maquette : forêt mixte](mocup/ingame/06-foret.jpg)

## Camp

Quelques volumes suffisent :

- un feu central ;
- deux ou trois abris simples ;
- un stock visible (bois, peaux, nourriture) ;
- quatre à six personnages stylisés, un petit groupe, reconnaissables comme des gens au travail ou près du feu. Corps, vêtements et outil lisibles. Pas des bonhommes bâton, pas d’ultra-réalisme.

Pas de HUD de production. Pas de boucle de jeu.

Dans la maquette, le blocking du camp porte les GLB `r8`. Le feu brûle en particules, hors mesh du foyer. Les six habitants portent les six corps types. Ils marchent au hasard sur le navmesh du camp, puis s’arrêtent en idle. Détail : [mocup/navmesh-habitants.md](mocup/navmesh-habitants.md).

![Maquette : zoom camp](mocup/ingame/03-camp-jour.jpg)

## Caméra

- Vue de gestion 3/4 au-dessus de la vallée.
- Zoom du camp entier jusqu’aux abris.
- Orbite limitée.
- Pas de première personne.

L’isométrie orthographique reste une option si la vue 3/4 perd en lisibilité.

![Cible : zoom camp, métiers lisibles](mocup/illustrations/05-zoom-camp.jpg)

![Cible : comparaison de caméra, 3/4 et isométrie](mocup/illustrations/04-camera-34-vs-iso.jpg)

## Lumière et palette

Néolithique coloré : verts francs, terre chaude, ciel clair, feu orange.

- Jour : soleil lisible, ombres en cascades, ciel clair.
- Nuit : le feu devient le point chaud, le reste baisse sans devenir gris.
- Contact au sol : HBAO.
- Cycle automatique de la skybox, avec bascule jour / nuit. Ciel sans nuage, étoiles de nuit immobiles.
- Atelier de relecture masquable : [mocup/atelier-ui.md](mocup/atelier-ui.md).
- Rivière animée. Essais météo : pluie, brouillard, neige.
- Flaques d’eau PBR, sur la terre nue, seulement sous Pluie. Plan : [mocup/flaques-pluie.md](mocup/flaques-pluie.md).

Le détail vient des formes et des couleurs, pas des textures. Sur le sol : terre du village, chemins, berges, variation d’herbe, champ d’herbe en relief. Plan : [mocup/details-sol.md](mocup/details-sol.md).

![Maquette : même lieu, nuit](mocup/ingame/02-gestion-nuit.jpg)

![Maquette : zoom camp, nuit](mocup/ingame/04-camp-nuit.jpg)

![Cible : habitants stylisés](mocup/illustrations/03-planche-personnages.jpg)

## Rendu

- w3dts uniquement.
- Look Nintendo : coloré, simplifié, non réaliste.
- Cible visuelle : [mocup/illustrations/](mocup/illustrations/README.md).
- La maquette 3D navigateur revoit cette cible à la baisse : volumes lisibles, moins de props, végétation simple, personnages stylisés sans le détail peint des planches.
- Budget visuel retenu : niveau B lissé des [planches runtime](mocup/illustrations/runtime/README.md). Surfaces douces, sans facettes low-poly. Densité de `r8` écartée.

![Cible : budget B](mocup/illustrations/runtime/r2-niveau-b-jour.jpg)

![Cible : lissage r8, densité écartée](mocup/illustrations/runtime/r8-relance-b-lisse.jpg)

- Terrain du moteur autorisé pour le blockout, s’il reste lisible et coloré.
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
