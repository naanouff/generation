# Chantier — Finir le néolithique et ouvrir le jeu (`NEO`, `OUV`)

**Statut :** proposé, rien n’est codé  
**Date :** 2027-01-01  
**Branche :** `feature/etape-4-blocking`  
**Étape :** 4. L’accueil et l’intro sont avancés de l’étape 5, à la demande de l’auteur

Règles de l’ère : [sprint-fin-neolithique.md](sprint-fin-neolithique.md), paliers `NEO-5` à `NEO-8`. Cette page tient l’ordre du chantier et le détail de l’ouverture, `OUV`.

**Figé** = décidé dans le GDD, le storyboard ou la spécification. **Proposition** = à trancher par l’auteur.

## Objectif

Une première partie se vit d’un trait : on allume le tison, l’intro se joue, la vallée s’ouvre sous la main, et l’ère va jusqu’à sa fin.

**Fini quand :**

- une nouvelle partie passe de l’accueil à l’intro, puis au jeu, sans écran de chargement entre l’intro et le jeu ;
- reprendre une partie ne charge rien de l’intro ;
- la santé, les départs et la crise se jouent, et chacun survit à une sauvegarde ;
- un camp ordinaire finit encore l’ère, et moins d’une partie sur dix se perd à cause de la santé ;
- l’auteur a joué une ère entière depuis l’accueil ;
- `pnpm test`, `pnpm check` et `pnpm build` passent.

## L’ordre

| Ordre | Palier | Contenu | Taille |
| ----- | ------ | ------- | ------ |
| 1 | `OUV-0` ✅ | Essai : la scène de l’intro se monte dans la vallée du jeu, puis s’en va | Moyen |
| 2 | `NEO-5` | Santé complète, en trois temps jouables. **Livré**, à juger en jouant | Gros |
| 3 | `NEO-6` | Départs | Petit |
| — | Partie de l’auteur | Juger la santé avant d’y ajouter une crise | — |
| 4 | `OUV-1` | Lecteur de séquence, sorti du studio | Moyen |
| 5 | `OUV-2` | Enchaînement accueil, intro, partie | Petit |
| 6 | `OUV-3` | Nouvel écran d’accueil | Moyen |
| 7 | `OUV-4` | L’intro au début d’une partie, et le raccord avec le jeu | Moyen |
| 8 | `OUV-5` | Volumes, sous-titres, crédits | Petit |
| 9 | `NEO-7` | Crise « Le feu qui baisse » | Moyen |
| 10 | `NEO-8` | Finitions de l’ère et lignes de récit | Moyen |
| 11 | `OUV-6` | Poids, droits, mise en ligne | Petit |
| — | Partie de l’auteur | Une ère entière, depuis l’accueil | — |

`OUV-0` passe en premier : c’est la seule inconnue technique, et sa réponse change `OUV-4`. La santé suit, car elle demande le plus de parties d’essai.

## Ce qui a été mesuré

Le 1er janv. 2027, sur la machine de l’auteur, avec `pnpm dev` et des fichiers déjà en cache. Une seule mesure par ligne.

| Mesure | Valeur |
| ------ | ------ |
| La vallée du jeu est en place | 5,1 s |
| Le studio est prêt, vallée et scène de l’intro comprises | 13,3 s |
| Modèles que le jeu publié télécharge, compressés | 20 Mo |
| Modèles que l’intro ajoute, compressés (calcul) | 10 Mo environ |
| Sons de l’intro | 4,4 Mo, dont 2,4 pour la musique en MP3 |
| Tests avant le chantier | 1 613 passent, 14 ignorés |

L’intro coûte donc environ 8 s et 14 Mo de plus. Seule une nouvelle partie doit les payer.

## `OUV-0` Essai technique

**Le problème.** Dans le studio, l’intro est un projet entier, [`CinematicProject`](../../src/cinematic/stage/CinematicProject.ts), construit par-dessus celui du jeu. Changer de projet vide tout le moteur : la vallée serait à refaire, 5 s au moins. Or le plan 10 doit devenir le jeu **sans coupe** (figé, [storyboard](../gdd/storyboard.md#intro--la-descente)).

**Proposition.** Un seul projet, la vallée. La scène de l’intro (décors, acteurs, effets d’image) devient un ajout qu’on monte avant l’intro et qu’on démonte après. Les plans 9 et 10 se jouent déjà dans la vraie vallée. Le studio garde son trident et ses repères de son côté.

**Réussi si :**

- les dix plans tiennent 60 images par seconde en 4K, comme dans le studio ;
- une fois la scène démontée, la mémoire graphique revient à 5 % près à celle du jeu seul ;
- après l’intro, le jeu a la même image et la même cadence qu’une partie ouverte sans elle ;
- le montage et le démontage ne figent pas l’image à l’écran.

**Sinon, repli :** deux projets, et la dernière image de l’intro reste à l’écran avec le titre pendant que la vallée se refait. C’est plus simple, mais l’image est figée plus de 5 s.

**Verdict, le 1er janv. 2027 : ça marche, le repli est abandonné.** Mesuré dans le vrai jeu, en 3840 × 2160, sur la machine de l’auteur, dont l’écran plafonne à 100 images par seconde.

| Mesure | Jeu seul | Pendant l’intro | Après l’intro |
| ------ | -------- | --------------- | ------------- |
| Temps moyen d’une image | 10,0 ms | 10,1 à 15,5 ms selon le plan | 10,0 à 10,3 ms |
| 99 images sur 100 sous | 12,5 ms | 13 à 24 ms | 12 à 15 ms |
| Mémoire graphique | 1 617 Mo | 3 741 Mo | 1 637 Mo (+ 1,2 %) |

- Cadence : les dix plans passent 60 images par seconde en moyenne. Le plan 4 est le plus juste, à 15,5 ms pour 16,7 permises : quelques images arrivent en retard.
- Mémoire graphique : stable après sept montages de suite, sans erreur de la carte.
- Image : même vallée avant et après, à l’œil. Les habitants reviennent à leur place de départ, ce qui convient à une nouvelle partie.
- Démontage : 0,1 s, l’image la plus longue dure 50 ms.
- Montage : 9 s, dont **un blocage d’une seconde**. Il doit donc se faire derrière l’écran de chargement, jamais à vue. C’est à tenir dans `OUV-2`.

**Ce qui reste.** Chaque montage laisse environ 18 Mo de mémoire ordinaire : le moteur garde une trace de toute forme déjà dessinée, dans son regroupement des dessins (`scene-batching`). Sans gêne pour une intro par partie ; la vraie correction est dans w3dts.

**Dans le code.** [`CinematicStage`](../../src/cinematic/stage/CinematicStage.ts) se monte et se démonte. [`StageLedger`](../../src/cinematic/stage/stageLedger.ts) note tout ce qu’elle charge et le reprend. `CinematicProject` garde le trident et les repères du studio. Le jeu ne lance pas encore l’intro : c’est `OUV-1` et `OUV-2`.

## `OUV-1` Lecteur de séquence

Le lecteur n’existe que dans le studio, mêlé à ses panneaux React. Le jeu n’a pas React.

- Le son ([`soundPlayer.ts`](../../src/studio/soundPlayer.ts)), le titre ([`title/`](../../src/studio/title/)), les fondus et les sous-titres passent dans un dossier commun. Le studio les relit de là : une seule version.
- Le jeu publié ne doit pas embarquer `w3dts-editor`, un paquet de développement. Fait avec `OUV-0` : seuls les fichiers du studio l’importent, et un test y veille.
- La séquence se lit aujourd’hui par une route du serveur de dev. Le jeu publié l’embarque.
- Après une saccade, l’image rattrape le son, comme dans le studio. Page cachée : image et son s’arrêtent, et repartent ensemble.
- Un son absent ou un modèle qui ne charge pas n’empêche jamais de jouer : l’intro se passe, la partie s’ouvre.

Les scènes en petite fenêtre se serviront du même lecteur. Elles restent hors chantier.

## `OUV-2` Enchaînement

[`main.ts`](../../src/main.ts) dépasse 500 lignes et tient à la fois le chargement, la reprise et la partie. Les états sortent dans un module sans 3D, donc testable.

```mermaid
flowchart LR
  Veille["Tison éteint<br/>la vallée charge"] -->|clic| Accueil["Accueil<br/>titre, chanson, menu"]
  Accueil -->|Reprendre| Partie["Partie"]
  Accueil -->|Nouvelle partie| Intro["Intro"]
  Intro -->|fin, ou Passer| Partie
  Partie -->|Retour à l’accueil| Accueil
```

- **L’ancienne partie ne s’efface qu’à l’ouverture de la nouvelle.** Aujourd’hui, elle s’efface dès la confirmation. Fermer l’onglet pendant l’intro la perdrait.
- Le temps du jeu n’avance ni à l’accueil ni pendant l’intro.
- Perdre sa partie ramène à l’accueil, après la fin racontée.

## `OUV-3` Écran d’accueil

Aujourd’hui : un fond crème, l’emblème, une barre de chargement et deux boutons. Il ne montre ni le jeu, ni son histoire.

**Proposition : allumer le tison.**

1. **Le noir, et une braise.** Elle rougit à mesure que la vallée charge. C’est la barre de chargement. Un pourcentage discret la double, lisible par un lecteur d’écran.
2. **« Souffler sur la braise ».** Le joueur clique. Le feu prend et le titre s’allume : c’est l’animation de l’auteur, déjà faite pour le plan 10. La chanson commence. Un navigateur interdit le son avant un clic : ce geste règle la question sans bouton « Activer le son ».
3. **Une image peinte derrière le menu.** Le titre rejoint la barre du haut et les blocs paraissent. Demande de l’auteur, 1er janv. 2027 : un artwork du néolithique, qui ne dévoile rien de la suite. Elle remplace la vallée en direct, proposée avant. L’image est la même avec ou sans partie.

**L’image de fond, validée par l’auteur le 1er janv. 2027 :** [fond-menu.jpg](../mocup/accueil/fond-menu.jpg), tirée de [01-awa-et-tor](../gdd/illustrations/01-awa-et-tor.jpg). Awa et Tor arrivent avec la braise dans la vallée vide. Recadrage léger, lueur de la braise renforcée, décor adouci sous les panneaux de gauche. Elle fait 1960 × 1102 : en 4K elle est agrandie deux fois, donc un peu douce. Une version plus grande se demande à l’outil qui a fait l’original.

**Le menu.** Demande de l’auteur, 1er janv. 2027 : la **structure** du menu principal d’Age of Empires IV, pas son style. La DA reste celle du [cadrage](../cadrage.md#direction-artistique) et du HUD. Maquette, **structure validée par l’auteur** le 1er janv. 2027 : [menu-principal.html](../mocup/accueil/menu-principal.html). Avec `?vide` à la fin de l’adresse, elle montre l’accueil sans partie.

![Maquette du menu principal](../mocup/accueil/menu-principal.jpg)

| Bloc | Contenu | État |
| ---- | ------- | ---- |
| Barre du haut | Logo, puis Jouer, Réglages, Crédits | Validé |
| Solo | Reprendre, avec la saison, l’année et les habitants ; Nouvelle partie, qui se demande deux fois si une partie existe | Validé |
| Multijoueur | En gris, « Pas encore disponible ». Ne se choisit pas | Demandé |
| Derniers événements | Les moments forts de la partie enregistrée : naissances, accueils, morts, savoirs, ouvrages. Un événement par ligne, le plus récent en haut | Validé : le bloc central de la référence, sans le défi du jour |
| Nouveautés | Les notes de version, une page par version. « Lire la suite » ouvre la note entière | Demandé |
| Bas de l’écran | Version et build ; son et plein écran | Validé |

- **Pas de défi du jour** (demandé), ni de défis d’événement.
- **Awa et Tor restent visibles** entre les événements et les nouveautés. Sur un écran d’une autre forme, le cadrage de l’image les garde dans cet espace.
- **Sans partie**, le bloc des événements disparaît et Solo ne propose que Nouvelle partie.
- **Les événements** viennent du journal, déjà enregistré avec la partie. Il contient aussi les ordres et les bilans de chaque jour : il faut trier, et marquer les moments forts. Une partie déjà commencée peut en montrer moins.
- **Les notes de version** n’existent pas encore. Elles s’écrivent à la main, en français simple, dans un fichier du dépôt embarqué avec le jeu. Un test vérifie que la version publiée a sa note.

- Tout se fait au clavier et à la souris. Le contraste du texte tient sur une vallée enneigée comme de nuit.
- Le système demande moins d’animations : la caméra reste fixe et le titre paraît allumé.
- Une partie illisible garde son message actuel. Sans WebGPU, l’accueil le dit et ne propose pas de jouer.
- **La chanson** : la version chantée, déjà validée. **Proposition :** une seule fois, 2 min 52, puis le feu et le vent. La règle du [son](../son.md#la-règle) veut une musique rare.

La structure est validée. Les textes de la maquette sont des exemples.

## `OUV-4` L’intro au début d’une partie

- **Figé par l’auteur, 1er janv. 2027.** Elle ne se joue que sur une nouvelle partie, jamais sur une reprise. En plein écran (figé, storyboard).
- « Rejouer », dans une partie, ouvre aussi une nouvelle partie : l’intro se joue.
- **Passer** : Échap, ou un bouton qui paraît au premier mouvement de souris. Passer mène au même premier matin.
- La scène de l’intro se monte pendant que le joueur est à l’accueil sans partie, ou dès qu’il choisit Nouvelle partie. Si elle n’est pas prête, la braise couve jusqu’à ce qu’elle le soit.

**Le raccord n’existe pas encore.** La fin du plan 10 et le début du jeu ne montrent pas la même chose :

| | Fin de l’intro | Début du jeu |
| - | -------------- | ------------ |
| Heure | 18 h 30, été | 7 h, fin d’été |
| Caméra | De face, plus haute | De côté (54°), plus basse |
| Champ de la caméra | 54° | À vérifier |
| Awa et Tor | À côté de leurs affaires, modèles de gros plan | Ailleurs au camp, modèles du jeu, en slip |
| Au sol | Tuniques, hache, fagot, panier | Rien |

**Proposition : une nuit passe.** Le titre s’efface, le soleil se couche, la nuit défile en quelques secondes pendant que la caméra glisse vers la vue du jeu, puis le matin se lève : « Jour 1 ». L’obscurité cache l’échange des modèles et le départ des objets. L’image ne se coupe jamais, et le récit tient : le joueur arrive au premier matin.

## `OUV-5` Réglages et crédits

- Volumes : général, musique, bruits, voix. Sous-titres : oui ou non. Gardés d’une visite à l’autre, à côté des réglages actuels.
- Ces réglages s’ouvrent depuis l’accueil et depuis la partie.
- **Crédits obligatoires.** La chanson demande deux citations : « Vocal: CHiAKi (DiffSinger) », « Guide Vocal: CHiAKi (DiffSinger) » pour Tor, et « wik_wav, Lem singing corpus, CC BY 4.0, voix modifiée » ([droits](../gdd/chanson.md#lessai-chanté)).

## `OUV-6` Poids, droits, mise en ligne

- **Poids.** La musique de l’intro et la chanson passent en Opus. Une partie reprise ne télécharge rien de l’intro : un test ou un relevé du réseau le prouve.
- **Droits, à régler par l’auteur avant la mise en ligne.** L’intro et la chanson emploient des sons de la banque achetée. Un jeu web sert ses sons en clair : n’importe qui peut les télécharger. Il faut relire la licence d’achat. Si elle l’interdit, ces sons se remplacent par des prises libres, et le reste du chantier ne change pas.
- La version passe à `0.4.0`, qui suit l’étape.

## Après le chantier

- **Le jeu lui-même reste muet.** Après une intro sonorisée, le silence s’entendra. **Recommandé :** ouvrir `SON-4` (vent, pluie, rivière, feu) juste après. Il n’est pas compté ici.
- Les scènes en petite fenêtre : premier feu, naissance, grenier. Il faut d’abord créer des plans dans le studio.
- Le premier saut, lot 5.
- De vraies prises de souffle et de cuir, `SON-3`.

## TDD

En anglais, avant le code :

- the title waits for a gesture before any sound ;
- resuming a game never asks for the intro ;
- a new game plays the intro, then opens on the first morning ;
- skipping the intro opens the very same game as watching it ;
- the saved game survives until the new one opens ;
- the game clock stands still on the title screen and during the intro ;
- the title screen tells the latest highlights of the saved game, never its orders ;
- multiplayer is shown but cannot be chosen ;
- the published version has its release note ;
- a missing sound or model skips the intro instead of blocking the game ;
- the picture catches up with the sound after a stall ;
- the published game does not import the editor packages.

Hors TDD : l’image de l’accueil, la nuit du raccord et le mixage, contrôlés dans `pnpm dev` puis par l’auteur.

## Risques

- ~~La scène de l’intro ne se démonte pas proprement.~~ Levé par `OUV-0`.
- **La santé rend le jeu pénible.** Elle se livre en trois temps, mesurés, et jugés avant la crise.
- **L’accueil retarde le jeu.** Un joueur qui revient doit jouer en deux clics : la braise, puis Reprendre.
- **Le premier chargement s’allonge.** Le joueur attend l’intro, pas le jeu. À mesurer sur la version publiée, sans cache.

## À trancher par l’auteur

Chaque ligne a un choix par défaut. Sans réponse, c’est lui qui s’applique.

| Question | Par défaut |
| -------- | ---------- |
| La crise « Le feu qui baisse » entre-t-elle dans ce chantier ? Elle était au lot 4 | Oui. Le GDD donne une crise à chaque ère : sans elle, l’ère n’est pas finie |
| L’accueil : une braise à allumer, puis le menu sur une image peinte ? | Oui |
| L’accueil joue la chanson, ou la version sans voix ? | La chanson |
| Entre l’intro et le jeu : une nuit qui défile ? | Oui |
| Le son du jeu, `SON-4` : dans ce chantier, ou juste après ? | Juste après |
