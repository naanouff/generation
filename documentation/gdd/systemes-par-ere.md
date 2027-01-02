# Liste de développement — systèmes par ère

**Statut :** proposition, à ajuster à l’étape 4  
**Date :** 29 déc. 2026  
**Étape :** 3, pour servir à l’étape 4  
**GDD :** [gdd.md](gdd.md)  
**Inventaire :** [annexe-assets-systemes.md](annexe-assets-systemes.md)  
**Assets :** [assets-par-ere.md](assets-par-ere.md)

L’annexe dit ce que le jeu demande, par famille. Cette liste dit quoi développer, ère par ère, et dans quel ordre. Un système est rangé dans l’ère où il devient nécessaire. Les ères suivantes s’en servent, sans ligne nouvelle.

## Comment lire

- **Règle** : ce que le joueur vit, en une phrase. Les chiffres viennent aux étapes 4 et 6.
- **Sert à** : le nœud de l’[arbre](gdd.md#7-arbre-des-technologies), ou l’usage s’il n’y a pas de nœud.
- **Type** : **Moteur**, un code nouveau. **Extension**, une règle de plus dans un moteur présent. **Contenu**, des données et des textes sur un moteur prêt.
- **Dépend de** : les systèmes à avoir avant.
- **Taille** : petit, une règle ; moyen, un module avec ses tests ; gros, plusieurs modules, ou la simulation, l’écran et la sauvegarde à la fois. **Estimation**.
- **Priorité 1** : l’ère ne se joue pas sans lui. **2** : bonus, confort, profondeur. **3** : peut attendre.
- **État** : comme dans l’[annexe](annexe-assets-systemes.md#comment-lire).

Les numéros commencent par `S`, pour ne pas les confondre avec ceux des assets.

## Bilan

| Ère | Lignes | Existe | Partiel | À faire | Moteurs restants | Extensions | Contenus | Gros |
| --- | ------ | ------ | ------- | ------- | ---------------- | ---------- | -------- | ---- |
| Socle commun | 24 | 12 | 5 | 7 | 10 | 2 | 0 | 3 |
| Néolithique | 25 | 17 | 2 | 6 | 1 | 5 | 2 | 1 |
| Village agricole | 15 | 0 | 0 | 15 | 5 | 4 | 6 | 3 |
| Âge des métaux | 13 | 0 | 0 | 13 | 2 | 5 | 6 | 1 |
| Âge du fer | 10 | 0 | 0 | 10 | 2 | 2 | 6 | 1 |
| Cité antique | 16 | 0 | 1 | 15 | 6 | 5 | 5 | 3 |
| Moyen Âge | 11 | 0 | 0 | 11 | 1 | 4 | 6 | 1 |
| Époque moderne | 11 | 0 | 0 | 11 | 1 | 3 | 7 | 1 |
| Âge industriel | 11 | 0 | 0 | 11 | 4 | 3 | 4 | 3 |
| Âge spatial | 9 | 0 | 0 | 9 | 2 | 4 | 3 | 1 |
| Voie : vapeur | 3 | 0 | 0 | 3 | 0 | 0 | 3 | 0 |
| Voie : pétrole | 3 | 0 | 0 | 3 | 0 | 0 | 3 | 0 |
| Voie : plasma | 3 | 0 | 0 | 3 | 0 | 0 | 3 | 0 |
| Voie : atome | 3 | 0 | 0 | 3 | 0 | 0 | 3 | 0 |
| **Total** | **157** | **29** | **8** | **120** | **34** | **37** | **57** | **18** |

« Moteurs restants », « Extensions », « Contenus » et « Gros » ne comptent que ce qui n’existe pas encore.

**Ce que le bilan montre.** Le socle et le néolithique demandent à eux deux 11 des 34 moteurs restants. Ensuite, les gros changements viennent par vagues : le village (5 moteurs : terre, troupeau, carte), la cité (6 : familles, foule, commerce, eau) et l’industriel (4 : quartiers, pollution, réseau). Entre ces vagues, le contenu domine : une crise ou un ouvrage d’ouverture se décrit sur un moteur déjà prêt.

L’interface reste dans la [section 6 de l’annexe](annexe-assets-systemes.md#6-interface).

## Ce qui tient le reste

Les systèmes encore incomplets dont le plus de lignes dépendent :

| Système | Attendu par | État |
| ------- | ----------- | ---- |
| `SO-17` Moteur de crises | 15 lignes | **Partiel** |
| `SO-18` Mémoire des choix | 13 lignes | **Partiel** |
| `SN-20` Recettes et chaînes | 11 lignes | **Existe** |
| `SO-15` Passage d’ère | 10 lignes | **Partiel** |
| `SI-05` Choix de la voie | 10 lignes | **À faire** |
| `SV-01` Agriculture | 8 lignes | **À faire** |
| `SO-14` Arbre des technologies | 7 lignes | **Partiel** |

```mermaid
flowchart LR
  Annees["SO-11 Années"] --> Passage["SO-15 Passage d’ère"]
  Arbre["SO-14 Arbre"] --> Passage
  Passage --> Saut["SO-16 Saut"]
  Annees --> Crises["SO-17 Crises"] --> Memoire["SO-18 Mémoire"] --> Saut
  Recettes["SN-20 Recettes"] --> Metal["SM-02 Fonte"] --> Forge["SF-01 Forge"]
  Recettes --> Eau["SC-12 Force de l’eau"] --> Machine["SE-05 Vapeur"] --> Usine["SI-02 Usine"]
  Vallee["SO-13 Description"] --> Carte["SV-11 Carte"] --> Mines["SM-01 Mines"] --> Metal
  Eau --> Reseau["SI-06 Réseau"] --> Lune["SS-01 Programme lunaire"]
  Usine --> Reseau
  Saut --> Famille["SC-01 Famille"] --> Quartier["SI-01 Quartier"]
```

**Déjà favorable dans le code.** L’état de la partie est une donnée simple, donc facile à enregistrer. Chaque atelier porte déjà sa recette. Chaque habitant a déjà une valeur de chaleur pour ses vêtements, à zéro. Le moteur de crises accepte plusieurs événements.

**Ce qui résiste.** Un événement ne se produit qu’une fois par partie : il doit pouvoir revenir chaque année. La saison se lit sur le numéro du jour, sans année. La rivière est écrite à la fois dans le terrain et dans les shaders.

## Par où commencer

**Proposition.** Cinq lots, en volumes gris, dans l’ordre de l’[annexe](annexe-assets-systemes.md#8-par-où-commencer-à-létape-4) :

| Lot | Systèmes | C’est fini quand |
| --- | -------- | ---------------- |
| 1. La partie qui dure | `SO-10`, `SO-11`, `SO-12`, `SO-22`, `SN-10`, `SN-11`, `SN-12` | On rejoue plusieurs années, on ferme le navigateur, on reprend, un enfant est devenu adulte |
| 2. L’arbre et le passage | `SO-13`, `SO-14`, `SO-15`, `SN-09`, `SN-20` | Un nœud s’ouvre par le travail, le palier se tient ou retombe |
| 3. La fin du néolithique | `SN-13`, `SN-14`, `SN-15`, `SN-16`, `SN-17`, `SN-18`, `SN-23` | Quatre habitants vêtus tiennent une année et bâtissent le premier grenier |
| 4. Le premier choix qui reste | `SO-17`, `SO-18`, `SN-24` | La berge nue se voit encore l’année suivante |
| 5. Le premier saut | `SO-20`, `SO-16` | Les descendants arrivent, une ruine et un récit rappellent la première ère |

Le village suit, avec l’agriculture d’abord.

**Trois points à traiter tôt**, même si leur ère est loin :

- **La foule** (`SC-03`) : essayer 40, puis 300 habitants à l’écran dès l’étape 4. Le résultat décide de la cité. Essayé jusqu’à 100 : [mesures](../blocking/sprint-fin-neolithique.md#seconde-passe).
- **Le compte de la vallée** (`SO-22`), dès le premier lot : « Vallée intacte » se juge depuis le premier feu. Ce qui n’est pas compté dès le début ne se rattrape pas.
- **La sauvegarde** (`SO-10`) : la faire en premier. Chaque système ajouté ensuite s’y range au fur et à mesure.

---

## 1. Socle commun

Ce qui porte toutes les ères. Rien d’autre ne tient sans les lignes de priorité 1.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SO-01` | Noyau de simulation | Pas de temps, ordre des systèmes, commandes, modificateurs | Toutes les ères | Moteur | — | Gros | 1 | **Existe** |
| `SO-02` | Hasard à graine | La même graine rejoue la même partie | Toutes les ères | Moteur | `SO-01` | Petit | 1 | **Existe** |
| `SO-03` | Horloge et vitesses | Heure, jour, pause, x1, x2, x4 | Toutes les ères | Moteur | `SO-01` | Petit | 1 | **Existe** |
| `SO-04` | Caméra et sélection | Voir la vallée, choisir une cible, la contourer | Toutes les ères | Moteur | — | Moyen | 1 | **Existe** |
| `SO-05` | Déplacements | Chemins, évitement, gué, rivière gelée | Toutes les ères | Moteur | — | Gros | 1 | **Existe** |
| `SO-06` | Gestes et outils en main | Marche, course, travail, prises | Toutes les ères | Moteur | `SO-05` | Gros | 1 | **Existe** |
| `SO-07` | Météo, lumière et sol vivant | Pluie, neige, jour, nuit, saisons, chemins usés | Toutes les ères | Moteur | `SO-03` | Gros | 1 | **Existe** |
| `SO-08` | Journal, statistiques, version | Raconter et relire la partie | Toutes les ères | Moteur | `SO-01` | Moyen | 1 | **Existe** |
| `SO-09` | Mesure des performances | Images par seconde, mémoire | Toutes les ères | Moteur | — | Petit | 1 | **Existe** |
| `SO-10` | Sauvegarde | Enregistrer et relire toute la partie, avec un numéro de format | Une partie de dix heures | Moteur | `SO-01`, `SO-02` | Moyen | 1 | **Existe** |
| `SO-11` | Années qui continuent | Le printemps n’arrête plus la partie. Les quatre saisons reviennent, les événements aussi | Durées de tenue | Extension | `SO-03` | Moyen | 1 | **Existe** |
| `SO-12` | Échec et fin | Famine, exode, lignée sous le seuil. Fin racontée, jamais sèche | Toutes les ères | Extension | `SO-11` | Petit | 1 | **Partiel** |
| `SO-13` | Description unique de la vallée | Relief, rivière, gué, gisements et camp lus au même endroit, shaders compris | Lieu, puis graine | Moteur | — | Gros | 1 | **Existe** |
| `SO-14` | Arbre des technologies | Nœuds, prérequis, travail compté, ouverture, prévenir le joueur | Les 59 nœuds | Moteur | `SO-01` | Gros | 1 | **Partiel** |
| `SO-15` | Passage d’ère | Palier de population, durée tenue, reprise si le palier retombe, ouvrage d’ouverture | Les huit passages | Moteur | `SO-11`, `SO-14` | Moyen | 1 | **Partiel** |
| `SO-16` | Saut de générations | Nouveaux habitants, lignée, ouvrages gardés, réserve de départ, court récit | Les huit passages | Moteur | `SO-15`, `SO-18`, `SO-20`, `SN-12` | Gros | 1 | **À faire** |
| `SO-17` | Moteur de crises | Annonce, pause, deux options, coût annoncé avant le choix | Les neuf crises | Moteur | `SO-11` | Moyen | 1 | **Partiel** |
| `SO-18` | Mémoire des choix | Une trace reste, traverse le saut, et change un coût ou un risque plus tard | Les neuf crises | Moteur | `SO-17` | Moyen | 1 | **Partiel** |
| `SO-19` | Bonus d’ère en trois étapes | Avancer, échouer, recommencer dans l’ère, garder l’effet | Les neuf bonus | Moteur | `SO-14` | Moyen | 2 | **À faire** |
| `SO-20` | Ruines et réemploi | Un ouvrage remplacé reste, se voit et rend une part de sa matière | Toutes les ères | Moteur | `SN-03` | Moyen | 1 | **À faire** |
| `SO-21` | Paliers de bâtiment | Améliorer sur place : isolation, taille, rendement | Logements et ateliers | Extension | `SN-03`, `SO-14` | Moyen | 2 | **À faire** |
| `SO-22` | Compte de la vallée | Coupes, gibier, sol et eau, comparés à ce que la vallée peut absorber. Compte dès le premier jour | Vallée intacte, crises | Moteur | `SN-04` | Moyen | 1 | **Partiel** |
| `SO-23` | Générateur de vallées | Une graine remplit la description. Une vallée injouable est écartée | Une partie, une vallée | Moteur | `SO-02`, `SO-13` | Gros | 2 | **À faire** |
| `SO-24` | Son | Ambiances, travail, alertes, musique rare | Toutes les ères | Moteur | — | Moyen | 2 | **À faire** |

## 2. Néolithique

La maquette joue déjà la survie. Restent la famille qui grandit, l’arbre, et la fin de l’ère.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SN-01` | Habitants nommés et affectation | Un nombre de gens par poste, sept postes | Personne, jusqu’au fer | Moteur | `SO-01` | Moyen | 1 | **Existe** |
| `SN-02` | Besoins de survie | Faim, soif, froid, chaleur | Tous les besoins | Moteur | `SN-01` | Moyen | 1 | **Existe** |
| `SN-03` | Pose et chantiers | Choisir où bâtir, coût, points de travail, annulation | Hutte et tous les ouvrages | Moteur | `SO-05` | Moyen | 1 | **Existe** |
| `SN-04` | Gisements et plantes | Bois, pierre et flore qui s’épuisent, poussent et repoussent | Hache de pierre, Cueillette | Moteur | `SO-03` | Moyen | 1 | **Existe** |
| `SN-05` | Gibier et chasse | Bêtes qui fuient, traque, viande | Chasse à l’arc | Moteur | `SO-05` | Moyen | 1 | **Existe** |
| `SN-06` | Aliments et séchage | Rations et pertes propres à chaque aliment | Séchage | Moteur | `SN-02` | Moyen | 1 | **Existe** |
| `SN-07` | Feu et chaleur | Brûler du bois, chauffer autour du foyer | Feu | Moteur | `SN-02` | Petit | 1 | **Existe** |
| `SN-08` | Eau portée | Rivière, puits, jarres, gel | Eau portée, Poterie à la main | Moteur | `SN-02` | Petit | 1 | **Existe** |
| `SN-09` | Stockage par bâtiment | Capacité, aliments acceptés, avarie ralentie | Champ et grenier | Extension | `SN-03` | Petit | 1 | **Existe** |
| `SN-10` | Naissances | Un enfant entre vraiment au camp, si vivres, adultes et places tiennent | Palier de 4 habitants | Extension | `SO-11`, `SN-01` | Petit | 1 | **Existe** |
| `SN-11` | Âges de la vie | Grandir, travailler, vieillir, mourir | Toutes les ères | Extension | `SO-11`, `SN-01` | Moyen | 1 | **Existe** |
| `SN-12` | Lignée | Parents et enfants connus. Un descendant d’Awa et Tor se reconnaît | Saut, Le tison | Moteur | `SN-10`, `SN-11` | Moyen | 1 | **Existe** |
| `SN-13` | Accueil de gens de passage | Une venue certaine. Les nourrir et les loger, ou non. Ils laissent des graines ou des bêtes | Champ et grenier | Moteur | `SO-11`, `SN-01` | Moyen | 1 | **Partiel** |
| `SN-14` | Départs | On quitte une vie trop dure | Exode, palier perdu | Extension | `SN-15` | Petit | 1 | **Livré**, à juger en jouant |
| `SN-15` | Santé complète | Travail excessif, avarié, diversité, maladies nommées, soin | Toutes les crises de santé | Extension | `SN-02`, `SN-06` | Gros | 1 | **Livré**, à juger en jouant |
| `SN-16` | Vêtements | Une tenue par personne. La chaleur suit la matière. Elle s’use en 3 ans | Peaux | Extension | `SN-05`, `SN-20` | Petit | 1 | **Existe** |
| `SN-17` | Défrichage | Couper et dessoucher pour ouvrir une terre | Pierre polie, Champ et grenier | Extension | `SN-04`, `SO-14` | Petit | 1 | **Existe** |
| `SN-18` | Pêche | Un poste sur la berge, un poisson qui varie avec la saison et l’état de l’eau | Pêche | Extension | `SN-05`, `SO-14` | Moyen | 1 | **Existe** |
| `SN-19` | Équilibre du gibier | Les bêtes naissent, partent ou disparaissent selon la chasse et la forêt | Vallée intacte, Élevage | Extension | `SN-05`, `SO-11` | Moyen | 2 | **À faire** |
| `SN-20` | Recettes et chaînes | Une matière devient une autre, en plusieurs étapes et par plusieurs postes | Peaux, puis tous les ateliers | Extension | `SN-06`, `SN-09` | Moyen | 1 | **Existe** |
| `SN-21` | Domestication | Obtenir, garder un hiver, faire naître. Chaque étape peut échouer | Chien | Extension | `SO-19`, `SN-05` | Moyen | 2 | **À faire** |
| `SN-22` | Les morts du camp | Un mort se pose près du camp. Sa tombe garde son nom | Mémoire du lieu | Extension | `SN-12` | Petit | 2 | **À faire** |
| `SN-23` | Ouvrage : champ et grenier | Une terre défrichée, des graines, le premier grenier | Champ et grenier | Contenu | `SO-15`, `SN-09`, `SN-13`, `SN-17` | Petit | 1 | **Existe** |
| `SN-24` | Crise : le feu qui baisse | Abattre la berge, ou se serrer dans une hutte | Crise majeure | Contenu | `SO-18`, `SN-07` | Petit | 1 | **Livré**, à juger en jouant |
| `SN-25` | Crise courte : gibier parti | Une saison sans prises | Tension | Contenu | `SO-17`, `SN-19` | Petit | 3 | **À faire** |

## 3. Village agricole

L’ère ajoute la terre : semer, attendre, récolter, moudre. C’est la première chaîne longue du jeu.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SV-01` | Agriculture | Semer, faire pousser par saison, moissonner, garder la semence | Moisson | Moteur | `SO-11`, `SN-04`, `SN-17` | Gros | 1 | **À faire** |
| `SV-02` | Eau des champs | La pluie et la sécheresse changent la récolte. Une rigole aide | Crise de sécheresse | Extension | `SV-01`, `SO-07` | Petit | 1 | **À faire** |
| `SV-03` | Fatigue du sol | Un champ s’épuise, le repos et la fumure le rendent | Moisson, Vallée intacte | Extension | `SV-01` | Petit | 2 | **À faire** |
| `SV-04` | Potager | Un petit carré près des maisons. Il apporte la diversité, donc la santé | Potager, sans nœud | Extension | `SV-01`, `SN-15` | Petit | 2 | **À faire** |
| `SV-05` | Grain, farine, pain | Battre, moudre à la main, cuire | Meule | Contenu | `SN-20`, `SV-01` | Petit | 1 | **À faire** |
| `SV-06` | Argile et cuisson | Extraire, façonner, cuire. De grandes jarres gardent le grain au sec | Grande poterie | Contenu | `SN-20`, `SN-09` | Petit | 1 | **À faire** |
| `SV-07` | Lin et tissage | Récolter le lin, filer, tisser, vêtir | Tissage | Contenu | `SN-16`, `SN-20`, `SV-01` | Petit | 1 | **À faire** |
| `SV-08` | Métiers et savoir-faire | Tenir un poste une année rend meilleur. Le savoir se transmet | Métiers | Moteur | `SN-01`, `SO-11` | Moyen | 1 | **À faire** |
| `SV-09` | Troupeau | Têtes, enclos, fourrage, naissances, lait et viande | Élevage | Moteur | `SN-21`, `SN-19` | Gros | 2 | **À faire** |
| `SV-10` | Garde des greniers | Fumage, humidité, rongeurs qui mangent le grain | Conservation | Extension | `SN-06`, `SN-09` | Petit | 2 | **À faire** |
| `SV-11` | Carte qui grandit | Chaque ère montre une part de plus, sans déplacer le camp | Autre rive, puis minerai | Moteur | `SO-13`, `SO-05`, `SO-15` | Gros | 1 | **À faire** |
| `SV-12` | Rites et lieux des morts | Un lieu choisi, des rites, un effet sur la santé et la mémoire | Premier cimetière | Moteur | `SN-12`, `SN-15` | Moyen | 1 | **À faire** |
| `SV-13` | Ouvrage : foyer à cuivre | Une cuisson maîtrisée, un artisan libre | Foyer à cuivre | Contenu | `SO-15`, `SV-06`, `SV-08` | Petit | 1 | **À faire** |
| `SV-14` | Crise : la sécheresse | Creuser une rigole, ou laisser le champ | Crise majeure | Contenu | `SO-18`, `SV-02` | Petit | 1 | **À faire** |
| `SV-15` | Crises courtes | Bête malade, grenier humide | Tension | Contenu | `SO-17`, `SV-09`, `SV-10` | Petit | 3 | **À faire** |

## 4. Âge des métaux

L’ère ajoute la matière lointaine : il faut aller la chercher, la fondre, et en faire des outils qui changent le travail.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SM-01` | Prospection et mines | Trouver un affleurement, l’ouvrir, l’épuiser | Outils de cuivre | Extension | `SN-04`, `SV-11` | Moyen | 1 | **À faire** |
| `SM-02` | Fonte et alliages | Chauffer, doser, couler. Une coulée peut rater | Outils de cuivre, Four, Bronze | Extension | `SN-20`, `SM-01` | Moyen | 1 | **À faire** |
| `SM-03` | Charbon de bois | Le métal dispute le bois au foyer | Four, Bas fourneau | Contenu | `SN-20`, `SN-07` | Petit | 1 | **À faire** |
| `SM-04` | Niveaux d’outils | Pierre, cuivre, bronze, fer. Un outil s’use et change le rendement | Outils de cuivre, Bronze, Forge | Moteur | `SN-01`, `SN-20` | Moyen | 1 | **À faire** |
| `SM-05` | Expéditions | Envoyer des gens au bord de la carte, attendre leur retour | Bronze, par l’étain | Extension | `SV-11`, `SN-01` | Moyen | 1 | **À faire** |
| `SM-06` | Atelier spécialisé | Le même artisan tient le métal une année | Atelier spécialisé | Contenu | `SV-08`, `SM-02` | Petit | 1 | **À faire** |
| `SM-07` | Maladies de métier | Fumées, fatigue, accidents selon le poste | Crise des fumées | Extension | `SN-15` | Petit | 1 | **À faire** |
| `SM-08` | Portage et traction | Ce qu’on porte a un poids. Traîneau, chariot et bête l’allègent | Cheval, puis routes | Moteur | `SO-05`, `SN-09` | Gros | 1 | **À faire** |
| `SM-09` | Cheval | Capturer ou accueillir, garder, faire naître un poulain | Cheval | Contenu | `SN-21`, `SV-09`, `SM-08` | Petit | 2 | **À faire** |
| `SM-10` | Sélection et laine | Choisir les bêtes à toison sur plusieurs années | Laine | Extension | `SV-09`, `SV-07` | Petit | 2 | **À faire** |
| `SM-11` | Ouvrage : bas fourneau | Le bronze coulé à l’atelier, du charbon en réserve | Bas fourneau | Contenu | `SO-15`, `SM-02`, `SM-03`, `SM-06` | Petit | 1 | **À faire** |
| `SM-12` | Crise : les fumées du four | Déplacer le four, ou relayer les artisans | Crise majeure | Contenu | `SO-18`, `SM-07` | Petit | 1 | **À faire** |
| `SM-13` | Crises courtes | Four fendu, mine noyée, étain qui manque | Tension | Contenu | `SO-17`, `SM-01`, `SM-05` | Petit | 3 | **À faire** |

## 5. Âge du fer

L’ère ajoute la menace venue du lieu : la crue et les bêtes. La colonie apprend à se protéger.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SF-01` | Réduction et forge | Du minerai à la loupe, de la loupe à l’outil | Forge | Contenu | `SM-02`, `SM-04` | Petit | 1 | **À faire** |
| `SF-02` | Enceinte | Tracer un mur ou un fossé, avec des portes que les chemins respectent | Enceinte | Moteur | `SN-03`, `SO-05` | Moyen | 1 | **À faire** |
| `SF-03` | Bêtes qui menacent | Loups et sangliers visent les champs, et le troupeau s’il y en a un. Alerte et garde | Enceinte | Extension | `SN-05`, `SV-01` | Moyen | 1 | **À faire** |
| `SF-04` | Crue | La rivière monte, noie les terres basses. Une berge nue aggrave | Enceinte, crise | Moteur | `SO-13`, `SO-18`, `SO-22` | Gros | 1 | **À faire** |
| `SF-05` | Chantier commun | Beaucoup de mains sur un seul grand ouvrage | Ouvrage civique | Extension | `SN-03` | Petit | 1 | **À faire** |
| `SF-06` | Basse-cour | Poules gardées un hiver, couvée, œufs toute l’année | Poule | Contenu | `SN-21`, `SV-09` | Petit | 2 | **À faire** |
| `SF-07` | Avoine | Une céréale de plus au champ | Cultures | Contenu | `SV-01` | Petit | 3 | **À faire** |
| `SF-08` | Ouvrage : ouvrage civique | Un lieu protégé, un chantier décidé ensemble | Ouvrage civique | Contenu | `SO-15`, `SF-02`, `SF-05` | Petit | 1 | **À faire** |
| `SF-09` | Crise : la crue | Dresser une digue, ou rendre les terres basses | Crise majeure | Contenu | `SO-18`, `SF-02`, `SF-04` | Petit | 1 | **À faire** |
| `SF-10` | Crise courte : outils qui cassent | Une mauvaise série de fer | Tension | Contenu | `SO-17`, `SM-04` | Petit | 3 | **À faire** |

## 6. Cité antique

L’ère la plus lourde après le néolithique : on passe de la personne à la famille, et la vallée s’ouvre aux autres.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SC-01` | Affectation par famille | Le joueur place des familles. L’unité change pendant le saut | De 40 à 300 habitants | Moteur | `SN-12`, `SO-16` | Gros | 1 | **À faire** |
| `SC-02` | Besoins par groupe | Faim, froid et santé calculés par famille. Une mort garde un nom | De 40 à 600 habitants | Extension | `SC-01`, `SN-15` | Moyen | 1 | **À faire** |
| `SC-03` | Foule | Un échantillon juste à l’écran, la lignée toujours présente | De 40 à 600 habitants | Moteur | `SO-05`, `SO-06`, `SO-09` | Gros | 1 | **À faire** |
| `SC-04` | Lignée mise en avant | Trois à six descendants avec fiche, métier et maison | Attachement, crises | Extension | `SN-12`, `SC-01` | Petit | 1 | **À faire** |
| `SC-05` | Routes | Une voie pavée accélère. Un passage usé la propose | Voie | Extension | `SO-05`, `SO-07` | Moyen | 1 | **Partiel** |
| `SC-06` | Marchands et troc | Un convoi arrive par la voie, échange et repart | Contact | Moteur | `SC-05`, `SN-13` | Moyen | 1 | **À faire** |
| `SC-07` | Comptes | Des échanges notés, des stocks prévus d’avance | Signes | Extension | `SC-06`, `SO-08` | Petit | 1 | **À faire** |
| `SC-08` | Marchand installé | Acheter bêtes et graines. La monnaie peut suivre | Commerce | Extension | `SC-06`, `SC-07` | Petit | 1 | **À faire** |
| `SC-09` | Eau amenée | Conduire l’eau jusqu’aux maisons : canal, puits commun, aqueduc | Eau amenée | Moteur | `SO-13`, `SN-08` | Gros | 1 | **À faire** |
| `SC-10` | Contagion | Un mal passe d’une famille à l’autre, et arrive par la voie | Crises de santé | Moteur | `SN-15`, `SC-02` | Moyen | 1 | **À faire** |
| `SC-11` | Rongeurs et chat | Le chat protège le grain et baisse un risque de peste | Chat | Contenu | `SO-19`, `SV-10`, `SC-06` | Petit | 2 | **À faire** |
| `SC-12` | Force de l’eau | Une chute donne de la force à une machine, tant que la rivière coule | Moulin | Moteur | `SC-09`, `SN-20` | Moyen | 1 | **À faire** |
| `SC-13` | Temple et maison de soins | Culte de la cité, malades accueillis | Spirituel, soins | Contenu | `SV-12`, `SC-10` | Petit | 2 | **À faire** |
| `SC-14` | Ouvrage : moulin | L’eau conduite, la mouture à la main dépassée | Moulin | Contenu | `SO-15`, `SC-12`, `SV-05` | Petit | 1 | **À faire** |
| `SC-15` | Crise : le marchand malade | Fermer la voie, ou soigner | Crise majeure | Contenu | `SO-18`, `SC-06`, `SC-10` | Petit | 1 | **À faire** |
| `SC-16` | Crises courtes | Compte faux, aqueduc fissuré | Tension | Contenu | `SO-17`, `SC-07`, `SC-09` | Petit | 3 | **À faire** |

## 7. Moyen Âge

L’ère ajoute le bien-être par-dessus la survie. Le reste réemploie des systèmes déjà là.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SB-01` | Bien-être | Logement, vêtement, nourriture, santé, culte. Trop bas, on travaille moins et on part | Bourg | Moteur | `SC-02`, `SN-14` | Gros | 1 | **À faire** |
| `SB-02` | Ateliers groupés | Des ateliers voisins s’aident | Bourg | Extension | `SV-08`, `SN-20` | Petit | 1 | **À faire** |
| `SB-03` | Outils pour tous | La forge fournit chaque métier | Outillage de fer courant | Contenu | `SM-04`, `SF-01` | Petit | 1 | **À faire** |
| `SB-04` | Église et cimetière clos | Rites, morts auprès d’elle, bien-être | Église | Contenu | `SV-12`, `SB-01` | Petit | 1 | **À faire** |
| `SB-05` | Cloche | Trois étapes, une coulée qui peut rater. Ensuite, on se rassemble plus vite | Cloche | Contenu | `SO-19`, `SM-02`, `SB-04` | Petit | 2 | **À faire** |
| `SB-06` | Trois soles | Un champ sur trois se repose | Rendement | Contenu | `SV-03` | Petit | 2 | **À faire** |
| `SB-07` | Choix entre deux ouvrages | En ouvrir un, garder l’autre pour l’ère suivante | Imprimerie ou manufacture | Extension | `SO-14`, `SO-15` | Petit | 1 | **À faire** |
| `SB-08` | Savoir copié et postes en chaîne | L’un répand un métier, l’autre découpe un travail | Imprimerie ou manufacture | Extension | `SV-08`, `SN-20` | Moyen | 1 | **À faire** |
| `SB-09` | Hameaux | Des familles vivent loin du bourg, avec leurs trajets | Trace de la peste | Extension | `SC-01`, `SM-08` | Petit | 1 | **À faire** |
| `SB-10` | Crise : la peste | Fermer le bourg, ou disperser les familles. Chat et greniers propres baissent le risque | Crise majeure | Contenu | `SO-18`, `SC-10`, `SB-09` | Moyen | 1 | **À faire** |
| `SB-11` | Crises courtes | Moulin arrêté, hiver de disette | Tension | Contenu | `SO-17`, `SC-12` | Petit | 3 | **À faire** |

## 8. Époque moderne

L’ère remplace la rivière par le charbon. Une machine marche désormais n’importe où.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SE-01` | Second atelier | Ouvrir celui qui n’a pas été choisi | Second atelier | Contenu | `SB-07`, `SB-08` | Petit | 1 | **À faire** |
| `SE-02` | Mesure | Des pièces précises, condition des machines | Mesure | Contenu | `SN-20`, `SM-04` | Petit | 1 | **À faire** |
| `SE-03` | Registre du ciel | Un relevé chaque jour pendant une année. Les crises du climat s’annoncent plus tôt | Registre du ciel | Contenu | `SO-19`, `SO-17`, `SE-02` | Petit | 2 | **À faire** |
| `SE-04` | Mine profonde et charbon | Creuser, étayer, pomper. Le charbon remplace le bois de chauffe | Charbon | Extension | `SM-01`, `SN-07` | Moyen | 1 | **À faire** |
| `SE-05` | Machine à vapeur | Une force qui brûle du charbon au lieu de suivre la rivière | Vapeur ou rails | Extension | `SC-12`, `SE-04` | Moyen | 1 | **À faire** |
| `SE-06` | Rails | Une voie, des wagons, des charges lourdes | Vapeur ou rails | Extension | `SC-05`, `SM-08` | Gros | 1 | **À faire** |
| `SE-07` | Feu qui se propage | Densité et matière des murs décident de l’étendue | Crise de l’incendie | Moteur | `SN-03`, `SO-20` | Moyen | 1 | **À faire** |
| `SE-08` | Cultures d’Amérique | Tomate au potager, maïs au champ | Cultures | Contenu | `SV-01`, `SV-04`, `SC-08` | Petit | 3 | **À faire** |
| `SE-09` | Ouvrage : vapeur ou rails | Du charbon en réserve, des pièces précises | Vapeur ou rails | Contenu | `SO-15`, `SB-07`, `SE-05`, `SE-06` | Petit | 1 | **À faire** |
| `SE-10` | Crise : l’incendie de l’atelier | Rebâtir en pierre, ou en bois | Crise majeure | Contenu | `SO-18`, `SE-07` | Petit | 1 | **À faire** |
| `SE-11` | Crise courte : texte perdu | Un savoir à refaire | Tension | Contenu | `SO-17`, `SB-08` | Petit | 3 | **À faire** |

## 9. Âge industriel

L’ère fait payer la production : la vallée s’abîme, et une seule énergie est choisie pour la fin.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SI-01` | Affectation par quartier | Une priorité par quartier : produire, bâtir, soigner, réparer | 300 habitants et plus | Moteur | `SC-01`, `SC-02` | Gros | 1 | **À faire** |
| `SI-02` | Usine | Une machine et une voie servent ensemble. Beaucoup de produits, beaucoup de rejets | Seconde force, Usine | Extension | `SB-08`, `SE-05`, `SE-06` | Moyen | 1 | **À faire** |
| `SI-03` | Pollution et réparation | Eau, air, forêt et sol se salissent, se voient, se soignent | Usine, crises | Moteur | `SO-22`, `SI-02` | Gros | 1 | **À faire** |
| `SI-04` | Rivière vivante | Trouver les rejets, filtrer, tenir une année propre | Rivière vivante | Contenu | `SO-19`, `SI-03`, `SC-09`, `SN-18` | Petit | 2 | **À faire** |
| `SI-05` | Choix de la voie | Le premier grand ouvrage engage. Le joueur est prévenu, le passé aide | Voie d’énergie | Moteur | `SO-18`, `SO-14`, `SI-02` | Moyen | 1 | **À faire** |
| `SI-06` | Réseau électrique | Produire, relier, manquer, couper | Électricité d’usage, Centrale de réseau | Moteur | `SC-12`, `SI-02` | Gros | 1 | **À faire** |
| `SI-07` | Apport de la région | Matières et bras viennent d’ailleurs | La Lune à six cents | Extension | `SC-08`, `SE-06` | Petit | 1 | **À faire** |
| `SI-08` | Refus de l’atelier | Trop de peine, trop peu de bien-être : le travail s’arrête | Tension | Extension | `SB-01`, `SI-01` | Petit | 2 | **À faire** |
| `SI-09` | Ouvrage : centrale de réseau | L’électricité manque hors de l’usine | Centrale de réseau | Contenu | `SO-15`, `SI-05`, `SI-06` | Petit | 1 | **À faire** |
| `SI-10` | Crise : la vallée répond | Ralentir et réparer, ou repousser le mal. Quatre formes, une par voie | Crise majeure | Contenu | `SO-18`, `SI-03`, `SI-05` | Moyen | 1 | **À faire** |
| `SI-11` | Crise courte : accident d’usine | Des blessés, un arrêt | Tension | Contenu | `SO-17`, `SI-02`, `SM-07` | Petit | 3 | **À faire** |

## 10. Âge spatial

L’ère réunit tout ce qui précède dans un seul projet, puis regarde la vallée une dernière fois.

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SS-01` | Programme lunaire | Voler, tirer, mettre en orbite. Un tir peut échouer | Vol, Pas de tir, Satellite | Moteur | `SI-02`, `SI-05`, `SI-06`, `SI-07` | Gros | 1 | **À faire** |
| `SS-02` | Équipage | Choisir et former ceux qui partent | Colonie lunaire, Le tison | Extension | `SC-04`, `SV-08` | Petit | 1 | **À faire** |
| `SS-03` | Colonie lunaire | Des tirs répétés, des stocks, des gens : la partie s’achève | Colonie lunaire | Moteur | `SO-12`, `SS-01`, `SS-02` | Moyen | 1 | **À faire** |
| `SS-04` | Dernier regard | La vallée telle que la partie l’a faite, vue de la Lune | Fin de partie | Extension | `SS-03`, `SI-03`, `SO-18` | Moyen | 1 | **À faire** |
| `SS-05` | Le tison | Garder le premier foyer, former un descendant, emporter le charbon | Le tison | Contenu | `SO-19`, `SO-20`, `SN-12`, `SS-02` | Petit | 2 | **À faire** |
| `SS-06` | Protecteur de la nature | Deux rangs jugés à la fin : vallée soignée, vallée intacte | Achievement de partie | Extension | `SO-22`, `SI-03`, `SS-03` | Petit | 2 | **À faire** |
| `SS-07` | Doute collectif | L’attente ou l’échec fait partir des gens | Crise majeure | Extension | `SB-01`, `SS-01` | Petit | 1 | **À faire** |
| `SS-08` | Crise : le dernier tir | Tirer maintenant, ou protéger la vallée | Crise majeure | Contenu | `SO-18`, `SS-01`, `SS-07` | Petit | 1 | **À faire** |
| `SS-09` | Crises courtes | Ressource épuisée, panne de réseau | Tension | Contenu | `SO-17`, `SI-06` | Petit | 3 | **À faire** |

## 11. Quatre voies

Une partie n’en joue qu’une. Le socle industriel et spatial est commun : une voie n’ajoute que du contenu.

### Vapeur

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SVA-01` | Chaîne du laiton et des chaudières | Charbon, eau et laiton deviennent pression | Voie d’énergie | Contenu | `SI-05`, `SE-05` | Petit | 1 | **À faire** |
| `SVA-02` | Canon géant et capsule | Une pression à réunir, un seul coup | Pas de tir | Contenu | `SS-01` | Petit | 1 | **À faire** |
| `SVA-03` | Crise typique : chaudière qui éclate | Pression trop haute, bois et charbon qui manquent | Tension | Contenu | `SO-17`, `SI-05` | Petit | 2 | **À faire** |

### Pétrole

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SPE-01` | Chaîne du puits au moteur | Pomper, raffiner, rouler. Le gisement s’épuise | Voie d’énergie | Contenu | `SI-05`, `SM-01` | Petit | 1 | **À faire** |
| `SPE-02` | Fusée à carburant liquide | Un carburant à produire et à stocker | Pas de tir | Contenu | `SS-01` | Petit | 1 | **À faire** |
| `SPE-03` | Crise typique : nappe souillée | Une fuite gagne l’eau | Tension | Contenu | `SO-17`, `SI-05`, `SI-03` | Petit | 2 | **À faire** |

### Plasma

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SPL-01` | Chaîne du barrage aux bobines | Retenir l’eau, stocker l’électricité. La rivière change | Voie d’énergie | Contenu | `SI-05`, `SI-06`, `SC-09` | Moyen | 1 | **À faire** |
| `SPL-02` | Rampe électrique | Une charge énorme, libérée d’un coup | Pas de tir | Contenu | `SS-01` | Petit | 1 | **À faire** |
| `SPL-03` | Crise typique : surcharge | La vallée dans le noir | Tension | Contenu | `SO-17`, `SI-06` | Petit | 2 | **À faire** |

### Atome

| N° | Système | Règle | Sert à | Type | Dépend de | Taille | Priorité | État |
| -- | ------- | ----- | ------ | ---- | --------- | ------ | -------- | ---- |
| `SAT-01` | Chaîne du minerai au réacteur | Extraire, enrichir, refroidir, garder les déchets | Voie d’énergie | Contenu | `SI-05`, `SM-01` | Petit | 1 | **À faire** |
| `SAT-02` | Fusée à moteur nucléaire | Peu de matière, un essai risqué | Pas de tir | Contenu | `SS-01` | Petit | 1 | **À faire** |
| `SAT-03` | Crise typique : fuite | Une zone interdite pour des générations | Tension | Contenu | `SO-17`, `SI-05`, `SI-03` | Moyen | 2 | **À faire** |
