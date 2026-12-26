# Planches d’assets `r8` — aide à la décision

Fiches fond blanc, un asset à la fois. Images générées pour lire la DA de `r8`. Ce ne sont pas des assets du jeu, ni des habitants de la maquette.

Inventaire : [../runtime/r8-inventaire.md](../runtime/r8-inventaire.md).  
Planche de lissage : [../runtime/r8-relance-b-lisse.jpg](../runtime/r8-relance-b-lisse.jpg).  
Prompts : [../../prompts-gemini-assets-r8.md](../../prompts-gemini-assets-r8.md).  
Cible peinte : [../README.md](../README.md).  
Budget runtime : [../runtime/README.md](../runtime/README.md).

## Lecture

Fond blanc, aucun habitant, même famille peinte. Ces fiches isolent un exemplaire. Elles ne portent pas la densité d’arbres, d’herbe et de fleurs de `r8`.

Écart commun avec `r8` : plus peintes, plus texturées. `r8` reste plus lisse et plus jouet. Pour lire un abri, un stock ou une silhouette, les fiches suffisent. Dans la maquette, le blocking du camp, des arbres et des rochers porte les GLB `r8`. Les six habitants portent les six corps types. Ils jouent l’idle de respiration, retargeté depuis l’homme adulte. Les adolescents et les enfants sont réduits.

Les échantillons de lieu — colline, rivière, sols — sont des pastilles ou des tuiles. La forme de vallée reste celle du heightfield.

Personnages `r8-p1` à `r8-p5` : fiches de métier encore absentes. Corps types : [../corps-types/](../corps-types/README.md). Ciel `r8-c1` et lumière `r8-c2` : fiches encore absentes.

## Budget tri / quad

Plafond du mesh unique, vue camp. Un quad d’auteur = 2 triangles GPU. En vue de gestion, le même mesh suffit.

Caméra de la maquette : FOV 54°. Zoom camp 8 m, vue de gestion 24 m. À 1080 px de haut, 1 m occupe environ 132 px au zoom camp et 44 px en vue de gestion. Un détail sous ~3 px ne se lit pas.

Les props ne sont pas le goulot. Mesure de la maquette : heightfield 131 072 tris, herbe 80 153 touffes × 8 tris = 641 224 tris. Hors herbe, les props de densité B restent vers 20 200 tris.

Meshes partagés : une bûche pour `r8-s1` `r8-s2` `r8-s3`, un caillou pour `r8-g3` `r8-r2`, un arbre, un buisson, un bloc.

Ces plafonds servent à lire le coût. L’étape 1 pose les GLB `r8` qui remplacent le blocking. Les buissons, fleurs, cailloux et pierres de rive parsèment l’herbe. Le vent couche les fleurs, les buissons et les arbres. Fagot, petit tas, séchoir, aire et pierre de taille attendent.

| Id | Prop | Tris | Quads |
| -- | ---- | ---: | ----: |
| `r8-h1` `r8-h2` `r8-h3` | Hutte | 900 | 450 |
| `r8-f1` | Foyer | 700 | 350 |
| `r8-s1` | Fagot | 280 | 140 |
| `r8-s2` | Tas de bûches | 420 | 210 |
| `r8-s3` | Petit tas | 240 | 120 |
| `r8-s4` | Paniers | 220 | 110 |
| `r8-s5` | Séchoir | 360 | 180 |
| `r8-s6` | Aire de préparation | 280 | 140 |
| `r8-s7` | Pierre de taille | 180 | 90 |
| `r8-g1` `r8-g2` | Clairière, chemin | 0 | 0 |
| `r8-g3` `r8-r2` | Cailloux | 32 | 16 |
| `r8-l1` `r8-l2` | Colline, rivière | 0 | 0 |
| `r8-l3` | Rocher de rive | 200 | 100 |
| `r8-v1` | Arbre | 720 | 360 |
| `r8-v2` | Buisson | 280 | 140 |
| `r8-v3` | Touffe d’herbe | 8 | 4 |
| `r8-v4` | Fleurs | 48 | 24 |
| `r8-r1` | Gros bloc | 280 | 140 |
| `r8-c1` `r8-c2` | Ciel, lumière | 0 | 0 |

## Abris

![r8-h1 — hutte gauche, peau au flanc](r8-h1-hutte-gauche.png)

[`r8-h1`](r8-h1-hutte-gauche.png) — hutte gauche. Dôme de chaume, armature bois, entrée sombre, peau claire au flanc. Sur cette fiche, la peau est à droite de l’entrée.  
Budget : **900 tris / 450 quads**. Environ 400 px au zoom camp. Coque, toit, armature, peau, porte.

![r8-h2 — hutte du fond, treillis](r8-h2-hutte-fond.png)

[`r8-h2`](r8-h2-hutte-fond.png) — hutte du fond. Plus compacte, treillis de bois visible, pas de peau.  
Budget : **900 tris / 450 quads**. Même plafond que les autres huttes. Le treillis reste dans ce volume.

![r8-h3 — hutte droite, peau sur le toit](r8-h3-hutte-droite.png)

[`r8-h3`](r8-h3-hutte-droite.png) — hutte droite. Peau brune posée sur le toit, chaume dessous.  
Budget : **900 tris / 450 quads**. Même plafond que les autres huttes. La peau de toit reste dans ce volume.

## Feu

![r8-f1 — foyer](r8-f1-foyer.png)

[`r8-f1`](r8-f1-foyer.png) — foyer. Cercle de pierres, bois croisé, sans flammes. Fiche de modelage : le feu et la fumée restent hors mesh. Dans la maquette, ils brûlent en particules w3dts.  
Budget : **700 tris / 350 quads**. Pierres instanciées, bois. Flammes et fumée hors mesh.

## Stocks et travail

![r8-s1 — fagot](r8-s1-fagot.png)

[`r8-s1`](r8-s1-fagot.png) — fagot. Bûches liées, prêt à porter, sans porteur.  
Budget : **280 tris / 140 quads**. Six à huit bûches du même mesh.

![r8-s2 — tas de bûches](r8-s2-tas-buches.png)

[`r8-s2`](r8-s2-tas-buches.png) — tas de bûches du camp. Gros stock empilé, liens visibles.  
Budget : **420 tris / 210 quads**. Une dizaine de bûches + liens. Même mesh de bûche que `r8-s1`.

![r8-s3 — petit tas de bois](r8-s3-tas-bois.png)

[`r8-s3`](r8-s3-tas-bois.png) — tas près de la hutte. Plus petit, un seul lien.  
Budget : **240 tris / 120 quads**. Moins de bûches que `r8-s2`. Même mesh de bûche.

![r8-s4 — paniers](r8-s4-paniers.png)

[`r8-s4`](r8-s4-paniers.png) — deux paniers tressés. L’un plus bas et large, l’autre plus haut.  
Budget : **220 tris / 110 quads**. Deux volumes tressés, lecture simple.

![r8-s5 — séchoir](r8-s5-sechoir.png)

[`r8-s5`](r8-s5-sechoir.png) — séchoir. Cadre en A, quatre poissons.  
Budget : **360 tris / 180 quads**. Cadre en A + 4 poissons.

![r8-s6 — aire de préparation](r8-s6-aire-preparation.png)

[`r8-s6`](r8-s6-aire-preparation.png) — aire de préparation. Peau, bol, pièces orange, petit outil.  
Budget : **280 tris / 140 quads**. Peau, bol, nourriture, outil.

![r8-s7 — pierre de taille](r8-s7-pierre-taille.png)

[`r8-s7`](r8-s7-pierre-taille.png) — pierre de taille. Bloc clair, percuteur, éclats.  
Budget : **180 tris / 90 quads**. Bloc + percuteur.

## Sol du camp

![r8-g1 — clairière](r8-g1-clairiere.png)

[`r8-g1`](r8-g1-clairiere.png) — clairière. Pastille de terre battue, taches, cailloux, bord irrégulier.  
Budget : **0 tris / 0 quad**. La clairière est la peinture du heightfield, pas un mesh de prop.

![r8-g2 — chemin](r8-g2-chemin.png)

[`r8-g2`](r8-g2-chemin.png) — chemin. Bande plus sombre, traces d’usure.  
Budget : **0 tris / 0 quad**. Le chemin est la peinture du heightfield, pas un mesh de prop.

![r8-g3 — cailloux du camp](r8-g3-cailloux-camp.png)

[`r8-g3`](r8-g3-cailloux-camp.png) — cailloux du camp. Galets gris et beige, lisses. Même famille que `r8-r2`.  
Budget : **32 tris / 16 quads** par caillou. Environ 20 px au zoom camp. Mesh partagé avec `r8-r2`.

## Lieu

![r8-l1 — colline](r8-l1-colline.png)

[`r8-l1`](r8-l1-colline.png) — colline. Pastille d’herbe, volume doux, quelques fleurs. Échantillon, pas le relief de vallée.  
Budget : **0 tris / 0 quad**. La colline est le heightfield, pas un mesh de prop.

![r8-l2 — rivière](r8-l2-riviere.png)

[`r8-l2`](r8-l2-riviere.png) — rivière. Tuile d’eau bleue et berges de terre. Échantillon, pas le tracé de vallée.  
Budget : **0 tris / 0 quad**. La rivière est le mesh d’eau, pas un prop. Berges dans le heightfield.

![r8-l3 — rocher de rive](r8-l3-rocher-rive.png)

[`r8-l3`](r8-l3-rocher-rive.png) — rocher de lit et de rive. Galet large et plat, plus bas que la pierre de taille.  
Budget : **200 tris / 100 quads**. Plus plat que `r8-r1`.

## Végétation

![r8-v1 — arbre](r8-v1-arbre.png)

[`r8-v1`](r8-v1-arbre.png) — arbre. Tronc brun, houppier rond, racines visibles. Un exemplaire, pas la densité de `r8`.  
Budget : **720 tris / 360 quads**. Tronc + houppier lisse + racines courtes. Mesh partagé. Densité B : petite forêt mixte avec le sapin `r8-v8`, sous la densité de `r8`.

![r8-v2 — buisson](r8-v2-buisson.png)

[`r8-v2`](r8-v2-buisson.png) — buisson. Volume rond, sans tronc.  
Budget : **280 tris / 140 quads**. Volume rond, sans tronc. Mesh partagé.

![r8-v3 — touffe d’herbe](r8-v3-herbe.png)

[`r8-v3`](r8-v3-herbe.png) — touffe d’herbe. Lames simples, plus hautes que la nappe de prairie. Utile près de l’eau.  
Budget : **8 tris / 4 quads**. Touffe actuelle du champ. Une touffe d’eau peut monter à 16 tris / 8 quads. Le coût vient du nombre d’instances, pas de la touffe.

![r8-v4 — fleurs](r8-v4-fleurs.png)

[`r8-v4`](r8-v4-fleurs.png) — fleurs. Groupe blanc et jaune. Plus marguerite que les points de `r8`.  
Budget : **48 tris / 24 quads**. Groupe court, pas les marguerites peintes. Densité de `r8` écartée.

## Rochers hors camp

![r8-r1 — gros bloc](r8-r1-gros-bloc.png)

[`r8-r1`](r8-r1-gros-bloc.png) — gros bloc gris. Silhouette simple, plus facettée que les blocs lisses de `r8`.  
Budget : **280 tris / 140 quads**. Silhouette douce. Mesh partagé.

![r8-r2 — cailloux](r8-r2-cailloux.png)

[`r8-r2`](r8-r2-cailloux.png) — cailloux de chemin et de berge. Galets épars, gris et beige.  
Budget : **32 tris / 16 quads** par caillou. Mesh partagé avec `r8-g3`.

## Hors fiches

- Personnages, plus tard. Pas de budget tri / quad pour l’instant.
- Ciel `r8-c1` et lumière `r8-c2` : encore à générer. Budget mesh : 0.
- Densité de `r8` : écartée pour la maquette.
- Étape 1 : les fiches restent une aide à la lecture. Les GLB `r8` du blocking entrent dans la scène w3dts.
