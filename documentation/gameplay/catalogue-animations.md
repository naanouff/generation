# Catalogue des animations des habitants

**Étape :** 2 — maquette gameplay  
**Plan :** [banque-animation.md](banque-animation.md)  
**Sprint :** [sprint-banque-animation.md](sprint-banque-animation.md)  
**Modèles :** [../mocup/models/README.md](../mocup/models/README.md)  
**Dossier :** [README.md](README.md)

Inventaire des clips. La source Meshy [`friendly-3d-character-animate.glb`](../mocup/models/friendly-3d-character-animate.glb) compte 35 clips. La banque runtime [`public/models/anim-banque.glb`](../../public/models/anim-banque.glb) en garde 21, en place. La lecture en joue 20 ; `Confident_Strut` reste dans la banque, écarté parce que les bras pliés se lisent comme cassés. Chaque corps ajoute son `Walking` natif. Le mapping de lecture reste dans [banque-animation.md](banque-animation.md).

## Vue d’ensemble

```mermaid
flowchart TB
  Source["Source Meshy — 35 clips"]
  Banque["Banque runtime — 21 clips en place"]
  Natif["Walking natif — six corps"]
  Hors["Absents de la banque — 14 clips"]
  Ecarte["Écarté à la lecture — Confident_Strut"]

  Source --> Banque
  Source --> Hors
  Natif --> Lecture["Lecture dans la vallée"]
  Banque --> Lecture
  Banque --> Ecarte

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
| Marche | `Proud_Strut` | locomotion, vitesse de marche |
| Marche féminine | `Walking_Woman` | corps `corps-f-*` |
| Marche enfant | `Skip_Forward` | corps enfant, avec `Walking` |
| Marche blessée | `Injured_Walk` | santé sous 50 |
| Course | `Running` | locomotion, vitesse de course |
| Course | `Run_02` | locomotion, vitesse de course |
| Course | `Run_03` | locomotion, vitesse de course |
| Course | `run_fast_5_inplace` | locomotion, vitesse de course |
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
    Proud_Strut
    Walking_Woman
    Skip_Forward
    Injured_Walk
  end

  subgraph Course
    Running
    Run_02
    Run_03
    run_fast_5_inplace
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

## Clips hors lecture

Présents dans la source, absents de la banque runtime. `Walking` source cède la place au `Walking` natif de chaque corps. Les treize autres restent hors lecture. `Confident_Strut` est dans la banque, hors lecture : les coudes pliés se lisent comme un bras cassé.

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
| Lecture | `Confident_Strut` | dans la banque, bras pliés lus comme cassés |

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
  end
```
