# Studio de cut scenes

**Statut :** livré, du décor à l’export du film. L’intro s’y joue en entier, avec ses sons, ses deux répliques et son titre. Reste le trident sur les clés de caméra et d’acteur (`STU-7`). Suivi : [sprint-studio.md](sprint-studio.md).

Un outil local pour monter et rejouer en temps réel les cut scenes du jeu. Il est commité dans le dépôt, mais n’est jamais publié avec le jeu. Il sert d’abord à l’intro du [storyboard](gdd/storyboard.md), puis aux scènes de découverte du [scénario](gdd/scenario.md#scènes-à-montrer).

## Lancer

`pnpm studio` ouvre `studio.html` sur le serveur de dev. Le studio charge `cinematics/intro.sequence.json`. Pour une autre séquence, ajouter `?sequence=<id>` à l’adresse.

| Raccourci | Effet |
| --------- | ----- |
| Espace | Lire ou arrêter |
| V | Passer de la vue du plan à la vue libre, et retour |
| K | La vue libre devient une clé de caméra, à la tête de lecture |
| Suppr | Supprimer la clé, le modèle ou le son sélectionné |
| R, Maj+R | Tourner le modèle sélectionné de 15°, dans un sens ou dans l’autre |
| G | Suivre le terrain, ou garder l’altitude, quand on déplace un modèle |
| B | Montrer l’image brute, sans les réglages du directeur photo, ou y revenir |
| Ctrl+D | Dupliquer le modèle ou le son sélectionné |
| Ctrl + molette | Agrandir la timeline, sous le curseur |
| Échap | Arrêter la pose en cours, puis désélectionner |
| Page précédente, Page suivante | Plan précédent, plan suivant |
| Ctrl+Z, Ctrl+Y | Annuler, rétablir |
| Ctrl+S | Enregistrer dans `cinematics/` |

« Poser Awa » ou « Poser Tor », puis un clic au sol, place une clé de l’acteur. Un glisser fait tourner la vue sans poser de clé.

## Composer le décor

Trois panneaux servent à composer : « Ressources » pour choisir un modèle, la vue pour le placer, « Décor » pour retrouver ceux qui sont posés.

- **Ajouter** : glisser un modèle des Ressources dans la vue. Ou le choisir, puis cliquer sur le sol : chaque clic en pose un autre, Échap arrête.
- **Déplacer** : cliquer un modèle, puis tirer une flèche ou un carré du trident. On peut aussi glisser le modèle lui-même. Maj + glisser le fait tourner.
- **Régler** : l’inspecteur donne la position, la hauteur au-dessus du sol, la rotation, la taille et les plans où on le voit.
- **Supprimer** : Suppr. « Revenir au décor d’origine » rend tous les modèles de départ. Tout s’annule avec Ctrl+Z.

**Suivre le terrain.** Le bouton est allumé au départ. Un modèle déplacé garde alors sa hauteur au-dessus du sol, et suit la pente. La flèche verte règle cette hauteur. Bouton éteint, le modèle garde son altitude : il peut sortir du sol ou s’y enfoncer.

**Le panneau « Ressources »** range les modèles par catégorie, avec une vignette. Il a une recherche, une vue en liste et trois tailles de vignettes. Il reprend le panneau du même nom de w3dts studio.

**Le panneau « Décor »** est l’arbre des modèles posés, comme « Hierarchy » dans w3dts studio. Survoler une ligne entoure le modèle dans la vue. Un double-clic le cadre. L’œil masque un modèle ou une catégorie pour travailler : ce choix ne s’enregistre pas.

Un décor sert à plusieurs plans : un changement se voit dans tous. Pour un seul plan, régler « Visible dans ». Dans la Combe, on ajoute des modèles, mais les arbres, les pierres et les bêtes de la vallée ne se modifient pas.

**Ce qui ne se choisit pas dans la vue.** Le sol peint, l’herbe, le torrent, la fumée, les lueurs de braise et les arbres lointains font partie du décor et se règlent dans son fichier. Une braise suit son modèle : déplacer le panier du tison déplace sa lumière. Le panier porté a aussi sa braise. Dans la neige du camp, les empreintes naissent sous les pas de l’acteur qui marche : déplacer ses clés déplace ses traces.

**Ajouter ses propres modèles.** « Importer », ou déposer un `.glb` sur le panneau Ressources. Le studio le copie dans `public/models/`, avec un nom en minuscules, chiffres et tirets, et n’écrase jamais un fichier. Le modèle apparaît sous « Autres ». Il doit être fait comme les modèles `r8` : un seul maillage et une texture de couleur.

## Régler l’image : « Directeur photo »

Le panneau est un onglet à côté de l’inspecteur. Il règle l’image du plan courant. Chaque plan a la sienne, et la coupe reste franche.

- **Composition** : un guide sur la vue (tiers, nombre d’or, diagonales, centre, marges), le format avec ses bandes noires (16:9, 1,85, 2,39), et le cadrage d’un acteur.
- **Cadrer un acteur** : choisir Awa ou Tor, sa place dans l’image, puis la valeur de plan, du gros plan à l’ensemble. Le studio pose une clé de caméra à la tête de lecture. L’axe et la focale ne changent pas : la caméra avance, recule ou glisse de côté.
- **Profondeur** : l’ouverture dose le flou. Le point net vient des clés de caméra, ou suit Awa ou Tor. « Viser dans la vue » le règle d’un clic. Sur une clé, il ne change qu’elle ; entre deux clés, il change tout le plan.
- **Lumière et couleur** : exposition, contraste, température, teinte, saturation, couleur des ombres et des lumières. Sept ambiances servent de point de départ. Elles ne touchent ni à la profondeur, ni au format.
- **Air** : la brume froide traîne au sol, dérive et s’écarte du feu. Si le décor a une ouverture, le jour y dessine un rayon. La chaleur fait trembler l’image au-dessus d’un feu qui brûle : elle ne se voit que dans un décor qui a des flammes.
- **Tison** : la portée, en mètres, de sa lumière orange. Avec une saturation à -1, c’est la seule couleur de l’image : l’ambiance « Tison » règle les deux. La propagation, en secondes, rend la couleur à tout le plan : elle part de la braise au début du plan, et gagne le ciel au bout de ce temps.
- **Scintillement** : le tison scintille tout seul, sur tous les plans. L’éclat dépend de l’instant du plan : on le retrouve à chaque lecture. En pause, il se fige.
- **Couleur du soleil** : dans une image sans couleur, le ciel et ce que le soleil éclaire gardent un peu d’or autour de lui. Les ombres restent grises.
- **Force du tison** : elle se règle à la tête de lecture, comme un visage. Changer la force pose une clé sur la piste « Tison » de la timeline. À 1, il brûle bien ; près de 0, il reste un point rouge qui n’éclaire plus rien ; à 0, il est mort. Sans clé, il brûle bien pendant tout le plan.
- **Effets** : halo, vignettage, grain, aberration.

« Brut » compare avec l’image sans réglages. « À tous les plans » donne l’image du plan à toute la séquence. Un geste sur un curseur s’annule en une fois.

En vue libre, on ne voit que la lumière, la couleur et le halo : le flou, les bandes et le reste gêneraient le travail. Un cadre vert y montre le plan net de la caméra.

## Régler l’heure et la météo : « Heure et météo »

Le panneau est un onglet à côté du directeur photo. Il règle le plan courant, et la coupe reste franche.

- **Heure** : un curseur, vu en direct, et six repères, de l’aube à la nuit. Elle donne le soleil, les ombres et le ciel.
- **Météo** : clair, brume, pluie, tempête de pluie, neige, tempête de neige. Dans une tempête, le vent couche la pluie ou les flocons et secoue les arbres, le ciel est plus sombre et la brume plus épaisse. La tempête de neige soulève aussi des voiles au ras du sol. Quand la caméra filme de haut, la neige et la brume montent avec elle.
- **Saison** : printemps, été, automne, hiver.

La pluie et la neige tombent dans tous les décors, sauf à l’intérieur de la hutte. Les deux tempêtes n’existent que dans le studio : le jeu ne les tire pas.

## Le corps des acteurs

Le geste d’un acteur se choisit à l’inspecteur, clé par clé. Quatorze choses s’ajoutent au geste filmé :

- **Panier** : l’acteur tient le panier du tison à deux mains, contre lui. Les bras se plient d’eux-mêmes jusqu’aux flancs du panier, debout ou en marche. Le panier de cueillette ne sert que dans le jeu.
- **Hache, et hache avec fagot** (`axe`, `axe-faggot`) : la main droite se ferme sur le manche. Le fagot tient en travers du dos et suit le buste.
- **`Sitting_Cold`** : assis dans le froid. L’acteur souffle dans ses mains, les frotte, les pose sur ses genoux, puis frissonne des épaules. La boucle dure neuf secondes. Dans `Sitting_Idle`, le même geste sans ce jeu, le corps est presque immobile.
- **`Losing_Balance`** : le pied glisse. Le corps part, puis se rattrape. Avec le panier, les deux mains ne le lâchent pas.
- **`Lending_Hand`** : l’acteur tend la main gauche vers l’autre. Dès que l’autre est à portée, il lui soutient l’avant-bras.
- **`Pointing_Ahead`** : le bras gauche montre le lointain, devant et de côté. La main droite reste libre pour la hache.
- **`Blowing_Ember`** : à genoux, penché sur le panier posé sur les cuisses. Trois souffles, puis un soupir. À jouer avec le panier.
- **`Feeding_Ember`** : un genou à terre, un fagot de brindilles dans la main gauche. La droite les donne une à une à la braise que porte l’autre.
- **`Shaping_Stone`** : un genou à terre, un galet dans chaque main. Deux chocs, puis il lève le galet taillé et le regarde. L’avant-bras pivote autour du coude, et la main reste dans son prolongement.
- **`Gathering_Ember`** : à genoux, l’acteur remue les braises, s’arrête, puis en fait tomber une dans le panier, qui s’allume.
- **`Holding_Close`** : il serre le panier contre lui.
- **`Standing_Up`** : assis, il se lève en poussant sur ses genoux. Ses pieds restent plantés.
- **`Laying_Load`** : à quatre pattes, l’acteur pose la hache de la main droite, puis le fagot de la gauche. Les objets sont ceux du décor : le geste les amène jusqu’à leur place.
- **`Laying_Basket`** : à genoux, l’acteur pose le tison du décor à deux mains, ouvre les doigts l’un après l’autre, puis ramène les mains.

`Blowing_Ember` et `Feeding_Ember` suivent le minutage du plan 5, depuis le début du geste. `Gathering_Ember` suit celui du plan 2. Les deux derniers suivent celui du plan 9. Ils ne montrent que des bras : la vue du plan cache la tête, et le corps passe en partie sous le sol. La vue libre le montre.

## Faire jouer les acteurs : « Jeu »

Le panneau est un onglet à côté de « Heure et météo ». Il règle le visage d’Awa ou de Tor à la tête de lecture. S’il n’y a pas encore de clé à cet endroit, un réglage en pose une.

- **Expression** : onze expressions et une force.
- **Passage** : le temps mis pour arriver à cette expression et à ce regard. Il finit sur la clé. À zéro, le changement est net.
- **Regard** : droit devant, la caméra, l’autre acteur, ou un point choisi d’un clic dans la vue. La tête, le cou et les yeux se partagent le chemin. Personne ne regarde derrière soi : il faut d’abord tourner l’acteur.

Chaque acteur a une piste « Visage » dans la timeline. Une clé s’y choisit, se déplace dans le temps depuis l’inspecteur et se supprime avec Suppr.

Awa et Tor jouent en version gros plan : le visage et les yeux bougent. Leur teint, leur morphologie et leur tenue viennent de leur fiche du [studio d’avatar](avatar.md). Une fiche sans tenue donne le manteau d’hiver, et la tenue de voyage dans les plans d’été. « Tenue » en choisit une autre pour le plan courant.

« Anciennes tenues usées » remet les costumes d’avant, au visage peint, pour comparer. Ce choix ne s’enregistre pas.

## Passer d’un plan à l’autre, poser le titre

Ces réglages sont dans l’inspecteur, avec la durée du plan.

- **Arrivée** : coupe franche, fondu enchaîné, par le noir ou par le blanc. Le noir et le blanc montent avant la coupe et redescendent après. Au premier plan, le noir ouvre la séquence.
- **Passage** : sa durée, jusqu’à 4 s.
- **Titre du jeu** : coché, le logo s’allume à l’instant choisi. Il faut 5 s pour voir toute son animation. Il s’efface pendant la dernière seconde du plan.

Le fondu enchaîné garde la dernière image du plan d’avant, immobile. Elle n’existe qu’après une lecture : en se plaçant à la main juste après la coupe, on voit le nouveau plan seul.

## Poser la musique et les bruits : « Sons »

Le panneau est un onglet à côté du croquis. Il liste les sons de `public/sounds/`.

- **Importer** : le bouton, ou déposer des fichiers sur le panneau. Formats : MP3, Ogg, Opus, WAV et FLAC. Le nom passe en minuscules, chiffres et tirets, et aucun fichier n’est écrasé.
- **Écouter** : le triangle joue le fichier seul, sans le poser.
- **Poser** : glisser le son sur une piste de la timeline, ou « Poser » à la tête de lecture. Dans ce cas, un fichier de 30 secondes ou plus va sur « Musique », les autres sur « Bruitages ».

La timeline a quatre pistes de son : Voix, Musique, Ambiance et Bruitages. Chaque son y montre sa force, avec son volume et ses fondus. Deux sons en même temps prennent deux lignes.

- **Déplacer** : glisser le son. Il s’accroche aux coupes, à la tête de lecture et aux autres sons ; Maj le libère.
- **Raccourcir** : tirer un bord. Ce qu’on entend ne glisse pas dans le temps.
- **Régler** : l’inspecteur donne la piste, le volume (jusqu’à 200 %), les fondus et la boucle. Le volume s’entend pendant qu’on le règle.
- **Écoute** : le haut-parleur d’une piste la coupe, et le curseur à côté du zoom règle le volume général. Ces choix ne s’enregistrent pas.

Un son appartient au plan où il commence : si un plan d’avant change de durée, le son suit le sien. Il peut déborder sur les plans suivants, et une seule musique peut donc couvrir toute l’intro. En pause, rien ne sonne.

**Le dépôt est public.** Un son commité dans `public/sounds/` peut être téléchargé par tous. Avant de commiter un son d’une banque achetée, vérifier que sa licence le permet.

### Les répliques

Une réplique se pose sur la piste « Voix ». Trois choses suivent alors seules :

- **les lèvres** de celui qui parle, même si la réplique est déplacée ou raccourcie ;
- **le sous-titre**, en vue du plan : la phrase dans la langue, puis en français. Il reste 1,6 s après la voix, même si le plan change ;
- **la musique et l’ambiance**, qui baissent de moitié (6 dB) le temps de la phrase. Les bruitages ne baissent pas.

Le texte et le moment de chaque lettre sont dans `cinematics/lines.json`. Un autre son posé sur cette piste fait baisser la musique, mais n’a ni lèvres ni sous-titre.

### Refaire les sons de l’intro

```powershell
python scripts/prepare-sounds.py
```

Le script écrit dans `public/sounds/`. On peut lui donner des noms, pour ne refaire que ceux-là.

| Nom | D’où il vient | Dans Git |
| --- | ------------- | -------- |
| `banque-…` | La banque de l’auteur, sur `J:` (ou la variable `SOUND_BANK`) | Non, ignoré |
| `souffle-…`, `cigales` | Calculés, en attendant de vraies prises | Oui |
| `tor-…` | La voix de synthèse choisie pour Tor ([voix.md](voix.md)), à qui on donne ensuite [sa voix de chanteur](gdd/chanson.md) | Oui |

Sur un autre poste, sans la banque, le studio signale les sons absents et joue le reste. Tous les fichiers sortent à une force connue : ce qui dure à −24 dB en moyenne, ce qui frappe à −6 dB au plus fort. Les volumes de la timeline se comparent donc entre eux.

Pour changer une réplique, modifier `SAID` en tête du script.

## Sortir un film ou une photo : « Exporter »

L’onglet « Exporter » fabrique un fichier à partir de la séquence. Il ne filme pas l’écran : chaque image est calculée, puis gardée. Une machine lente met plus de temps, mais le film reste fluide.

| Réglage | Choix |
| ------- | ----- |
| Taille | 4K ou Full HD, pour le film et la photo |
| Titre, sous-titres | Avec ou sans |
| Partie | Toute la séquence, ou le plan courant |
| Images par seconde | 60 ou 30 |

- **Film.** Un MP4 en H.264, avec le son mixé en AAC à 192 kb/s. Compter environ 60 Mb/s en 4K 60.
- **Photo.** Un PNG de l’image sous la tête de lecture.
- **Où.** Dans le dossier `exports/` du projet, que Git ignore. Le nom porte la date et l’heure : un export n’en écrase pas un autre.
- **Pendant l’export.** Le studio est couvert et n’obéit plus. « Arrêter » interrompt et efface le fichier commencé.
- **Toujours dans le film.** Les modèles masqués, les pistes coupées à l’écoute et les réglages coupés par B : ce ne sont que des aides de travail.
- **Son absent.** S’il manque un fichier de son, l’export s’arrête et le dit.

Garder l’onglet du navigateur au premier plan : caché, il ralentit.

## Ce qui est figé

- **Local, hors du jeu publié.** Le studio vit dans une seconde page, `studio.html`, ouverte par `pnpm studio`. Cette page n’est pas une entrée de `vite build`, et le jeu n’importe jamais `src/studio/`.
- **Commité.** Le code du studio et les séquences sont dans le dépôt. Le studio écrit les fichiers, et l’auteur committe.
- **Moteur w3dts.** [`@naanouff/w3dts-editor`](https://www.npmjs.com/package/@naanouff/w3dts-editor) fournit la sélection, le picking, les gizmos et les lignes du frustum caméra. [`@naanouff/w3dts-editor-ui`](https://www.npmjs.com/package/@naanouff/w3dts-editor-ui) fournit le cadre d’éditeur : panneaux `EditorDock` (Dockview), menus, `NumericStepper`, `ThemedSelect`, thème.
- **React seulement dans le studio.** `w3dts-editor-ui` demande React, Dockview et lucide-react. Ils entrent en dépendances de développement. Le jeu reste en TypeScript sans React.
- **Première validation.** L’intro entière se joue en temps réel : dix plans, environ 91 s, avec la caméra, Awa et Tor. La montagne n’existe pas dans la vallée. Le studio apporte donc ses décors en blocking : cinq îlots. Chaque décor a son centre en 0, 0, 0 et sa propre racine ; seul celui du plan se montre. Les clés de l’intro sont un premier jet, à reprendre contre les croquis.

## Pourquoi un studio

Le storyboard fixe le cadrage, les mouvements et le jeu de chaque plan. Pour le tourner, il faut placer une caméra dans le décor, la faire bouger dans le temps, faire marcher Awa et Tor, et revoir le plan aussitôt. Écrire ces valeurs à la main dans le code est lent, et on ne voit le résultat qu’en relançant. Le studio montre le plan pendant qu’on le règle.

## Architecture

Trois couches, une raison de changer chacune :

- `src/cinematic/` : le modèle de séquence, pur, sans w3dts, testé en TDD. Le jeu pourra le lire plus tard.
- `src/cinematic/stage/` : la mise en scène w3dts. Elle charge le décor du plan et applique la caméra et les poses données par le modèle.
- `src/studio/` : l’interface React. Elle édite la séquence et ne calcule rien.
- `src/cinematic/player/` : ce qui joue une séquence, sans React : le son, le titre, les fondus et les sous-titres. Le jeu et le studio s’en servent.

```mermaid
flowchart LR
  Json["cinematics/intro.sequence.json"] --> Model["src/cinematic : modèle pur"]
  Model --> Stage["src/cinematic/stage : mise en scène w3dts"]
  Stage --> Viewport[Vue du studio]
  Studio["src/studio : React et editor-ui"] --> Model
  Studio --> Viewport
  Studio -->|"PUT, en dev seulement"| Plugin[Plugin Vite]
  Plugin --> Json
  Studio -->|"src/studio/film : image par image"| Film["exports/ : MP4 et PNG"]
  Game["Jeu, plus tard"] -.-> Stage
```

## Une séquence

Un fichier JSON par séquence, dans `cinematics/<id>.sequence.json`. Il porte un numéro de version et contient :

- `format` : `fullscreen` pour l’intro, `pip` pour les scènes en petite fenêtre.
- `shots[]` : l’identifiant du plan (`intro-01`…), sa durée, son décor, son ambiance (heure, météo, saison), son croquis et sa note.
- `shots[].entry`, facultatif : le passage depuis le plan d’avant (`dissolve`, `black` ou `white`) et sa durée. Sans lui, la coupe est franche.
- `shots[].title`, facultatif : la seconde où le titre du jeu s’allume.
- `shots[].sounds` : les sons qui commencent dans ce plan, avec leur fichier, leur piste, leur instant, leur volume, leurs fondus et leur boucle.
- `shots[].outfits`, facultatif : la tenue d’un acteur pour ce plan.
- `fire[]`, dans un plan, facultatif : la force du tison dans le temps, de 0 à 1.
- `shots[].camera` : les clés de caméra du plan, avec le temps, l’œil, la cible, la focale, la mise au point et l’interpolation.
- `shots[].look` : l’image du plan. Seuls les réglages qui changent quelque chose y sont ; un plan neutre n’en a pas.
- `shots[].actors.awa` et `shots[].actors.tor` : les clés d’acteur du plan, avec le temps, la position au sol, l’orientation, le clip joué, l’objet porté (rien, panier ou hache) et l’interpolation.
- `shots[].faces` : les clés de visage, avec le temps, l’expression, sa force, le regard, le point regardé et la durée du passage. Un plan sans clé de visage n’en a pas.
- `sets` : les décors recomposés, par nom. Chacun donne la liste complète de ses modèles. Un décor absent garde ses modèles d’origine. `tilt`, facultatif, penche un modèle sur le côté, en radians : la hache couchée des plans 3, 5, 9 et 10. Le studio le garde, mais n’a pas encore de champ pour le régler.

Les clés vivent dans leur plan, et leurs temps sont relatifs au plan. Rien n’est interpolé d’un plan au suivant : un passage mêle deux images finies, jamais deux jeux de clés. Un acteur sans clé dans un plan n’y paraît pas.

## Lots

### 1. Socle

- Dépendances de développement : `@naanouff/w3dts-editor`, `@naanouff/w3dts-editor-ui`, `react`, `react-dom`, `dockview`, `lucide-react@^0.577`.
- `studio.html` à la racine, le script `studio`, le JSX dans `tsconfig.json` pour `src/studio/**/*.tsx`.
- Un test verrouille `vite.config.ts` : la seule entrée du build reste `index.html`.
- `src/studio/main.tsx` monte un `EditorDock` à quatre panneaux : Vue, Timeline, Inspecteur, Croquis. La Vue démarre le moteur comme `src/main.ts`, sans HUD ni simulation.

### 2. Modèle et évaluateur, en TDD

- `src/cinematic/sequence.ts` : les types, `parseSequence`, qui rejette une version inconnue ou un plan invalide, et `serializeSequence`.
- `src/cinematic/evaluate.ts` : `evaluateSequence(seq, t)` rend le plan courant, la pose de la caméra et celle de chaque acteur. Les clés sont interpolées en linéaire, en adouci, ou en Catmull-Rom pour la caméra, sans jamais franchir une coupe.
- `src/cinematic/history.ts` : annuler et refaire, sur une pile de séquences immuables.
- Exemples de tests : `holds the last key after the final camera key`, `never interpolates across a cut`, `rejects a shot with a negative duration`.
- `cinematics/intro.sequence.json` : les dix plans du storyboard, leurs durées, un premier jet de caméra et d’acteurs.

### 3. Lecture en temps réel

- `src/cinematic/stage/setRoots.ts` : un nœud racine par décor, et un pour la vallée du jeu, tous en 0, 0, 0. On montre celui du plan, avec la vallée pour la combe. Le moteur ne cache avec un nœud que les modèles simples : ce fichier retire aussi les foules d’instances et éteint les fumées.
- `src/cinematic/stage/CinematicProject.ts` étend `ValleyProject`. La caméra de la vallée n’est plus guidée. À chaque image, il applique l’ambiance, la caméra et les poses données par l’évaluateur.
- La Timeline montre les plans en blocs et une tête de lecture. On y lit, met en pause, déplace la tête, et boucle sur le plan courant.
- Un cadre `fullscreen` ou `pip` dans la Vue, pour juger le plan à sa taille réelle.
- Le panneau Croquis montre l’image `gdd/storyboard/intro-NN.jpg` et les notes du plan courant.

### 4. Édition de la caméra

- On bascule entre la vue libre et la vue du plan. « Poser une clé ici » enregistre la vue libre comme clé.
- En vue libre, on voit la trajectoire et le frustum de la caméra du plan (`buildCameraFrustumLineSegments`). Une clé se règle à l’inspecteur, ou se repose depuis la vue libre. Le gizmo attend `STU-7`.
- L’inspecteur modifie la clé sélectionnée : focale, mise au point, interpolation.
- Un plugin Vite, actif seulement en dev (`apply: 'serve'`), lit et écrit `cinematics/*.sequence.json`. Il valide chaque fichier par `parseSequence` avant de l’écrire. Un raccourci clavier enregistre.

### 5. Acteurs : Awa et Tor

- Les corps viennent de `corps-f-adulte.glb` et `corps-h-adulte.glb`. Ils se placent par le même spawn que les habitants du camp. La marche et le clip passent par `PoseMixer`. La hache s’affiche comme les outils des habitants. `stage/bodyPlay.ts` ajoute le reste après le geste et avant le regard : le panier du tison tenu à deux mains, et le froid de `Sitting_Cold`.
- On pose chaque clé d’acteur par un clic au sol. L’inspecteur règle la position, l’orientation, le clip et l’objet porté. Le gizmo attend `STU-7`.
- Entre deux clés, l’acteur joue le clip de marche, calé sur la distance parcourue.

### 6. Décors de l’intro, en blocking

Un décor est un fichier de `src/cinematic/sets/` : relief, couleur du sol en chaque point, modèles posés et habillage. `sets.ts` les réunit. `stage/sceneryStage.ts` construit au démarrage les sols et l’habillage, `stage/propStage.ts` pose les modèles et suit les changements de la séquence. Seul le décor du plan est dessiné. Ajouter un décor, c’est ajouter un fichier et une entrée, sans switch central :

| Décor | Plans |
| ----- | ----- |
| `mountain-camp` : le camp enneigé, six huttes | 1, 3 |
| `hut-interior` : l’intérieur de la hutte | 2 |
| `torrent-slope` : la pente du torrent à la fonte des neiges | 4 |
| `forest-dusk` : la halte en forêt, le soir | 5 |
| `path` : le chemin | 6 |
| `overlook` : la crête au-dessus de la Combe, et la plaine en contrebas | 7 |
| `riverbank` : la grève aux galets, une rivière claire et ses truites | 8 |
| `combe` : la vallée existante, entourée de bois et d’une colline | 9 et 10 |

La forêt du soir a son propre soleil, bas et orangé, face à la caméra. Dans la Combe, un plan peut retirer l’herbe à un endroit et y mettre la terre à nu. Le jeu ne voit rien de tout cela.

**Le reflet.** Un décor qui a une eau claire (`clearWater`) s’y reflète. Le studio cherche le reflet dans l’image elle-même (SSR) : ce qui est hors du cadre ne se reflète pas, et le reflet s’éteint en douceur vers les bords. Les rides le brisent. Force et portée : `REFLECTION`, dans `src/cinematic/stage/picture.ts`. La passe est éteinte pour les autres décors et n’existe pas dans le jeu.

Les décors sont faits de modèles existants. L’heure du ciel, la météo et la saison changent à chaque coupe. Les précipitations suivent le décor du plan. Les assets finaux viendront à l’étape 5.

**De près et de loin.** Trois réglages facultatifs d’un îlot servent aux plans qui montrent le sol :

- `matter` dit, en chaque point, la part de neige, de pierraille et d’air. Le shader en tire le grain, les graviers et les crêtes pâles au loin ;
- `focus` resserre la grille du sol là où la caméra s’approche ;
- `scenery` accepte des feux (`fires`), des empreintes sous les pas des acteurs (`prints: true`), un sentier lointain (`trail`), des embruns (`sprays`) et un rayon de jour (`beam`), visible dans la brume.

Les sapins, arbres, buissons et touffes d’herbe plient au vent, comme dans le jeu. Le moteur ne donne pas l’orientation de chaque arbre : une tempête les secoue, elle ne les penche pas tous du même côté. La caméra du studio voit jusqu’à 900 m.

## Limites

Le détail est dans le [bilan du sprint](sprint-studio.md#bilan-du-2026-12-30). En bref :

- pas de trident sur les clés de caméra et d’acteur ;
- aucun bouton pour ajouter, supprimer ou déplacer un plan, ni pour créer une séquence : cela se fait dans le JSON ;
- deux acteurs, Awa et Tor ;
- l’image d’un plan ne varie pas pendant le plan, sauf le tison et sa propagation ;
- viser un modèle touche sa boîte, pas sa forme exacte ;
- une réplique nouvelle passe par `scripts/prepare-sounds.py`, pas par le studio.

### 7. Documentation

Mettre ce document à jour à chaque lot, avec le lancement, les raccourcis et les limites. Tenir à jour le [journal](journal.md) et les [idées](idees.md).

## Règles du chantier

- Lots 1 à 6 développés sur `feature/etape-4-blocking`, à la demande de l’auteur.
- Chaque lot passe `pnpm check` et `pnpm test` avant le suivant.
- Aucun commit sans demande de l’auteur.

## Hors de ce plan

Consignés dans les [idées](idees.md), pour plus tard :

- le lecteur dans le jeu : l’intro en plein écran au lancement, les scènes en petite fenêtre ;
- les séquences autres que l’intro.
