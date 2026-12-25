# Prompts Gemini — assets isolés de `r8`

Étape 1. Ces images isolent chaque asset visible sur l’artwork de lissage. Elles aident à lire la DA. Elles ne sont pas des assets du jeu.

Inventaire : [illustrations/runtime/r8-inventaire.md](illustrations/runtime/r8-inventaire.md).  
Planche : [illustrations/runtime/r8-relance-b-lisse.jpg](illustrations/runtime/r8-relance-b-lisse.jpg).  
Fiches reçues : [illustrations/assets-r8/](illustrations/assets-r8/README.md).  
Personnages : [prompts-gemini-personnages.md](prompts-gemini-personnages.md).  
Ciel `r8-c1` et lumière `r8-c2` : fiches encore absentes.

## Mode d’emploi

1. Joindre `illustrations/runtime/r8-relance-b-lisse.jpg` comme référence de look, de palette et de formes.
2. Coller le **socle commun**, puis un prompt.
3. Générer une image à la fois.
4. Fond blanc uni. Un seul asset. Aucun habitant.
5. Les prompts de lieu, de sol, de ciel et de lumière montrent un échantillon isolé, cadré serré, toujours sur fond blanc.

Ne pas demander de logo, de personnage ou de monde Nintendo. Seulement un langage visuel coloré, simplifié, accueillant.

## Socle commun

À coller en tête de chaque prompt :

```text
Asset de jeu 3D stylisé, isolé, un seul objet, centré.
Fond blanc uni, sans décor, sans sol de vallée, sans ciel, sans autre objet.
Look de la planche r8 : volumes doux, surfaces lisses, sans facettes low-poly, coloré, simplifié, accueillant, dans l’esprit des jeux Nintendo, sans copier aucun personnage, logo, costume ou lieu Nintendo existant.
Vue 3/4 légèrement au-dessus, comme une fiche d’asset. Ombres simples sous l’objet seulement.
Époque : petit camp néolithique. Matériaux mats, peu de texture, lecture immédiate.
Aucun personnage, aucune main, aucun habitant, aucune silhouette humaine.
Pas d’interface, pas de texte, pas de HUD, pas de watermark, pas de cadre, pas de socle de musée.
```

## Abris

### `r8-h1` — Hutte gauche

```text
Une hutte néolithique isolée, dôme de chaume beige, armature de bois visible, entrée sombre, peau claire accrochée au flanc.
Même famille de formes que la hutte de gauche de r8.
Pas de panier, pas de personnage, pas de camp autour.
```

### `r8-h2` — Hutte du fond

```text
Une hutte néolithique isolée, plus petite, dôme de chaume, armature de bois bien lisible, entrée sombre.
Même famille de formes que la hutte du fond de r8.
Pas de tas de bois, pas de personnage, pas de camp autour.
```

### `r8-h3` — Hutte droite

```text
Une hutte néolithique isolée, dôme de chaume, peau brune posée sur le toit, entrée sombre.
Même famille de formes que la hutte de droite de r8.
Pas de personnage, pas de camp autour.
```

## Feu

### `r8-f1` — Foyer central

```text
Un foyer de camp isolé : cercle de pierres grises, bois croisé, sans flammes, sans fumée.
Même lecture que le feu central de r8, plus simple à modeler.
Pas de personnage, pas de hutte, pas d’herbe autour.
```

## Stocks et travail

### `r8-s1` — Fagot de bois

```text
Un fagot de bûches isolé, bois brun, liens simples, prêt à être porté.
Même lecture que le fagot de r8, sans porteur.
Pas de personnage, pas de bras, pas d’épaule.
```

### `r8-s2` — Tas de bûches du camp

```text
Un tas de bûches isolé, bois brun empilé, liens visibles.
Même lecture que le stock au centre du camp de r8.
Pas de personnage, pas de sol de clairière autour.
```

### `r8-s3` — Tas de bois près de la hutte

```text
Un petit tas de bois isolé, bûches brunes, plus compact que le stock central.
Même lecture que le bois près de la hutte du fond de r8.
Pas de hutte, pas de personnage.
```

### `r8-s4` — Paniers tressés

```text
Deux paniers tressés isolés, fibres beige, volumes simples, posés côte à côte.
Même lecture que les paniers devant la hutte gauche de r8.
Pas de hutte, pas de personnage, pas de nourriture.
```

### `r8-s5` — Séchoir à poissons

```text
Un séchoir isolé : cadre de bois en A, quatre poissons suspendus.
Même lecture que le séchoir de r8.
Pas de personnage, pas de rivière, pas de camp autour.
```

### `r8-s6` — Aire de préparation

```text
Une aire de préparation isolée : peau brune étalée, quelques pièces de nourriture orange, un petit bol.
Même lecture que l’aire de travail à droite du camp de r8.
Pas de personnage, pas de hutte, pas d’herbe autour.
```

### `r8-s7` — Pierre de taille

```text
Une pierre de taille isolée, bloc gris clair, surface de travail simple, un percuteur posé à côté.
Même lecture que la pierre devant la hutte du fond de r8.
Pas de personnage, pas de hutte.
```

## Sol du camp

### `r8-g1` — Clairière

```text
Un échantillon isolé de terre battue de clairière, taches chaudes, bord irrégulier, cadré serré.
Même lecture que le sol du camp de r8.
Pas de hutte, pas de personnage, pas d’herbe haute autour. Fond blanc hors de l’échantillon.
```

### `r8-g2` — Chemin

```text
Un échantillon isolé de chemin de terre, bande usée, teinte plus sombre que la clairière, cadré serré.
Même lecture que le chemin de r8.
Pas de personnage, pas de camp. Fond blanc hors de l’échantillon.
```

### `r8-g3` — Cailloux du camp

```text
Quelques petits cailloux isolés, gris et beige, tailles proches, posés ensemble.
Même lecture que les cailloux épars du camp de r8.
Pas de personnage, pas de chemin autour.
```

## Lieu

### `r8-l1` — Colline

```text
Un échantillon isolé de colline douce, herbe verte, volume arrondi, cadré serré.
Même lecture que les collines de r8.
Pas d’arbre, pas de rivière, pas de camp. Fond blanc hors de l’échantillon.
```

### `r8-l2` — Rivière

```text
Un échantillon isolé de rivière, eau bleue lisse, berges de terre, cadré serré.
Même lecture que la rivière de r8.
Pas de personnage, pas de camp, pas d’arbre. Fond blanc hors de l’échantillon.
```

### `r8-l3` — Rocher de lit et de rive

```text
Un rocher isolé de lit ou de rive, gris, volume doux, un peu plus bas et plus large qu’un bloc de prairie.
Même lecture que les rochers dans l’eau et sur les berges de r8.
Pas d’eau autour, pas de personnage.
```

## Végétation

### `r8-v1` — Arbre

```text
Un arbre isolé, tronc brun, houppier rond et lisse, volumes doux.
Même lecture que les arbres de r8.
Pas de forêt, pas de personnage, pas d’herbe autour.
```

### `r8-v2` — Buisson

```text
Un buisson isolé, volume rond, vert, plus bas qu’un arbre, sans tronc visible.
Même lecture que les buissons de r8.
Pas de personnage, pas d’arbre voisin.
```

### `r8-v3` — Touffe d’herbe

```text
Une petite touffe d’herbe isolée, quelques lames simples, vert franc, plus haute près de l’eau dans r8.
Pas de prairie entière, pas de personnage. Fond blanc.
```

### `r8-v4` — Fleurs

```text
Un petit groupe isolé de fleurs simples, blanches et jaunes, tiges courtes.
Même lecture que les fleurs de r8.
Pas de prairie, pas de personnage. Fond blanc.
```

## Rochers hors camp

### `r8-r1` — Gros bloc gris

```text
Un gros rocher isolé, gris, volume doux, silhouette simple.
Même lecture que les gros blocs de r8.
Pas de personnage, pas d’herbe autour.
```

### `r8-r2` — Cailloux de chemin et de berge

```text
Quelques cailloux isolés de chemin ou de berge, gris et beige, plus petits que les gros blocs.
Même lecture que les cailloux de r8.
Pas de personnage, pas de rivière autour.
```

## Ciel et lumière

### `r8-c1` — Ciel

```text
Un échantillon isolé de ciel clair, bleu doux, quelques nuages légers, cadré serré.
Même lecture que le ciel de r8.
Pas de colline, pas de camp. Fond blanc hors de l’échantillon.
```

### `r8-c2` — Lumière de jour

```text
Une fiche de lumière isolée : un volume simple neutre, éclairé par un soleil de jour, ombre simple portée sur le blanc.
Même lecture de lumière que r8 : clair, lisible, sans dramatiser.
Pas de personnage, pas de camp, pas de texte.
```

## Planches reçues

Vingt-trois fiches sont rangées dans [illustrations/assets-r8/](illustrations/assets-r8/README.md), une par asset hors habitants, hors ciel et hors lumière.

![r8-h1 — hutte gauche](illustrations/assets-r8/r8-h1-hutte-gauche.png)

![r8-f1 — foyer](illustrations/assets-r8/r8-f1-foyer.png)

![r8-v1 — arbre](illustrations/assets-r8/r8-v1-arbre.png)

## Hors prompts

- Personnages `r8-p1` à `r8-p5` : métiers plus tard. Corps types : [prompts-gemini-personnages.md](prompts-gemini-personnages.md).
- Densité d’arbres, d’herbe et de fleurs de `r8` : écartée pour la maquette. Ces prompts isolent un exemplaire, pas la densité de la planche.
- Ciel `r8-c1` et lumière `r8-c2` : prompts prêts, fiches encore absentes.
