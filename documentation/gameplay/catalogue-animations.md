# Catalogue des animations des habitants

**Étape :** 2 — maquette gameplay  
**Plan :** [banque-animation.md](banque-animation.md)  
**Sprint :** [sprint-banque-animation.md](sprint-banque-animation.md)  
**Modèles :** [../mocup/models/README.md](../mocup/models/README.md)  
**Dossier :** [README.md](README.md)

Inventaire des clips. La source Meshy [`friendly-3d-character-animate.glb`](../mocup/models/friendly-3d-character-animate.glb) compte 35 clips. La banque runtime [`public/models/anim-banque.glb`](../../public/models/anim-banque.glb) en garde 19, en place, toutes jouées. Chaque corps ajoute son `Walking` natif. Le mapping de lecture reste dans [banque-animation.md](banque-animation.md).

## Vue d’ensemble

```mermaid
flowchart TB
  Source["Source Meshy — 35 clips"]
  Banque["Banque runtime — 19 clips en place"]
  Natif["Walking natif — six corps"]
  Hors["Absents de la banque — 16 clips"]

  Source --> Banque
  Source --> Hors
  Natif --> Lecture["Lecture dans la vallée"]
  Banque --> Lecture

  Banque --> Marche["Marche"]
  Banque --> Course["Course"]
  Banque --> Virage["Virage"]
  Banque --> Attente["Attente"]
  Banque --> Travail["Travail"]

  Hors --> Root["Root motion"]
  Hors --> Ton["Hors ton"]
  Hors --> Retarget["Écarté au retarget"]
  Hors --> WalkingSrc["Walking source"]
  WalkingSrc --> Natif
```

## Clips joués

`Walking` vient du GLB de chaque corps. Les autres clips joués viennent de la banque, retargetés sur les six binds.

| Catégorie | Clip | Quand |
| --------- | ---- | ----- |
| Marche | `Walking` | variante native, six corps |
| Marche | `Casual_Walk` | locomotion, vitesse de marche |
| Marche féminine | `Walking_Woman` | corps `corps-f-*` |
| Marche enfant | `Skip_Forward` | corps enfant, avec `Walking` |
| Marche blessée | `Injured_Walk` | santé sous 50 |
| Course | `Running` | locomotion, vitesse de course |
| Course | `Run_02` | locomotion, vitesse de course |
| Course | `Run_03` | locomotion, vitesse de course |
| Sommeil | `Sleep_Normally` | couché sur le dos, banque des métiers |
| Virage | `Idle_Turn_Left` | pivot sur place |
| Virage | `Idle_Turn_Right` | pivot sur place |
| Attente | `Idle_3` | Wait, enchaînée en fin de clip |
| Attente | `Idle_4` | Wait, enchaînée en fin de clip |
| Attente | `Idle_7` | Wait, enchaînée en fin de clip |
| Attente | `Idle_9` | Wait, enchaînée en fin de clip |
| Attente | `Long_Breathe_and_Look_Around` | Wait, enchaînée en fin de clip |
| Attente | `Short_Breathe_and_Look_Around` | Wait, enchaînée en fin de clip |
| Travail | `coupe_arbre_hache` | bois, à l’arrêt sur le gisement |
| Travail | `Heavy_Hammer_Swing` | pierre, à l’arrêt sur le gisement |
| Travail | `Attack` | construction, sur le chantier |
| Travail | `Collect_Object` | baies et champignons, à l’arrêt |
| Travail | `Pull_Radish` | carottes, à l’arrêt |

Pierre, chasse, séchoir et construction restent en Wait. Les enfants ne travaillent pas. Les clips de travail sont quand même retargetés sur les six binds.

```mermaid
flowchart LR
  subgraph Marche
    Walking["Walking natif"]
    Casual_Walk
    Walking_Woman
    Skip_Forward
    Injured_Walk
  end

  subgraph Course
    Running
    Run_02
    Run_03
  end

  subgraph Virage
    Idle_Turn_Left
    Idle_Turn_Right
  end

  subgraph Attente
    Idle_3
    Idle_4
    Idle_7
    Idle_9
    Long_Breathe_and_Look_Around
    Short_Breathe_and_Look_Around
  end

  subgraph Travail
    Attack
    Collect_Object
    Pull_Radish
  end
```

## Clips des cut scenes

Trois gestes de l’auteur, reçus le 31 déc. 2026 dans [`anim-scenes-source.glb`](../mocup/models/anim-scenes-source.glb). La source compte sept clips ; les quatre autres (`Running`, `Walking`, `Collect_Object`, `Pull_Radish`) étaient déjà là. La banque runtime [`anim-scenes.glb`](../../public/models/anim-scenes.glb) pèse 208 Ko, sans les doigts. Tous les corps les connaissent, et le [studio](../studio.md) les propose dans la liste des clips. Le jeu ne les joue pas encore. Les deux derniers du tableau viennent de Mixamo, dans [`anim-mixamo.glb`](../../public/models/anim-mixamo.glb).

| Clip | Durée | Ce qu’on voit | Plans de l’[intro](../gdd/storyboard.md#intro--la-descente) proposés |
| ---- | ----- | ------------- | ---------------- |
| `Sit_Cross_Legged_on_Floor` | 2,5 s | Assis en tailleur, mains sur les genoux, presque immobile | `intro-05`, Awa et la braise |
| `CrouchLookAroundBow` | 5,8 s | Accroupi, une main en avant, regarde autour de lui | `intro-05`, Tor tend les brindilles ; `intro-08`, Tor au bord de l’eau |
| `Female_Crouch_Pick_Fruit_Basket_Stand` | 7,1 s | Debout, pose un genou, ramasse de la main droite, se relève | `intro-09`, poser les affaires ; scène de découverte des graines |
| `Sitting_Idle` | 9 s | Assis au sol, un genou relevé, l’avant-bras posé dessus | `intro-03`, Tor dans la neige |
| `Kneeling` | 4,7 s | Un genou à terre, les bras croisés sur l’autre | `intro-02`, Awa devant le foyer |

- Aucun des trois ne montre le passage de debout à assis ou accroupi, sauf la cueillette : couper sur le plan, ou laisser le fondu court.
- Dans la cueillette, la main droite ramasse. Le panier du studio se tient aussi à droite : il suit la main jusqu’au sol.
- Ces gestes viennent d’un corps plus petit. [`aboveGround.ts`](../../src/mocup/blockout/aboveGround.ts) relève le bassin image par image pour que ni pied ni genou ne passe sous le sol.

## Clips hors lecture

Présents dans la source, absents de la banque runtime. `Walking` source cède la place au `Walking` natif de chaque corps. Les autres restent hors lecture. `Confident_Strut`, `Proud_Strut` et `run_fast_5_inplace` en sont sortis : bras pliés ou buste raide.

| Catégorie | Clip | Motif |
| --------- | ---- | ----- |
| Marche source | `Walking` | chaque corps lit son `Walking` natif |
| Root motion | `Limping_Walk` | déplacement racine |
| Root motion | `run_fast_5` | déplacement racine |
| Root motion | `Walk_Turn_Left` | déplacement racine |
| Root motion | `Walk_Turn_Right` | déplacement racine |
| Root motion | `Walk_Turn_Right_Idle_Style` | déplacement racine |
| Root motion | `Run_Turn_Right` | déplacement racine |
| Joué | `Archery_Shot` | tir du chasseur, dans la banque runtime |
| Hors ton | `Archery_Shot_1` | arc, hors passe camp |
| Hors ton | `Archery_Shot_2` | arc, hors passe camp |
| Hors ton | `Archery_Shot_3` | arc, hors passe camp |
| Hors ton | `Weapon_Combo_2` | combo d’arme |
| Hors ton | `Standard_Forward_Charge_inplace` | charge |
| Retarget | `Alert_Quick_Turn_Right` | un seul côté, non joué |
| Écarté | `Confident_Strut` | bras pliés lus comme cassés |
| Écarté | `Proud_Strut` | buste raide, foulée trop lente |
| Écarté | `run_fast_5_inplace` | course trop accroupie |

`Running` existe aussi dans la source et se lit depuis la banque.

```mermaid
flowchart TB
  subgraph MarcheSource["Marche source"]
    Walking["Walking source"]
  end

  subgraph RootMotion["Root motion"]
    Limping_Walk
    run_fast_5
    Walk_Turn_Left
    Walk_Turn_Right
    Walk_Turn_Right_Idle_Style
    Run_Turn_Right
  end

  subgraph HorsTon["Hors ton"]
    Archery_Shot
    Archery_Shot_1
    Archery_Shot_2
    Archery_Shot_3
    Weapon_Combo_2
    Standard_Forward_Charge_inplace
  end

  subgraph Retarget["Écarté au retarget"]
    Alert_Quick_Turn_Right
  end

  subgraph LectureEcartee["Écarté à la lecture"]
    Confident_Strut
    Proud_Strut
    run_fast_5_inplace
  end
```
