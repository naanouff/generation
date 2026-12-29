# Prompts Gemini — corps types des habitants

Étape 1. Ces fiches isolent les six corps types proposés pour les habitants. Elles aident à lire la DA et à préparer le modelage. Elles ne sont pas des assets du jeu. Dans la maquette, les six habitants portent les GLB issus de ces corps. Ils marchent, puis jouent l’idle de respiration, retargeté depuis l’homme adulte. Les adolescents et les enfants sont réduits.

Cible peinte : [illustrations/03-planche-personnages.jpg](illustrations/03-planche-personnages.jpg).  
Runtime : [illustrations/runtime/r5-personnages.jpg](illustrations/runtime/r5-personnages.jpg).  
Lissage : [illustrations/runtime/r8-relance-b-lisse.jpg](illustrations/runtime/r8-relance-b-lisse.jpg).  
Assets isolés : [prompts-gemini-assets-r8.md](prompts-gemini-assets-r8.md).

Les vêtements, le métier et l’outil viendront plus tard, par-dessus ces corps. Les six corps partagent le même squelette humanoïde. Les proportions suivent l’âge et le sexe.

## Mode d’emploi

1. Joindre `illustrations/03-planche-personnages.jpg` et `illustrations/runtime/r5-personnages.jpg` comme référence de look, de palette et de proportions. Joindre `r8` seulement pour le lissage des surfaces.
2. Coller le **socle commun**, puis un prompt.
3. Générer une image à la fois.
4. Fond blanc uni. Un seul corps. Aucun vêtement de camp, aucun outil, aucun métier.
5. Juger : habitant stylisé, proportions d’âge lisibles, mains capables de tenir un outil, même famille que `03` et `r5`.

Ne pas demander de logo, de personnage ou de monde Nintendo. Seulement un langage visuel coloré, simplifié, accueillant.

## Socle commun

À coller en tête de chaque prompt :

```text
Fiche de modelage d’un habitant de jeu 3D stylisé, un seul personnage, centré, en pied.
Fond blanc uni, sans décor, sans sol de vallée, sans ciel, sans camp, sans objet.
Look des planches 03 et r5 : volumes doux, surfaces lisses, sans facettes low-poly, coloré, simplifié, accueillant, dans l’esprit des jeux Nintendo, sans copier aucun personnage, logo, costume ou lieu Nintendo existant.
Personnage stylisé et simplifié. Tête légèrement grande, visage lisible, mains simples avec doigts séparés. Pas un bonhomme bâton, pas un mannequin réaliste, pas d’ultra-réalisme, pas de pores, pas de musculature détaillée.
Corps de base sans vêtement de camp. Short de modelage uni, beige clair, près du corps. Pas de fourrure, pas de pagne, pas de botte, pas de collier, pas d’outil.
Pose de modelage : T-pose, bras à l’horizontale, paumes vers le bas, pieds un peu écartés.
Planche en trois vues du même personnage, même échelle : face, profil, dos.
Ombres simples sous les pieds seulement.
Peau chaude, cheveux simples. Matériaux mats, peu de texture, lecture immédiate.
Pas d’interface, pas de texte, pas de HUD, pas de watermark, pas de cadre, pas de socle de musée.
```

## Homme

### `corps-h-adulte` — Homme adulte

```text
Un homme adulte, corps de base, short de modelage uni.
Stature de référence. Épaules un peu plus larges que les hanches. Visage d’adulte, mâchoire douce, sans barbe lourde.
Même famille de formes que l’homme adulte des planches 03 et r5, sans vêtement de métier.
Pas d’autre personnage, pas d’outil, pas de camp.
```

### `corps-h-adolescent` — Homme adolescent

```text
Un adolescent garçon, corps de base, short de modelage uni.
Plus petit que l’homme adulte, encore étroit d’épaules, visage jeune, pas un enfant, pas un adulte.
Tête un peu plus grande que celle de l’adulte, en proportion.
Pas d’autre personnage, pas d’outil, pas de camp.
```

### `corps-h-enfant` — Garçon enfant

```text
Un garçon enfant du camp, corps de base, short de modelage uni.
Plus petit que l’adolescent. Tête plus grande, membres plus courts, proportions d’enfant stylisé.
Même famille de formes que l’enfant des planches 03 et r5, sans vêtement de camp.
Pas d’autre personnage, pas d’outil, pas de camp.
```

## Femme

### `corps-f-adulte` — Femme adulte

```text
Une femme adulte, corps de base, short de modelage uni.
Stature de référence, un peu moins large d’épaules que l’homme adulte. Visage d’adulte.
Même famille de formes que la femme adulte des planches 03 et r5, sans vêtement de métier.
Pas d’autre personnage, pas d’outil, pas de camp.
```

### `corps-f-adolescente` — Femme adolescente

```text
Une adolescente fille, corps de base, short de modelage uni.
Plus petite que la femme adulte, silhouette encore jeune, visage jeune, pas une enfant, pas une adulte.
Tête un peu plus grande que celle de l’adulte, en proportion.
Pas d’autre personnage, pas d’outil, pas de camp.
```

### `corps-f-enfant` — Fille enfant

```text
Une fille enfant du camp, corps de base, short de modelage uni.
Plus petite que l’adolescente. Tête plus grande, membres plus courts, proportions d’enfant stylisé.
Même famille de formes que l’enfant des planches 03 et r5, sans vêtement de camp.
Pas d’autre personnage, pas d’outil, pas de camp.
```

## Lecture

Une fiche sert à juger un corps type. Elle ne porte ni métier, ni ère, ni vêtement.

Échelle relative, à lire d’une fiche à l’autre :

| Id | Stature | Tête |
| -- | ------: | ---- |
| `corps-h-adulte` `corps-f-adulte` | 1 | référence |
| `corps-h-adolescent` `corps-f-adolescente` | un peu sous l’adulte | un peu plus grande |
| `corps-h-enfant` `corps-f-enfant` | nettement plus petit | plus grande |

Le short de modelage garde la fiche comme base de vêtement. Les habits d’ère viendront ensuite, un jeu à la fois.

## Planches reçues

Six fiches sont rangées dans [illustrations/corps-types/](illustrations/corps-types/README.md), une par corps type. Chaque planche est aussi découpée en face, profil et arrière.

![corps-h-adulte](illustrations/corps-types/corps-h-adulte.png)

![corps-f-adulte](illustrations/corps-types/corps-f-adulte.png)

![corps-h-enfant](illustrations/corps-types/corps-h-enfant.png)

## Hors prompts

- Vêtements néolithiques, puis des ères suivantes.
- Métiers `r8-p1` à `r8-p5`.
- Rig, skinning, essai Meshy.
- Pose des GLB dans la maquette.
