# Chantier — Finir le néolithique et ouvrir le jeu (`NEO`, `OUV`)

**Statut :** en cours. tous les paliers sont livrés. Restent la partie de l’auteur, les corrections `COR`, puis la mise en ligne  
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
| 3 | `NEO-6` | Départs. **Livré**, à juger en jouant | Petit |
| — | Partie de l’auteur | Juger la santé avant d’y ajouter une crise | — |
| 4 | `OUV-1` ✅ | Lecteur de séquence, sorti du studio | Moyen |
| 5 | `OUV-2` ✅ | Enchaînement accueil, intro, partie | Petit |
| 6 | `OUV-3` ✅ | Nouvel écran d’accueil | Moyen |
| 7 | `OUV-4` ✅ | L’intro au début d’une partie, et le raccord avec le jeu | Moyen |
| 8 | `OUV-5` ✅ | Volumes, sous-titres, crédits | Petit |
| 9 | `NEO-7` | Crise « Le feu qui baisse ». **Livrée**, à juger en jouant | Moyen |
| 10 | `NEO-8` | Finitions de l’ère et lignes de récit. **Livrées**, à juger en jouant | Moyen |
| 11 | `OUV-6` ✅ | Poids, droits, version 0.4.0. La mise en ligne attend l’accord de l’auteur | Petit |
| — | Partie de l’auteur | Une ère entière, depuis l’accueil | — |
| — | Corrections `COR` | Décision de l’auteur, 1er janv. 2027 : elles passent avant le tag `v0.4.0` et la publication sur Vercel | — |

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
- Montage : 9 s, dont **un blocage d’une seconde**. Il se fait donc derrière l’écran de chargement, jamais à vue.

**Ce qui reste.** Chaque montage laisse environ 18 Mo de mémoire ordinaire : le moteur garde une trace de toute forme déjà dessinée, dans son regroupement des dessins (`scene-batching`). Sans gêne pour une intro par partie ; la vraie correction est dans w3dts.

**Dans le code.** [`CinematicStage`](../../src/cinematic/stage/CinematicStage.ts) se monte et se démonte. [`StageLedger`](../../src/cinematic/stage/stageLedger.ts) note tout ce qu’elle charge et le reprend. `CinematicProject` garde le trident et les repères du studio.

## `OUV-1` Lecteur de séquence

**Statut : livré, 1er janv. 2027.** L’intro se joue dans le jeu, sans React. Échap la passe.

- **Une seule version.** Le son, le titre, les fondus et les sous-titres vivent dans [`src/cinematic/player/`](../../src/cinematic/player/). Le studio les relit de là.
- **Le jeu publié embarque la séquence**, sans le serveur de dev ni les paquets de l’éditeur. Un test y veille. La scène ne se charge que si elle se joue : environ 180 Ko de code et de données, hors modèles et sons.
- **Le cadre est celui du studio**, 16/9. Un écran d’une autre forme montre des bandes noires.
- **Après une saccade, l’image rattrape le son**, d’une seconde au plus. Page cachée : image et son s’arrêtent, et repartent ensemble.
- **Une panne n’empêche jamais de jouer.** Un son absent manque, et l’intro se joue. Un modèle de la scène qui ne charge pas : l’intro se passe, la partie s’ouvre.
- **Chaque plan se montre une fois derrière l’écran de chargement.** Ses shaders se préparent là, et non à sa coupe.

**Mesures**, sur la version publiée, à 1960 × 1049 : 91,04 s pour 91 s prévues, environ 100 images par seconde. Une seule image au-dessus de 50 ms : la première, au lever du rideau (60 ms).

**Corrigé au passage.** Une scène interrompue laissait au jeu sa caméra, son champ et quelques secondes de son ciel. Elle rend maintenant ceux qu’elle a trouvés.

**Ce qui reste.**

- La fin de l’intro coupait net vers la vue du jeu. `OUV-4` a fait le raccord.

Les scènes en petite fenêtre se serviront du même lecteur. Elles restent hors chantier.

## `OUV-2` Enchaînement

**Statut : livré, 1er janv. 2027.** Le jeu s’ouvre sur l’accueil, même sans partie. Une nouvelle partie joue l’intro, une reprise jamais.

```mermaid
flowchart LR
  Veille["Tison éteint<br/>la vallée charge"] -->|clic| Accueil["Accueil<br/>titre, chanson, menu"]
  Accueil -->|Reprendre| Partie["Partie"]
  Accueil -->|Nouvelle partie| Intro["Intro"]
  Intro -->|fin, ou Passer| Partie
  Partie -->|Retour à l’accueil| Accueil
```

- **L’ancienne partie ne s’efface qu’à l’ouverture de la nouvelle.** Fermer l’onglet pendant l’intro ne la perd pas.
- **Le temps du jeu n’avance ni à l’accueil ni pendant l’intro.** Les raccourcis du jeu n’y répondent pas non plus.
- **On revient à l’accueil** par les réglages, ou par le bilan de fin, à côté de « Rejouer ». Le retour enregistre la partie. Une partie finie ne se reprend pas.
- **« Rejouer » joue aussi l’intro.**
- **L’intro se passe à tout moment**, même pendant sa préparation : Échap, ou un bouton. Un téléchargement bloqué ne retient donc plus le joueur. C’était prévu dans `OUV-4`.

**Contrôlé** sur la version publiée, dans le navigateur : première partie, reprise, retour à l’accueil, nouvelle partie confirmée, page rechargée pendant l’intro, partie perdue, téléchargement bloqué puis passé. Après une intro passée, la mémoire graphique revient à 1 071 Mo, comme après une intro jouée.

**Corrigé au passage.** Relancer l’intro pendant que la précédente se défaisait donnait un écran noir et des erreurs de la carte graphique. La seconde attend maintenant la première.

**Dans le code.** [`launchFlow.ts`](../../src/gameView/launchFlow.ts) tient les états, sans 3D, avec ses tests. [`main.ts`](../../src/main.ts) applique ce qu’il demande.

## `OUV-3` Écran d’accueil

**Statut : livré, 1er janv. 2027, à juger par l’auteur.** La braise, le titre qui s’allume, la chanson, puis le menu sur l’image peinte.

**Ce qui a été choisi en le faisant, et que l’auteur peut changer :**

- **Le bouton « Souffler sur la braise » est là tout de suite**, même si la vallée charge encore. Qui choisit de jouer avant la fin retrouve la braise et son pourcentage.
- **Le titre se trace en 3,6 secondes**, puis rejoint la barre. Un clic ou une touche l’abrège.
- **Revenir d’une partie montre le menu directement**, sans braise ni chanson : le feu et le vent seulement.
- **La chanson chantée** se joue une fois par visite. Aucun son n’est demandé avant le geste du joueur. Le son coupé le reste à la visite suivante, et vaut aussi pour l’intro.
- **Les derniers événements** : naissances, accueils, départs, morts, savoirs, objectifs, et le premier ouvrage de chaque sorte. Les 30 derniers se lisent. Une partie commencée avant ce jour n’en montre aucun au début : la sauvegarde passe au format 16 et le récit part de la reprise.
- **Les notes de version** sont dans [releaseNotes.ts](../../src/releaseNotes.ts). La note 0.4.0 s’affiche « Prochaine version » tant que le jeu est en 0.2.0.
- **Réglages** contient le son et le plein écran ; `OUV-5` y a ajouté les volumes. **Crédits** est déjà complet pour la chanson, les voix et les instruments.

**Corrigé au passage :** derrière l’accueil et l’intro, la partie captait encore Échap, Espace et les flèches. Une seule règle fait taire toutes ses touches, dans [typing.ts](../../src/typing.ts).

**Vérifié dans la version publiée :** première visite, partie de 9 habitants reprise en un clic après le souffle, nouvelle partie demandée deux fois, retour depuis la partie, clavier seul, fenêtre étroite, mouvement réduit, absence de WebGPU. Le titre s’anime sans saccade une fois la vallée chargée ; il n’a pas été mesuré pendant le chargement. Le son n’a pas été écouté : c’est à l’oreille de l’auteur.

**Ce qui était proposé : allumer le tison.**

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
- **Les notes de version** s’écrivent à la main, en français simple, dans un fichier du dépôt embarqué avec le jeu. Un test vérifie que la version publiée a sa note.

- Tout se fait au clavier et à la souris. Le contraste du texte tient sur une vallée enneigée comme de nuit.
- Le système demande moins d’animations : la caméra reste fixe et le titre paraît allumé.
- Une partie illisible garde son message actuel. Sans WebGPU, l’accueil le dit et ne propose pas de jouer.
- **La chanson** : la version chantée, déjà validée. **Proposition :** une seule fois, 2 min 52, puis le feu et le vent. La règle du [son](../son.md#la-règle) veut une musique rare.

La structure est validée. Les textes de la maquette sont des exemples.

## `OUV-4` L’intro au début d’une partie

**Statut : livré, 1er janv. 2027, à juger par l’auteur.** Une nuit passe entre la fin de l’intro et le premier matin.

- **Le soir, 4,5 secondes.** Le titre s’est effacé. Le soleil se couche, Awa et Tor vivent encore, et la caméra part vers la vue du jeu en tournant autour du camp.
- **Le noir, environ une seconde et demie**, avec « Jour 1 ». Il cache l’échange des modèles, le départ des objets et la fin du cadre 16/9. Il dure plus longtemps sur une machine lente, quatre secondes au plus après l’échange.
- **L’aube, 4,5 secondes**, de 5 h à 7 h. La caméra finit son trajet exactement sur la vue du jeu, puis l’interface paraît en fondu. La partie est en pause, comme avant.
- **Passer** marche aussi pendant la nuit.
- **L’intro se prépare pendant que le joueur est au menu**, s’il n’a pas de partie enregistrée. Sur la machine d’essai, la préparation prend une vingtaine de secondes ; restée finie d’avance, elle ne fait plus attendre. Qui a déjà une partie ne télécharge rien d’avance : il attend derrière la braise, et peut passer.

**Corrigé au passage :** passer l’intro pendant la tempête laissait la neige tomber sur la partie, en plein été.

**Ce qui reste visible :** l’ancien décor est vide, sans tuniques, hache ni panier au matin, et Awa et Tor sont en slip. Le noir le cache sans l’expliquer.

- **Figé par l’auteur, 1er janv. 2027.** Elle ne se joue que sur une nouvelle partie, jamais sur une reprise. En plein écran (figé, storyboard).
- « Rejouer », dans une partie, ouvre aussi une nouvelle partie : l’intro se joue.
- **Passer** (fait dans `OUV-2`) : Échap, ou un bouton qui paraît au premier mouvement de souris. Passer mène au même premier matin.
- La scène de l’intro se monte pendant que le joueur est à l’accueil sans partie, ou dès qu’il choisit Nouvelle partie. Si elle n’est pas prête, la braise couve jusqu’à ce qu’elle le soit.

**Pourquoi une nuit.** La fin du plan 10 et le début du jeu ne montrent pas la même chose :

| | Fin de l’intro | Début du jeu |
| - | -------------- | ------------ |
| Heure | 18 h 30, été | 7 h, fin d’été |
| Caméra | De face, plus haute | De côté (54°), plus basse |
| Champ de la caméra | 54° | 54° |
| Awa et Tor | À côté de leurs affaires, modèles de gros plan | Ailleurs au camp, modèles du jeu, en slip |
| Au sol | Tuniques, hache, fagot, panier | Rien |

**Ce qui était proposé : une nuit passe.** Le titre s’efface, le soleil se couche, la nuit défile en quelques secondes pendant que la caméra glisse vers la vue du jeu, puis le matin se lève : « Jour 1 ». L’obscurité cache l’échange des modèles et le départ des objets. L’image ne se coupe jamais, et le récit tient : le joueur arrive au premier matin.

## `OUV-5` Réglages et crédits

**Statut : livré, 1er janv. 2027, à juger par l’auteur.**

- **Les mêmes commandes** dans Réglages, sur l’accueil, et dans le panneau des réglages de la partie (touche H, « Son ») : son allumé ou non, quatre volumes, sous-titres.
- **Bruits** règle ensemble les fonds (vent, rivière, feu) et les effets (pas, souffle).
- Un changement s’entend tout de suite sur l’accueil. L’intro prend les réglages au moment où elle part.
- Ils se gardent d’une visite à l’autre, à part de la partie : effacer une partie ne les touche pas.
- La musique de l’intro s’éteint maintenant avec le jour, au lieu d’être coupée.
- **Dans la partie, seuls les gestes du travail s’entendent** (`SON-5`). Le panneau le dit. Son ambiance (`SON-4`) n’aura qu’à suivre les mêmes volumes.

- Volumes : général, musique, bruits, voix. Sous-titres : oui ou non. Gardés d’une visite à l’autre, à côté des réglages actuels.
- Ces réglages s’ouvrent depuis l’accueil et depuis la partie.
- **Crédits obligatoires** (faits dans `OUV-3`). La chanson demande deux citations : « Vocal: CHiAKi (DiffSinger) », « Guide Vocal: CHiAKi (DiffSinger) » pour Tor, et « wik_wav, Lem singing corpus, CC BY 4.0, voix modifiée » ([droits](../gdd/chanson.md#lessai-chanté)).

## `OUV-6` Poids, droits, mise en ligne

**Statut : livré, 1er janv. 2027. Pas encore en ligne.**

**Poids.** Relevé du réseau sur la version publiée, chanson de l’accueil non comptée (2,7 Mo, lue au fur et à mesure) :

| Ce que fait le joueur | Téléchargé |
| --------------------- | ---------- |
| Arriver à l’accueil et reprendre sa partie | 22,4 Mo, **rien de l’intro** |
| Lancer une nouvelle partie, intro comprise | 37 Mo |

- La musique de l’intro passe du MP3 à l’Opus : 1,8 Mo au lieu de 2,4. Elle vient du MP3 validé. Le script d’aujourd’hui ne redonne pas exactement ce rendu : le recomposer aurait changé une musique déjà approuvée.
- La règle est gardée par des tests : une reprise ne demande ni l’intro, ni ses modèles, ni ses sons.

**Droits.** La banque est *Universal Sound FX*, d’Imphenzia, achetée dans un lot Unity de Humble Bundle. La clé s’échange sur l’Asset Store : c’est le [contrat d’Unity](https://unity.com/legal/as-terms) qui s’applique.

- **Permis** : l’employer dans un jeu, même commercial, [même sans le moteur Unity](https://support.unity.com/hc/en-us/articles/34387186019988-Can-I-use-assets-from-the-Asset-Store-with-other-engines), si les sons y sont intégrés et n’en sont pas l’essentiel.
- **Interdit** : laisser le joueur prendre les fichiers bruts, les redistribuer, ou les donner à apprendre à une IA.
- **Corrigé pour cela.** Le jeu servait chaque bruit à sa propre adresse. Il les sert maintenant groupés, en deux paquets : `accueil.sons` et `scenes.sons`. Les sons que rien ne joue ne partent plus. Dans le code : [`soundPack.ts`](../../src/soundPack.ts) et [`soundPublishing.ts`](../../src/soundPublishing.ts).
- **Limite.** Un paquet n’est pas un coffre : quelqu’un de décidé peut l’ouvrir, comme dans tout jeu. Aucun texte lu ne parle du cas d’un jeu web. C’est une lecture, pas un avis de juriste.
- Le dépôt public ne contient aucun bruit de la banque, ni aujourd’hui ni dans son historique. Une copie neuve se construit sans eux, et la compilation le dit.

**Hors des sons**, réponses de l’auteur le 1er janv. 2027 :

- **Meshy** : compte Pro. Selon ses [conditions](https://www.meshy.ai/terms-of-use), les modèles créés avec une formule payante sont au client, même pour un jeu commercial, et aucune citation n’est demandée. Un modèle créé avec la formule gratuite, lui, demande de citer Meshy (CC BY 4.0).
- **Mixamo** : le dépôt public contient le fichier d’origine, `documentation/mocup/models/anim-mixamo-source.glb`. L’auteur choisit de l’y garder.

**Version 0.4.0.** La note de version parle aussi du grand froid et du champ. L’onglet du navigateur s’appelle « Tison ». Mise en ligne : [diffusion.md](../diffusion.md).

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
