# Documentation — Tison

![Logo Tison](../public/brand/tison-logo.svg)

Index de la documentation du projet.

![Vallée néolithique, cible d’ambiance](mocup/illustrations/01-vallee-jour.jpg)

Cible visuelle de l’étape 1. Détail : [Illustrations DA](mocup/illustrations/README.md). Budget navigateur : [Illustrations runtime 3D](mocup/illustrations/runtime/README.md). Fiches isolées de `r8` : [assets r8](mocup/illustrations/assets-r8/README.md). Corps types : [corps types](mocup/illustrations/corps-types/README.md).

- [Identité](identite.md) — titre Tison, logo 04, usages.
- [Cadrage](cadrage.md) — identité, cap personnel, piliers, boucle, ères, inspirations, direction artistique, contrainte w3dts.
- [Roadmap](roadmap.md) — les six étapes, livrables, critères de passage, état actuel.
- [Étape 1](etape-1.md) — spécification de la maquette DA.
- [Maquettes](mocup/README.md) — dossier des maquettes, d’abord la DA néolithique.
- [Sprint maquette DA](mocup/sprint-maquette-da.md) — tickets d’implémentation du blockout w3dts.
- [Détails de sol](mocup/details-sol.md) — chemins, berges, terre du village, variation d’herbe, champ d’herbe en relief.
- [Sprint détails de sol](mocup/sprint-details-sol.md) — tickets pour peindre le heightfield.
- [Herbe performance](mocup/herbe-perf.md) — plan pour garder le champ dense et baisser son coût.
- [Sprint herbe performance](mocup/sprint-herbe-perf.md) — tickets d’instancing, cases et LOD.
- [Atelier UI](mocup/atelier-ui.md) — panneau masquable pour relire lumière, herbe, rendu, caméra et FPS.
- [Sprint atelier UI](mocup/sprint-atelier-ui.md) — tickets `MUI` du panneau d’atelier.
- [Navmesh habitants](mocup/navmesh-habitants.md) — plan du déplacement aléatoire des habitants sur le navmesh w3dts.
- [Sprint navmesh habitants](mocup/sprint-navmesh-habitants.md) — tickets `NMH` du premier déplacement.
- [Flaques de pluie](mocup/flaques-pluie.md) — plan des flaques d’eau PBR sur la terre nue, pendant la pluie.
- [Sprint flaques de pluie](mocup/sprint-flaques-pluie.md) — tickets `MFP` de cet essai.
- [Prompts Gemini DA](mocup/prompts-gemini-da.md) — illustrations d’aide à la décision.
- [Prompts Gemini runtime 3D](mocup/prompts-gemini-runtime-3d.md) — niveaux de détail pour le navigateur.
- [Prompts assets r8](mocup/prompts-gemini-assets-r8.md) — fiches fond blanc, un asset à la fois.
- [Prompts personnages](mocup/prompts-gemini-personnages.md) — six corps types, fond blanc, sans vêtement de camp.
- [Illustrations DA](mocup/illustrations/README.md) — planches générées, cible acceptée.
- [Illustrations runtime 3D](mocup/illustrations/runtime/README.md) — niveaux de détail web, budget B lissé retenu.
- [Inventaire r8](mocup/illustrations/runtime/r8-inventaire.md) — personnages et assets visibles sur l’artwork de lissage.
- [Planches d’assets r8](mocup/illustrations/assets-r8/README.md) — fiches fond blanc, un asset à la fois, budget tri / quad.
- [Corps types](mocup/illustrations/corps-types/README.md) — six fiches fond blanc, vues face, profil et arrière.
- [Modèles de test](mocup/models/README.md) — GLB `r8` du blocking, essai Meshy homme adulte hors maquette.
- [Journal](journal.md) — échanges et décisions.
- [Idées](idees.md) — backlog priorisé, rangé par étape.
- [Contribuer](../CONTRIBUTING.md) — gitflow, TDD, YAGNI, SOLID, DRY, KISS.

## État actuel

Maquette DA d’étape 1 validée : scène w3dts ouverte dans le navigateur, sol en taches au pixel sur le heightfield, relief de lumière aux transitions gardé, herbe dense instanciée dont la couleur et la longueur suivent la peinture du sol, absente de la terre, animée par le vent, éclairée des deux côtés de la caméra, ombres simples et HBAO, cycle automatique de la skybox. Sur cette même herbe, en plus petite quantité, apparaissent des petits cailloux, des buissons, des pierres et des fleurs instanciés. Le vent couche les fleurs, les buissons et les arbres, la base restant plantée. Panneau d’atelier masquable posé et validé. Le blocking du camp, des arbres et des rochers porte les GLB `r8`. Le feu de camp brûle en particules w3dts. Les six habitants du camp portent les six corps types. Ils jouent l’idle de respiration, retargeté depuis l’homme adulte. Les adolescents et les enfants sont réduits, les GLB étant exportés à la même taille. Test Meshy homme adulte consigné, hors maquette. Inventaire `r8` consigné. Prompts fond blanc des assets `r8` prêts. Prompts des six corps types prêts. Six fiches de corps rangées, vues découpées. Vingt-trois fiches fond blanc rangées, avec budget tri / quad. Foyer `r8-f1` sans flammes, pour le modelage. Ciel et lumière encore absents. Proposition ouverte : six corps types sans vêtement, même squelette, vêtements d’ère par-dessus. Maquette DA validée : `MDA-9`, `MDS-3`, `MHP-5` et `MUI-5`. Plan et sprint du navmesh habitants prêts : [mocup/navmesh-habitants.md](mocup/navmesh-habitants.md), [mocup/sprint-navmesh-habitants.md](mocup/sprint-navmesh-habitants.md). Skybox sans nuage, étoiles de nuit immobiles. Rivière transparente, courant dans le lit, écume de berge, pierres dans le lit ; plan d’eau baissé de 50 cm, berges tenues, rides organiques, fond déformé, caustiques sous Clair, profondeur, terre mouillée, grosses pierres dans les virages, quelques nénuphares qui suivent les ondulations de l’eau, iris et joncs au bord de l’eau. Atelier météo : clair, pluie, brouillard, neige, avec impact sur l’atmosphère et le terrain. La pluie et la neige tombent sur la vallée. Flaques d’eau PBR, reflet du ciel par roughness, silhouettes variées et relief de bord, posées sous Pluie, sur la terre nue, relecture auteur : [mocup/sprint-flaques-pluie.md](mocup/sprint-flaques-pluie.md). Le sapin `r8-v8` pousse avec le feuillu `r8-v1`. Une petite forêt mixte tient la colline gauche ; position, rotation et échelle des arbres et des blocs varient. L’étape 2 n’est pas commencée.
