# Prompts — références 2D manquantes

**Statut :** prompts à utiliser, aucune image reçue  
**Date :** 29 déc. 2026  
**Liste de production :** [assets-par-ere.md](assets-par-ere.md)  
**Références déjà reçues :** [references-assets/](references-assets/README.md)

La liste de production compte des assets sans image propre. Ces prompts les dessinent, un sujet par image. Chaque image sert ensuite à créer la **référence 3D** : elle montre donc une forme entière, sur fond blanc, sans rien qui la cache.

La référence 3D guide le modèle du jeu. Elle ne le remplace pas : il reste à la refaire au [budget B lissé](../mocup/illustrations/runtime/README.md).

## Mode d’emploi

1. Ouvrir une conversation neuve par ère. Joindre [`ref-puits`](references-assets/ref-puits.jpg) et [`ref-loup`](references-assets/ref-loup.jpg) pour le style. Le puits montre la matière, pas l’époque : ni sa manivelle ni son socle de terre ne se reprennent.
2. Coller le **socle** une fois. Pour un habitant, coller aussi le **complément habitant**.
3. Coller le bloc d’une ère. Demander ensuite chaque ligne par son nom : « Fais `ref-hache-polie` ».
4. Enregistrer l’image sous ce nom dans `references-assets/`.
5. Vérifier avant de passer à la 3D : sujet entier, fond blanc, aucun texte, aucun anachronisme.

Si l’outil 3D accepte plusieurs vues, demander aussi le dos avec le **complément dos**.

## Socle

```text
Je te donne une liste de sujets pour un jeu vidéo. Fais une seule image à la fois, celle que je nomme, et attends la suivante.
Chaque image servira à créer un modèle 3D.
Un seul sujet, entier, centré, avec une marge autour. Vue de trois quarts, légèrement de dessus. Perspective faible.
Fond blanc uni. Aucun décor, aucun socle de terre, aucune herbe ajoutée, aucune ombre portée.
Lumière douce et égale, sans reflet fort ni zone noire.
Style des images jointes : formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes. Aucun trait de contour.
Peu de petits détails : le sujet se verra de loin. Pas de fils, de brins ou de pièces trop fines.
Aucun texte, aucun numéro, aucun logo. Aucun personnage, sauf si la ligne en décrit un.
Respecte l’époque écrite en tête de liste.
Format 4:3.
```

## Compléments

Habitant. Joindre seulement les [corps types](../mocup/illustrations/corps-types/README.md) d’**adultes** pour les proportions. Pour un enfant, joindre plutôt la tenue d’adulte déjà obtenue pour la même ère :

```text
Personnage entier, debout, de face, pieds à plat. Bras écartés du corps à quarante-cinq degrés, mains ouvertes, jambes un peu écartées.
Style et proportions des images jointes ; un enfant est plus petit, avec la tête plus grande. Visage neutre et doux.
Tenue complète et simple, sans voile ni pan flottant.
Les cheveux ne cachent pas les épaules. Rien dans les mains, même si la tenue suggère un outil.
```

Dos :

```text
Même sujet, mêmes couleurs, mêmes proportions, même lumière. Vue de trois quarts arrière. Ne change rien d’autre.
```

Variante, pour un second palier ou un petit :

```text
Garde le style, l’échelle et les couleurs de l’image précédente. Change seulement ce que dit la ligne.
```

## Combien d’images

| Ère | Priorité 1 | Priorité 2 | Priorité 3 | Images |
| --- | ---------- | ---------- | ---------- | ------ |
| Néolithique | 24 | 6 | 1 | 31 |
| Village agricole | 35 | 16 | 3 | 54 |
| Âge des métaux | 20 | 14 | 0 | 34 |
| Âge du fer | 14 | 5 | 2 | 21 |
| Cité antique | 19 | 11 | 2 | 32 |
| Moyen Âge | 17 | 12 | 2 | 31 |
| Époque moderne | 15 | 10 | 0 | 25 |
| Âge industriel | 20 | 10 | 0 | 30 |
| Âge spatial | 18 | 6 | 2 | 26 |
| Voie de la vapeur | 6 | 2 | 0 | 8 |
| Voie du pétrole | 7 | 3 | 0 | 10 |
| Voie du plasma | 7 | 2 | 0 | 9 |
| Voie de l’atome | 6 | 2 | 1 | 9 |
| Sols | — | — | — | 6 |
| Compléments aux références reçues | — | — | — | 24 |
| **Total** | **208** | **99** | **13** | **350** |

**Proposition.** Commencer par la priorité 1 du néolithique et du village. Tester la suite 2D puis 3D sur trois sujets simples avant de tout générer : `ref-hache-polie`, `ref-grenier-poteaux`, `ref-tenue-peau-hiver-femme`. Un objet, un bâtiment, un habitant : on saura vite ce que l’outil 3D supporte.

À prévoir en 3D : les plantes, filets, clôtures et treillis passent mal. Leur image sert de guide, le modèle se fait à la main ou par le code.

---

## Néolithique

### Néolithique — priorité 1

```text
Époque : Europe tempérée, premiers paysans. Bois, os, pierre, peau, corde, terre cuite. Aucun métal, aucune roue, aucun tissu tissé, aucun clou.

N-13 ref-ancien : Un homme âgé, cheveux et barbe blancs, dos un peu voûté, tunique et cape de peau, mains vides.
N-13 ref-ancienne : Une femme âgée, longs cheveux gris tressés, tunique de peau longue, mains vides.
N-15 ref-hache-polie : Une hache : lame de pierre verte polie et lisse, emmanchée dans un manche de bois courbe, liens de cuir.
N-15 ref-polissoir : Un gros bloc de grès avec trois rainures creusées et lisses, une lame de pierre posée dessus.
N-16 ref-cadre-peaux : Un cadre de quatre branches liées, une peau de biche tendue au milieu par des cordes.
N-16 ref-cadre-peaux-vide : Le même cadre de quatre branches liées, sans peau, cordes pendantes.
N-17 ref-tas-peaux : Une pile de cinq peaux brunes et rousses, pliées.
N-17 ref-tas-os : Un petit tas d’os et de bois de cerf, propres et clairs.
N-19 ref-tenue-peau-ete-femme : Une femme adulte debout, tunique de peau courte à une épaule, ceinture de corde, sandales de cuir.
N-19 ref-tenue-peau-ete-homme : Un homme adulte debout, tunique de peau sans manches, ceinture de corde, sandales de cuir.
N-19 ref-tenue-peau-hiver-femme : Une femme adulte debout, manteau de fourrure fermé, jambières et bottes de peau, capuche baissée.
N-19 ref-tenue-peau-hiver-homme : Un homme adulte debout, manteau de fourrure, jambières et bottes de peau, bonnet de fourrure.
N-19 ref-tenue-peau-enfant : Un enfant debout, tunique de peau à manches longues, jambières et bottes de peau.
N-20 ref-poste-peche : Une petite plateforme de rondins sur quatre pieux, avec un râtelier de branches pour les lignes et un panier.
N-21 ref-hamecon-ligne : Un hameçon d’os attaché à une ligne de fibres enroulée sur un bâton.
N-21 ref-nasse : Une nasse d’osier en forme d’entonnoir allongé, tressage bien lisible.
N-27 ref-grenier-poteaux : Un petit grenier de bois et de chaume sur quatre gros poteaux, plancher haut, échelle de rondins, porte fermée.
N-28 ref-sac-graines : Un petit sac de peau ouvert, plein de graines dorées.
N-28 ref-jarre-graines : Une jarre de terre cuite faite à la main, pleine de graines, un couvercle de bois à côté.
N-29 ref-passant-homme : Un homme adulte debout, voyageur, grande cape de peau, hotte d’osier sur le dos, bâton de marche.
N-29 ref-passante-femme : Une femme adulte debout, voyageuse, manteau de peau clair, sac de graines en bandoulière, tresses.
N-31 ref-souche : Une souche d’arbre basse, coupe claire et irrégulière, racines visibles, un peu de mousse.
N-31 ref-jeune-arbre : Un jeune arbre feuillu mince, tronc fin, petite couronne ronde.
N-31 ref-pousse : Une pousse d’arbre de quelques feuilles, tige souple.
```

### Néolithique — priorité 2

```text
Époque : Europe tempérée, premiers paysans. Bois, os, pierre, peau, corde, terre cuite. Aucun métal, aucune roue, aucun tissu tissé, aucun clou.

N-14 ref-tetes-adultes : Planche de quatre têtes d’adultes, deux femmes et deux hommes, de trois quarts : cheveux et visages bien différents, un trait de famille commun.
N-14 ref-tetes-enfants : Planche de quatre têtes d’enfants et d’adolescents, de trois quarts, coiffures simples et différentes.
N-18 ref-aiguille-os : Une grande aiguille d’os avec son chas et une bobine de tendon.
N-18 ref-grattoir : Un grattoir de silex pris dans un court manche de bois.
N-30 ref-tombe-isolee : Un petit tertre de terre allongé, entouré de pierres, des fleurs des champs posées dessus.
N-32 ref-grande-hutte : Une grande hutte ovale de branches courbées et de peaux, assez large pour dix personnes, deux entrées sombres.
```

### Néolithique — priorité 3

```text
Époque : Europe tempérée, premiers paysans. Bois, os, pierre, peau, corde, terre cuite. Aucun métal, aucune roue, aucun tissu tissé, aucun clou.

N-25 ref-couche-chien : Un lit rond d’herbes sèches bordé de branches, une vieille peau dessus.
```

## Village agricole

### Village agricole — priorité 1

```text
Époque : Village de fermiers du néolithique. Bois, chaume, torchis, pierre, lin, terre cuite. Aucun métal, aucune roue, aucune brique, aucune vitre, aucune cheminée.

V-02 ref-lin-pousse : Une touffe de lin jeune, tiges fines vertes de mi-hauteur.
V-02 ref-lin-fleur : Une touffe de lin en fleur, tiges fines, petites fleurs bleues.
V-02 ref-lin-mur : Une touffe de lin mûr, tiges blondes, petites capsules rondes brunes.
V-03 ref-gerbe : Une gerbe de blé debout, liée au milieu par une tige.
V-03 ref-tas-paille : Un tas de paille bas et arrondi.
V-03 ref-aire-battage : Un disque de terre battue bordé de pierres, épis étalés, deux bâtons de battage.
V-04 ref-faucille-silex : Une faucille de bois courbe, tranchant fait de petits éclats de silex collés.
V-04 ref-houe-bois : Une houe taillée dans une branche fourchue, pointe de pierre liée par du cuir.
V-05 ref-tas-grain : Un tas de grain doré en cône.
V-05 ref-farine : Un bol de bois plein de farine claire, une petite pelle de bois.
V-05 ref-pain : Trois galettes de pain rondes et plates, empilées, croûte brune.
V-06 ref-meule-main : Une dalle de grès creusée et une molette de pierre posée dessus, un peu de farine.
V-08 ref-fosse-argile : Une petite fosse ouverte dans la terre, parois d’argile rousse en marches, un panier d’argile au bord.
V-09 ref-aire-cuisson : Un tas de poteries recouvert de branches et de mottes de terre, prêt à cuire, entouré de pierres. Sans feu.
V-10 ref-grande-jarre : Une grande jarre de terre cuite ventrue, bandes gravées simples, deux petites anses.
V-10 ref-tas-argile : Un tas de boules d’argile rousse humide.
V-12 ref-metier-tisser : Un métier à tisser vertical de bois, fils de lin tendus par des poids de terre cuite, toile à moitié faite.
V-12 ref-fuseau : Un fuseau de bois avec sa rondelle de terre cuite, fil de lin enroulé.
V-14 ref-tenue-lin-femme : Une femme adulte debout, robe de lin écru à manches courtes, ceinture tissée brune, chaussures de cuir.
V-14 ref-tenue-lin-homme : Un homme adulte debout, tunique de lin écru aux genoux, ceinture de cuir, jambières, chaussures de cuir.
V-14 ref-tenue-lin-enfant : Un enfant debout, tunique de lin simple aux genoux, ceinture de corde, chaussures de cuir.
V-15 ref-longue-maison : Une longue maison de torchis et de chaume, poteaux de bois apparents, une porte basse sur le long côté, petites ouvertures sans vitre.
V-15 ref-longue-maison-2 : La même longue maison agrandie : soubassement de pierre, toit plus épais, auvent sur la porte.
V-16 ref-abri-atelier : Un abri ouvert : quatre poteaux, toit de chaume, un établi de bois bas dessous.
V-16 ref-abri-atelier-mur : Un abri de chaume ouvert devant, fermé derrière par un mur de branches tressées, étagère de bois.
V-17 ref-foyer-cuivre : Un foyer creusé dans un socle de terre bordé de pierres, deux tuyères d’argile, un soufflet de peau. Sans feu.
V-18 ref-minerai-cuivre : Un petit tas de minerai vert et bleu, pierres anguleuses.
V-18 ref-creuset : Un creuset d’argile épais à bec verseur, traces vertes à l’intérieur.
V-19 ref-pois : Un plant de pois grimpant sur trois branches, gousses vertes et fleurs blanches.
V-19 ref-pois-jeune : Trois jeunes plants de pois, quelques feuilles rondes.
V-19 ref-lentilles : Un plant bas de lentilles, petites feuilles et petites gousses plates.
V-20 ref-cloture : Un pan de clôture droit, branches tressées entre cinq piquets.
V-20 ref-portillon : Un portillon de branches tressées, entre deux piquets, attaché par des liens de cuir.
V-29 ref-tombes-groupees : Trois tertres de terre voisins entourés de pierres, un poteau de bois sculpté simple.
V-29 ref-pierre-tombe : Une pierre dressée brute, un bol de terre cuite et des fleurs au pied.
```

### Village agricole — priorité 2

```text
Époque : Village de fermiers du néolithique. Bois, chaume, torchis, pierre, lin, terre cuite. Aucun métal, aucune roue, aucune brique, aucune vitre, aucune cheminée.

V-07 ref-four-pain : Un four de terre en dôme bas, bouche voûtée ouverte, posé sur un cercle de pierres. Sans feu.
V-11 ref-fumoir : Une cabane étroite de branches et de peaux, haute, une ouverture basse, des poissons suspendus dedans.
V-13 ref-etoffe-lin : Une pile de trois toiles de lin pliées, écru et brun.
V-13 ref-sac-lin : Un sac de lin rempli, fermé par une corde.
V-13 ref-filet-peche : Un filet de pêche de fibres, plié en éventail, petits poids de pierre au bord.
V-21 ref-abri-betes : Un abri bas ouvert devant, toit de chaume, sol de paille.
V-21 ref-abreuvoir : Un tronc creusé en auge, plein d’eau.
V-21 ref-foin : Une petite meule de foin ronde autour d’une perche.
V-22 ref-mouton-poil : Un mouton ancien à poil court brun, cornes recourbées, pattes fines. Pas de toison épaisse.
V-22 ref-agneau : Un agneau brun clair à poil court, debout sur ses pattes fines.
V-26 ref-porc : Un porc ancien proche du sanglier, poil brun court, dos arqué, oreilles droites.
V-26 ref-porcelet : Un porcelet brun à rayures claires.
V-28 ref-araire : Un araire tout en bois : une branche courbe pointue, un long timon, une poignée. Aucun soc de métal.
V-28 ref-joug : Un joug de bois pour deux bœufs, liens de cuir.
V-30 ref-palissade : Un pan de palissade légère, pieux fins taillés en pointe et liés.
V-30 ref-palissade-porte : Une porte de palissade à un battant, pieux liés, deux poteaux plus hauts.
```

### Village agricole — priorité 3

```text
Époque : Village de fermiers du néolithique. Bois, chaume, torchis, pierre, lin, terre cuite. Aucun métal, aucune roue, aucune brique, aucune vitre, aucune cheminée.

V-27 ref-lait : Une jatte de terre cuite pleine de lait.
V-27 ref-fromage : Deux petits fromages ronds sur une planche, une faisselle de terre cuite percée.
V-33 ref-souris : Une petite souris brune, grandes oreilles, assise sur ses pattes arrière.
```

## Âge des métaux

### Âge des métaux — priorité 1

```text
Époque : Âge du cuivre et du bronze. Bois, chaume, torchis, terre, un peu de cuivre ou de bronze. Aucun fer, aucune brique, aucune vitre, aucune cheminée.

M-01 ref-affleurement : Un rocher gris veiné de vert et de bleu, éboulis de minerai au pied.
M-01 ref-mine-cuivre : Une fosse de roche à ciel ouvert, parois veinées de vert, échelle de bois, paniers.
M-02 ref-lingots-cuivre : Une pile de cinq lingots plats de cuivre rouge.
M-02 ref-charbon-bois : Un tas de charbon de bois noir, morceaux allongés.
M-03 ref-hache-cuivre : Une hache à lame plate de cuivre rouge, manche de bois coudé, liens de cuir.
M-03 ref-ciseau-cuivre : Un ciseau de cuivre rouge à manche d’os.
M-03 ref-ratelier : Un râtelier de bois avec trois outils de pierre et un seul outil de cuivre.
M-04 ref-four-alliage : Un four de terre en forme de cloche, bouche voûtée, trou au sommet, tuyère sur le côté. Sans feu.
M-05 ref-charbonniere : Un dôme de bois empilé couvert de mottes de terre et de mousse, petit trou au sommet. Sans fumée.
M-06 ref-etain : Un petit sac de cuir ouvert, plein de galets d’étain gris clair.
M-07 ref-moule-pierre : Un moule de pierre en deux moitiés ouvertes, creux en forme de hache.
M-07 ref-creuset-coulee : Un creuset d’argile tenu par une pince de bois mouillé, métal orange à l’intérieur.
M-08 ref-hache-bronze : Une hache de bronze doré à douille, manche de bois coudé.
M-08 ref-faucille-bronze : Une faucille de bronze doré à manche de bois.
M-08 ref-parures-bronze : Un bracelet, une épingle et un collier de bronze doré, simples.
M-09 ref-maison-artisan : Une maison de torchis et de chaume avec un auvent d’atelier sur le côté, établi, moules de pierre.
M-10 ref-maison-bois : Une maison de planches et de rondins à toit de chaume pentu, porte basse.
M-10 ref-maison-ronde : Une maison ronde de torchis clair, grand toit de chaume en cône, porte basse.
M-17 ref-bas-fourneau : Un bas fourneau d’argile en cheminée étroite, à hauteur d’homme, ouverture au pied, soufflet de cuir. Sans feu.
M-17 ref-scories : Un tas de scories noires et rouille, formes coulées.
```

### Âge des métaux — priorité 2

```text
Époque : Âge du cuivre et du bronze. Bois, chaume, torchis, terre, un peu de cuivre ou de bronze. Aucun fer, aucune brique, aucune vitre, aucune cheminée.

M-11 ref-cheval-sauvage : Un cheval sauvage trapu, robe beige, crinière noire courte et droite, ventre clair.
M-11 ref-petit-cheval : Un petit cheval domestique trapu, robe brune, crinière courte, licol de corde.
M-11 ref-poulain : Un poulain brun aux longues pattes, crinière en brosse.
M-12 ref-abri-chevaux : Un abri de bois ouvert devant, toit de chaume, mangeoire de bois, paille au sol.
M-12 ref-harnais : Un harnais de cuir simple : licol, sangle de poitrail, longes.
M-13 ref-traineau : Un traîneau de bois à deux patins, chargé de bûches attachées.
M-13 ref-chariot : Un chariot de bois à quatre roues pleines, faites de planches, timon court.
M-15 ref-toison : Une toison de mouton claire roulée et attachée.
M-15 ref-etoffe-laine : Une pile de trois étoffes de laine pliées, brun, ocre et gris.
M-16 ref-tenue-laine-femme : Une femme adulte debout, blouse de laine brune, longue jupe de laine, ceinture tissée, épingle de bronze.
M-16 ref-tenue-laine-homme : Un homme adulte debout, tunique de laine, cape ronde épinglée à l’épaule, bonnet rond, chaussures de cuir.
M-16 ref-tenue-laine-enfant : Un enfant debout, tunique de laine ocre, petite cape, chaussures de cuir.
M-18 ref-tertre : Un tertre rond couvert d’herbe, cercle de pierres au pied, une pierre dressée.
M-18 ref-enclos-morts : Un petit enclos de pierres basses avec quatre tertres et un poteau sculpté.
```

## Âge du fer

### Âge du fer — priorité 1

```text
Époque : Âge du fer, village celtique d’Europe tempérée. Bois, chaume, pierre sèche, fer sombre forgé. Aucune brique, aucune vitre, aucune cheminée.

F-01 ref-forge : Une forge ouverte : quatre poteaux, toit de chaume, foyer de pierre bas, soufflet de cuir, billot. Sans feu.
F-02 ref-enclume : Une petite enclume de fer carrée enfoncée dans un billot de bois.
F-02 ref-marteau-pinces : Un marteau de forge à manche de bois et une longue pince de fer, côte à côte.
F-03 ref-minerai-fer : Un tas de minerai de fer rouille, pierres arrondies.
F-03 ref-barres-fer : Une loupe de fer brute et trois barres de fer sombre.
F-04 ref-hache-fer : Une hache de fer sombre à œil, manche de bois droit.
F-04 ref-faux : Une faux à longue lame de fer, manche de bois.
F-04 ref-araire-soc : Un araire de bois avec une pointe de fer au soc.
F-05 ref-mur-droit : Un pan de mur droit : pierres sèches et poutres apparentes, pieux au sommet.
F-05 ref-mur-angle : Le même mur de pierres sèches et de poutres, en angle.
F-05 ref-mur-porte : Une porte simple dans un mur de pierres sèches et de poutres, deux battants de bois.
F-10 ref-grande-maison-fer : Une grande maison de bois à deux pièces, haut toit de chaume, soubassement de pierre, auvent.
F-11 ref-salle-commune : Une longue salle commune de bois, toit de chaume très haut, grande porte double, poteaux sculptés simples.
F-11 ref-banc-place : Un banc de demi-tronc et une table basse de pierre, pour une place de village.
```

### Âge du fer — priorité 2

```text
Époque : Âge du fer, village celtique d’Europe tempérée. Bois, chaume, pierre sèche, fer sombre forgé. Aucune brique, aucune vitre, aucune cheminée.

F-07 ref-digue : Un pan de digue : troncs couchés, pierres et terre tassée, talus d’herbe d’un côté.
F-13 ref-poulailler : Un petit poulailler de branches tressées sur pilotis, toit de chaume, rampe de bois, nid de paille visible.
F-16 ref-tenue-fer-femme : Une femme adulte debout, robe de laine à carreaux verts et bruns, épinglée aux épaules, ceinture, tresses.
F-16 ref-tenue-fer-homme : Un homme adulte debout, tunique de laine et pantalon à carreaux, cape agrafée, moustache.
F-16 ref-tenue-forgeron : Un homme adulte debout, tunique aux manches relevées, tablier de cuir épais, mains vides.
```

### Âge du fer — priorité 3

```text
Époque : Âge du fer, village celtique d’Europe tempérée. Bois, chaume, pierre sèche, fer sombre forgé. Aucune brique, aucune vitre, aucune cheminée.

F-15 ref-meule-tournante : Une meule de pierre ronde à deux disques, poignée de bois sur le dessus.
F-15 ref-tour-potier : Un tour de potier de bois à plateau rond, un vase d’argile humide dessus.
```

## Cité antique

### Cité antique — priorité 1

```text
Époque : Petite cité gallo-romaine. Pierre taillée, enduit clair, tuiles de terre cuite, bois, bronze, fer. Aucun soldat, aucune inscription.

C-02 ref-pont-pierre : Un petit pont de pierre à une arche, chaussée pavée, parapets bas.
C-04 ref-marchand : Un homme adulte debout, marchand méditerranéen, longue tunique blanche, manteau ocre, sacoche de cuir.
C-04 ref-convoyeur : Un homme adulte debout, conducteur de convoi, tunique courte, chapeau de paille, bâton.
C-05 ref-charrette-marchand : Une charrette de bois à deux grandes roues à rayons, bâche de toile claire, amphores à l’arrière. Sans bœufs.
C-06 ref-amphores : Trois amphores de terre cuite à deux anses, sur un support de bois.
C-06 ref-sel : Un sac de toile ouvert, plein de gros sel blanc.
C-06 ref-ballots : Deux ballots de tissu colorés, liés par des cordes.
C-07 ref-tablettes : Deux tablettes de bois garnies de cire sombre, reliées, un stylet de bronze à côté. Aucune écriture.
C-08 ref-maison-comptes : Une petite maison de pierre à toit de tuiles, porche à deux colonnes, comptoir ouvert sur la rue.
C-09 ref-etal-marchand : Un étal de bois sous une toile rayée, comptoir vide.
C-09 ref-entrepot-marchand : Un entrepôt de pierre à toit de tuiles, large porte double, quai de chargement bas.
C-11 ref-canal : Un tronçon droit de canal de pierre taillée, eau claire au milieu.
C-11 ref-vanne-canal : Un tronçon de canal de pierre avec une petite vanne de bois qui se lève.
C-11 ref-aqueduc : Deux arches d’un aqueduc simple de pierre claire, rigole d’eau au sommet.
C-15 ref-moulin-eau : Un moulin de pierre et de bois à toit de tuiles, grande roue à aubes verticale sur le côté.
C-15 ref-vanne-bief : Une vanne de bois entre deux murets de pierre, planche qui coulisse.
C-16 ref-maison-tuile : Une petite maison à murs enduits clairs, toit de tuiles rouges, porte de bois, petites fenêtres à volets.
C-16 ref-maison-cour : Une maison à cour intérieure, quatre ailes basses, toits de tuiles, petite galerie à colonnes de bois.
C-16 ref-maison-atelier : Une maison étroite à un étage, atelier ouvert au rez-de-chaussée, balcon de bois, toit de tuiles.
```

### Cité antique — priorité 2

```text
Époque : Petite cité gallo-romaine. Pierre taillée, enduit clair, tuiles de terre cuite, bois, bronze, fer. Aucun soldat, aucune inscription.

C-03 ref-borne : Une borne de pierre cylindrique sur un socle carré, sans inscription.
C-03 ref-porte-route : Deux piliers de pierre et une porte de bois à deux battants, fermée.
C-17 ref-carriere-front : Un front de carrière en trois marches de pierre claire, blocs taillés, levier de bois.
C-17 ref-four-tuiles : Un four carré de brique crue à moitié enterré, bouche voûtée, tuiles empilées à côté. Sans feu.
C-18 ref-temple : Un petit sanctuaire carré gallo-romain : salle centrale haute, galerie à colonnes autour, toits de tuiles.
C-19 ref-maison-soins : Une maison claire à galerie ouverte, trois lits simples visibles, jardin d’herbes en pots, bassin d’eau.
C-20 ref-chou-feuilles : Un chou ancien à feuilles ouvertes sur une tige courte, sans pomme.
C-20 ref-chou-jeune : Un jeune plant de chou à cinq feuilles.
C-21 ref-tenue-cite-femme : Une femme adulte debout, longue tunique claire, châle bleu, cheveux relevés, sandales.
C-21 ref-tenue-cite-homme : Un homme adulte debout, tunique courte à ceinture, manteau à capuche de laine, bottines de cuir.
C-21 ref-tenue-cite-enfant : Un enfant debout, tunique courte claire à bord coloré, sandales.
```

### Cité antique — priorité 3

```text
Époque : Petite cité gallo-romaine. Pierre taillée, enduit clair, tuiles de terre cuite, bois, bronze, fer. Aucun soldat, aucune inscription.

C-10 ref-monnaie : Une petite pile de pièces de bronze et une bourse de cuir. Pièces lisses, sans dessin.
C-14 ref-rat : Un rat brun-noir, longue queue, debout sur ses quatre pattes.
```

## Moyen Âge

### Moyen Âge — priorité 1

```text
Époque : Bourg médiéval d’Europe tempérée. Pans de bois, torchis clair, pierre, chaume ou tuile de bois, fer forgé. Aucun blason, aucune arme.

B-01 ref-maison-pans-1 : Une maison étroite à pans de bois, un étage en avancée, toit de chaume pentu, volets de bois.
B-01 ref-maison-pans-2 : Une maison large à pans de bois sur rez-de-chaussée de pierre, échoppe ouverte, toit de petites tuiles de bois.
B-01 ref-maison-pans-3 : Une petite maison à pans de bois sans étage, toit de chaume, cheminée de pierre.
B-02 ref-halle : Une halle de marché ouverte : poteaux de chêne, grande charpente, toit de tuiles plates.
B-02 ref-puits-place : Un puits de place en pierre, margelle ronde, potence de fer forgé, seau de bois.
B-04 ref-atelier-charron : Un atelier à pans de bois ouvert devant, roues à rayons appuyées au mur, établi.
B-04 ref-atelier-charpentier : Un atelier ouvert sur poteaux, poutres sur tréteaux, copeaux, outils au mur.
B-04 ref-atelier-tisserand : Une maison à pans de bois, grande baie ouverte, métier à tisser horizontal visible, étoffes pendues.
B-05 ref-brouette : Une brouette de bois à une roue, deux bras, cerclage de fer.
B-05 ref-outils-charpentier : Une scie à cadre, un maillet et une hache de charpentier, côte à côte.
B-05 ref-outils-champ : Une bêche à bord de fer, une fourche de bois et une serpe, côte à côte.
B-08 ref-eglise : Une petite église de pierre, clocher carré à toit pointu, nef courte à toit d’ardoise, porte en arc.
B-09 ref-mur-cimetiere : Un pan de mur bas de cimetière en pierre, avec un portail de bois.
B-09 ref-tombes-bourg : Trois pierres tombales simples et une croix de bois, sans inscription, herbe courte au pied.
B-12 ref-presse : Une presse à imprimer de bois à vis, plateau, levier, feuille blanche.
B-12 ref-atelier-imprimeur : Une maison à pans de bois à grandes fenêtres, feuilles blanches qui sèchent sous l’auvent.
B-13 ref-manufacture : Un long bâtiment de pierre à un étage, nombreuses petites fenêtres régulières, grande porte, toit de tuiles.
```

### Moyen Âge — priorité 2

```text
Époque : Bourg médiéval d’Europe tempérée. Pans de bois, torchis clair, pierre, chaume ou tuile de bois, fer forgé. Aucun blason, aucune arme.

B-03 ref-etal-bourg : Un étal de bois sous un auvent de toile, paniers de légumes, pains.
B-03 ref-denrees : Un panier de pommes, une meule de fromage et un tonneau, groupés.
B-06 ref-planches : Une pile de planches de chêne, calées par des tasseaux.
B-06 ref-cuir : Trois rouleaux de cuir brun attachés.
B-06 ref-scierie-bras : Un chevalet haut avec un tronc à moitié scié en long, une longue scie à deux poignées.
B-10 ref-fosse-coulee : Une fosse ronde coupée pour montrer le moule de cloche en terre, portique de bois au-dessus, creuset suspendu. Sans feu.
B-11 ref-cloche : Une cloche de bronze lisse suspendue à un mouton de bois, sans inscription.
B-17 ref-maison-hameau : Une petite ferme isolée de rondins et de chaume, enclos accolé, tas de bois.
B-19 ref-tenue-bourg-femme : Une femme adulte debout, longue robe de laine rouge sombre, tablier clair, coiffe blanche.
B-19 ref-tenue-bourg-homme : Un homme adulte debout, cotte de laine verte, chausses, ceinture à bourse, capuchon.
B-19 ref-tenue-bourg-artisan : Un homme adulte debout, chemise de lin aux manches relevées, tablier de cuir, bonnet.
B-19 ref-tenue-bourg-enfant : Un enfant debout, tunique de laine bleue, chausses, petit capuchon.
```

### Moyen Âge — priorité 3

```text
Époque : Bourg médiéval d’Europe tempérée. Pans de bois, torchis clair, pierre, chaume ou tuile de bois, fer forgé. Aucun blason, aucune arme.

B-14 ref-livres : Trois livres reliés de cuir empilés, un ouvert, pages blanches.
B-18 ref-cave : Une entrée de cave voûtée en pierre dans un talus d’herbe, porte de bois ouverte, tonneaux.
```

## Époque moderne

### Époque moderne — priorité 1

```text
Époque : Petite ville du dix-huitième siècle. Pierre grise, ardoise, petits carreaux, laiton, fer. Aucune électricité, aucune brique d’usine.

E-01 ref-maison-ville-1 : Une maison de ville de pierre à deux étages, toit d’ardoise à lucarnes, fenêtres à petits carreaux.
E-01 ref-maison-ville-2 : Une maison de ville étroite, boutique à vitrine de petits carreaux au rez-de-chaussée, toit de tuiles.
E-01 ref-maison-ville-3 : Une petite maison de faubourg en pierre, sans étage, toit d’ardoise, jardinet clos.
E-02 ref-atelier-instruments : Une maison de pierre à très grandes fenêtres, établi visible, engrenages de laiton en vitrine.
E-03 ref-horloge : Une horloge murale de laiton et de bois, balancier, cadran sans chiffres.
E-03 ref-balance-compas : Une balance de laiton à deux plateaux et un compas, côte à côte.
E-06 ref-puits-mine : Une entrée de mine étayée de bois dans la roche, petit rail, lanterne.
E-06 ref-chevalement : Un chevalement de bois à quatre pieds, grande poulie, corde, treuil.
E-07 ref-tas-charbon : Un tas de charbon noir brillant, morceaux anguleux.
E-07 ref-terril : Un petit terril conique gris sombre, quelques touffes d’herbe.
E-08 ref-machine-vapeur : Une machine à vapeur à balancier : cylindre de laiton, grande roue de fonte, socle de brique.
E-08 ref-batiment-machine : Un haut bâtiment de pierre pour machine à vapeur, fenêtres en arc, bras du balancier qui sort, cheminée ronde.
E-09 ref-rail-droit : Un tronçon de voie ferrée droit, rails de fer, traverses de bois, ballast.
E-09 ref-rail-aiguille : Un aiguillage de voie ferrée, rails de fer, levier de manœuvre.
E-10 ref-wagonnet : Un wagon de bois à quatre petites roues de fer, crochet d’attelage, plein de charbon.
```

### Époque moderne — priorité 2

```text
Époque : Petite ville du dix-huitième siècle. Pierre grise, ardoise, petits carreaux, laiton, fer. Aucune électricité, aucune brique d’usine.

E-04 ref-maison-registre : Une petite maison de pierre carrée, terrasse à balustrade sur le toit, une grande fenêtre éclairée.
E-05 ref-lunette : Une lunette astronomique de laiton sur un trépied de bois.
E-05 ref-girouette : Une girouette de fer forgé simple, flèche et boule, sur un mât.
E-05 ref-pluviometre-registre : Un pluviomètre de cuivre et un grand registre ouvert aux pages blanches.
E-11 ref-papier : Une rame de papier blanc liée par une ficelle, un rouleau à côté.
E-11 ref-imprimes : Une pile de feuilles imprimées illisibles et deux brochures.
E-17 ref-tenue-moderne-femme : Une femme adulte debout, robe bleue à corsage, tablier blanc, bonnet de lin, souliers.
E-17 ref-tenue-moderne-homme : Un homme adulte debout, veste longue brune, gilet, culotte aux genoux, bas, tricorne.
E-17 ref-tenue-moderne-mineur : Un homme adulte debout, chemise de toile, pantalon épais, foulard, lampe à huile à la ceinture.
E-17 ref-tenue-moderne-enfant : Un enfant debout, chemise, gilet, culotte aux genoux, bas, souliers.
```

## Âge industriel

### Âge industriel — priorité 1

```text
Époque : Fin du dix-neuvième siècle. Brique rouge, fonte, acier riveté, ardoise, verre. Aucun plastique, aucun logo.

I-01 ref-locomotive : Une petite locomotive à vapeur verte et noire, dôme de laiton, cheminée haute.
I-01 ref-wagon-marchandise : Un wagon de marchandises en bois, portes coulissantes, châssis de fer.
I-01 ref-wagon-voyageurs : Un wagon de voyageurs en bois verni, fenêtres régulières, marchepieds.
I-01 ref-wagon-charbon : Un wagon tombereau de bois et de fer, plein de charbon.
I-02 ref-gare : Une petite gare de brique et de bois, quai couvert, horloge sans chiffres.
I-02 ref-reservoir-eau : Un réservoir d’eau de bois cerclé sur pieds de fer, bras de remplissage.
I-03 ref-usine : Une usine de brique rouge, toit en dents de scie, grandes fenêtres en arc, porte de fer.
I-03 ref-cheminee-usine : Une haute cheminée d’usine en brique, base carrée, couronne de pierre. Sans fumée.
I-03 ref-entrepot-usine : Un entrepôt de brique à deux étages, portes de chargement, palan.
I-04 ref-acier : Une pile de poutrelles d’acier en I.
I-04 ref-machine-outil : Une machine-outil de fonte verte, volant, courroie de cuir.
I-04 ref-conserves : Une caisse de bois avec six boîtes de conserve de fer-blanc, sans étiquette.
I-07 ref-dynamo : Une dynamo de fonte et de cuivre, bobines visibles, socle de bois.
I-08 ref-lampadaire : Un lampadaire de fonte à globe de verre.
I-08 ref-poteau-electrique : Un poteau électrique de bois, deux traverses, isolateurs de porcelaine.
I-08 ref-ampoule : Une lampe à filament dans une douille de laiton, abat-jour d’émail.
I-09 ref-pylone : Un pylône de réseau en treillis d’acier, trois bras, isolateurs.
I-09 ref-transformateur : Un transformateur de fonte à ailettes, dans un petit enclos de grillage.
I-10 ref-immeuble-ouvrier-1 : Une rangée de trois maisons ouvrières de brique, mitoyennes, un étage, cheminées.
I-10 ref-immeuble-ouvrier-2 : Un immeuble ouvrier de brique à quatre étages, fenêtres régulières, porte cochère.
```

### Âge industriel — priorité 2

```text
Époque : Fin du dix-neuvième siècle. Brique rouge, fonte, acier riveté, ardoise, verre. Aucun plastique, aucun logo.

I-05 ref-bassin-filtre : Un bassin carré de pierre et de brique, lit de sable visible sous l’eau claire.
I-05 ref-vanne-derivation : Une vanne de fonte à volant sur un muret de brique, eau qui passe.
I-11 ref-hopital : Un hôpital de brique claire à deux ailes, grandes fenêtres, perron, jardin bas. Aucun symbole.
I-11 ref-ecole : Une école de brique et de pierre, un étage, préau couvert, clocheton.
I-12 ref-arbre-mort : Un arbre mort sans feuilles, écorce noircie, branches cassées.
I-12 ref-arbre-malade : Un arbre au feuillage rare et jauni, tronc taché de suie.
I-16 ref-tenue-ouvrier : Un homme adulte debout, chemise, bretelles, pantalon de toile, casquette, foulard.
I-16 ref-tenue-ouvriere : Une femme adulte debout, blouse, jupe longue sombre, tablier d’atelier, cheveux sous un foulard.
I-16 ref-tenue-ville : Une femme adulte debout, manteau long cintré, chapeau simple, bottines.
I-16 ref-tenue-industriel-enfant : Un enfant debout, chemise, bretelles, pantalon court, casquette, bottines.
```

## Âge spatial

### Âge spatial — priorité 1

```text
Époque : Futur proche, formes blanches et rondes, verre teinté, métal clair. Aucun drapeau, aucun logo, aucune arme.

S-01 ref-avion : Un petit avion à hélice arrondi, métal clair, une place, train fixe.
S-01 ref-hangar : Un hangar à toit en arc, grandes portes coulissantes ouvertes, intérieur vide.
S-02 ref-tour-lancement : Une tour de lancement en treillis d’acier rouge, trois bras, ascenseur. Sans fusée.
S-02 ref-socle-lancement : Un pas de tir de béton, ouverture centrale pour les flammes, quatre attaches. Sans fusée.
S-04 ref-satellite : Un satellite rond de métal poli, deux panneaux solaires, quatre antennes fines.
S-05 ref-salle-controle : Un bâtiment bas et rond, large bandeau vitré, toit plat à antennes.
S-05 ref-antenne : Une grande antenne parabolique blanche sur socle tournant.
S-08 ref-rocher-lune : Un rocher lunaire gris, facettes douces, poussière au pied.
S-08 ref-cratere : Un petit cratère lunaire gris à bord relevé, sur une dalle ronde de sol lunaire.
S-09 ref-terre : La Terre vue de l’espace, sphère entière, Europe et Afrique au centre, nuages légers. Fond noir uni.
S-10 ref-module-dome : Un module lunaire blanc en dôme, hublots ronds, base annelée, échelle courte.
S-10 ref-module-tunnel : Un tunnel cylindrique blanc à anneaux, un hublot, ouvert aux deux bouts.
S-10 ref-sas : Un sas lunaire blanc cubique aux angles ronds, porte épaisse à hublot.
S-11 ref-serre-lunaire : Une serre lunaire en demi-cylindre de verre, arceaux blancs, bacs de pois, choux et tomates.
S-14 ref-hublot : Une cloison de module spatial avec un grand hublot rond, cadre épais boulonné, vitre vide.
S-17 ref-combinaison : Un adulte debout en combinaison lunaire blanche et orange, casque à visière claire, sac dorsal.
S-17 ref-combinaison-interieur : Une femme adulte debout, combinaison d’intérieur bleu nuit, poches, bottes souples.
S-17 ref-tenue-spatial-ville : Un homme adulte debout, veste courte claire, pantalon simple, chaussures souples.
```

### Âge spatial — priorité 2

```text
Époque : Futur proche, formes blanches et rondes, verre teinté, métal clair. Aucun drapeau, aucun logo, aucune arme.

S-06 ref-immeuble-moderne : Un immeuble d’habitation blanc à trois étages, balcons arrondis, toit planté.
S-06 ref-maison-dome : Une maison ronde blanche, coupole de verre, porte en arc.
S-07 ref-boite-tison : Un morceau de charbon noir éteint dans une petite boîte de verre à socle de métal.
S-07 ref-foyer-restaure : Un vieux cercle de pierres noircies avec des bûches éteintes, entouré d’une barrière basse de verre et de laiton.
S-12 ref-atterrisseur : Un atterrisseur lunaire à quatre pieds, cabine arrondie blanche, moteur dessous.
S-12 ref-rover : Un rover lunaire ouvert à six roues, deux sièges, petite antenne.
```

### Âge spatial — priorité 3

```text
Époque : Futur proche, formes blanches et rondes, verre teinté, métal clair. Aucun drapeau, aucun logo, aucune arme.

S-13 ref-panneau-solaire : Un panneau solaire bleu sombre incliné sur pied blanc.
S-13 ref-reservoir-lune : Trois réservoirs blancs verticaux reliés par des tuyaux, sur un châssis.
```

## Voie de la vapeur

### Voie de la vapeur — priorité 1

```text
Époque : Uchronie de la vapeur. Laiton, cuivre, fonte sombre, rivets, tuyaux. Aucun écran, aucun logo.

VA-01 ref-fonderie-laiton : Une fonderie de brique et de fonte, grand creuset basculant, cheminée large. Sans feu.
VA-02 ref-chaudiere : Une énorme chaudière horizontale de cuivre riveté, cadrans sans chiffres, tuyaux.
VA-02 ref-grande-roue : Une grande roue motrice de fonte à rayons, bielle de laiton, socle de brique.
VA-03 ref-centrale-vapeur : Une centrale de brique et de laiton, quatre cheminées, dômes de cuivre, tuyaux sur la façade.
VA-04 ref-canon-geant : Un canon géant de laiton et de fonte incliné vers le ciel, anneaux rivetés, socle à engrenages. Forme de machine, pas d’arme de guerre.
VA-05 ref-capsule-vapeur : Une capsule spatiale en obus de laiton, hublots ronds, rivets, petites tuyères de vapeur.
```

### Voie de la vapeur — priorité 2

```text
Époque : Uchronie de la vapeur. Laiton, cuivre, fonte sombre, rivets, tuyaux. Aucun écran, aucun logo.

VA-06 ref-tuyaux : Un coude de gros tuyau de cuivre avec une vanne à volant et un manomètre sans chiffres.
VA-06 ref-engrenages : Trois engrenages de laiton de tailles différentes sur un support de fonte.
```

## Voie du pétrole

### Voie du pétrole — priorité 1

```text
Époque : Milieu du vingtième siècle. Tôle peinte, acier, béton, couleurs passées. Aucune marque, aucun logo.

PE-01 ref-derrick : Un derrick en treillis d’acier, plateforme, cabane de tôle au pied.
PE-01 ref-pompe-petrole : Une pompe à balancier rouge et gris, socle de béton.
PE-02 ref-raffinerie : Une petite unité de raffinerie : deux colonnes d’acier, tuyaux, échelles, torchère éteinte.
PE-02 ref-reservoir-petrole : Un réservoir cylindrique de tôle peinte, escalier en spirale.
PE-02 ref-reservoir-sphere : Un réservoir sphérique blanc sur pieds d’acier.
PE-03 ref-centrale-fioul : Une centrale de béton et de tôle, deux cheminées rayées, cuves accolées.
PE-04 ref-fusee-liquide : Une fusée blanche à deux étages, quatre ailerons, propulseurs à la base, pointe conique.
```

### Voie du pétrole — priorité 2

```text
Époque : Milieu du vingtième siècle. Tôle peinte, acier, béton, couleurs passées. Aucune marque, aucun logo.

PE-06 ref-camion : Un petit camion des années 1950, cabine ronde bleue, plateau de bois.
PE-06 ref-voiture : Une berline arrondie des années 1950, crème, chromes simples.
PE-06 ref-locomotive-diesel : Une locomotive diesel arrondie grise, garde-corps, une cabine.
```

## Voie du plasma

### Voie du plasma — priorité 1

```text
Époque : Uchronie électrique. Verre, bobines de cuivre, acier bleuté, lueur violette discrète. Aucun écran, aucun logo.

PL-01 ref-barrage : Un barrage de béton courbe à trois vannes, eau qui tombe, passerelle.
PL-02 ref-bobine : Une grande bobine verticale, fil de cuivre serré, dôme de cuivre au sommet, socle de porcelaine.
PL-02 ref-accumulateur : Un cylindre de verre horizontal à spires lumineuses violettes, embouts de cuivre.
PL-03 ref-centrale-hydro : Un bâtiment bas de pierre et d’acier au bord de l’eau, grandes baies, trois turbines visibles.
PL-04 ref-rampe-segment : Un segment droit de rampe de lancement : deux rails d’acier sur piliers, câbles de cuivre.
PL-04 ref-rampe-anneau : Un anneau électrique vertical sur socle, bobines de cuivre, lueur violette.
PL-05 ref-vaisseau-plasma : Un petit vaisseau blanc profilé, ailes courtes, deux moteurs à lueur bleue.
```

### Voie du plasma — priorité 2

```text
Époque : Uchronie électrique. Verre, bobines de cuivre, acier bleuté, lueur violette discrète. Aucun écran, aucun logo.

PL-06 ref-pylone-arc : Un pylône fin d’acier bleuté, sphère de cuivre au sommet.
PL-06 ref-lampe-arc : Un lampadaire d’acier courbe, globe de verre à lueur violette.
```

## Voie de l’atome

### Voie de l’atome — priorité 1

```text
Époque : Futur rêvé des années 1950. Béton clair, chrome, couleurs pastel, formes en soucoupe. Aucun logo, aucun symbole.

AT-01 ref-mine-minerai : Une entrée de mine bétonnée ronde, rail, wagonnet fermé jaune pâle.
AT-01 ref-usine-minerai : Une usine basse de béton clair, trois cuves pastel, convoyeur couvert.
AT-02 ref-reacteur : Un grand dôme de béton blanc, sas rond, passerelle, petite cheminée fine.
AT-03 ref-tour-refroidissement : Une tour de refroidissement en béton, forme évasée. Sans vapeur.
AT-03 ref-centrale-atome : Un bâtiment de turbines aux angles ronds, bandeau vitré, toit vert pastel.
AT-04 ref-fusee-atome : Une fusée d’argent en fuseau, trois grands ailerons courbes qui servent de pieds, hublot rond.
```

### Voie de l’atome — priorité 2

```text
Époque : Futur rêvé des années 1950. Béton clair, chrome, couleurs pastel, formes en soucoupe. Aucun logo, aucun symbole.

AT-05 ref-pavillon-soucoupe : Un pavillon rond en soucoupe, toit rose ou vert pastel, baies vitrées tout autour.
AT-05 ref-monorail : Une rame de monorail arrondie de deux voitures, chrome et vert pastel, sur un court rail à deux piliers.
```

### Voie de l’atome — priorité 3

```text
Époque : Futur rêvé des années 1950. Béton clair, chrome, couleurs pastel, formes en soucoupe. Aucun logo, aucun symbole.

AT-06 ref-voiture-atome : Une petite voiture ronde vert pastel, bulle de verre, chromes.
```

## Compléter les références reçues

Vingt et une références existent déjà. Il leur manque des petits, des stades de culture et quelques corrections d’époque. Joindre l’image citée, garder le socle.

| Ligne | Joindre | Nom | Texte à coller |
| ----- | ------- | --- | -------------- |
| `N-06` | [`ref-puits`](references-assets/ref-puits.jpg) | `ref-puits-camp` | Le même puits, plus ancien : cuvelage carré de planches de chêne, petit toit de chaume, corde et seau d’écorce. Aucune manivelle, aucun métal. |
| `N-11` | [`ref-biche`](references-assets/ref-biche.jpg) | `ref-biche-adulte` | La même biche, adulte : dos brun uni, sans taches, cou plus long. L’image jointe devient le faon. |
| `N-35` | [`ref-canard`](references-assets/ref-canard.jpg) | `ref-canard-femelle` | La femelle du même canard : plumage brun moucheté, bec orange et brun. |
| `N-22` | [`ref-poisson`](references-assets/ref-poisson.jpg) | `ref-truite` | Une truite de rivière dans le même style : dos brun olive, points sombres, ventre clair. |
| `N-24` | [`ref-chien`](references-assets/ref-chien.jpg) | `ref-chiot` | Le chiot du même chien : tête ronde, pattes courtes, queue fine. |
| `V-01` | [`ref-ble`](references-assets/ref-ble.jpg) | `ref-ble-pousse` | Le même blé, jeune : touffe d’herbe verte courte, sans épis. |
| `V-01` | [`ref-ble`](references-assets/ref-ble.jpg) | `ref-ble-vert` | Le même blé à mi-saison : tiges hautes et vertes, épis verts. |
| `V-01` | [`ref-orge`](references-assets/ref-orge.jpg) | `ref-orge-pousse` | La même orge, jeune : touffe d’herbe verte courte, sans épis. |
| `V-01` | [`ref-orge`](references-assets/ref-orge.jpg) | `ref-orge-verte` | La même orge à mi-saison : tiges vertes, épis verts à longues barbes. |
| `V-23` | [`ref-chevre`](references-assets/ref-chevre.jpg) | `ref-chevreau` | Le chevreau de la même chèvre : petites cornes à peine visibles, pattes fines. |
| `V-25` | [`ref-vache`](references-assets/ref-vache.jpg) | `ref-boeuf` | Le bœuf de trait de la même famille : plus massif, cou épais, cornes larges, sans pis. |
| `V-25` | [`ref-vache`](references-assets/ref-vache.jpg) | `ref-veau` | Le veau de la même vache : tête ronde, sans cornes, longues pattes. |
| `F-12` | [`ref-poule`](references-assets/ref-poule.jpg) | `ref-coq` | Le coq de la même poule : grande crête rouge, queue en panache vert sombre. |
| `F-12` | [`ref-poule`](references-assets/ref-poule.jpg) | `ref-poussin` | Le poussin de la même poule : boule de duvet jaune, petites pattes. |
| `F-14` | [`ref-avoine`](references-assets/ref-avoine.jpg) | `ref-avoine-pousse` | La même avoine, jeune : touffe d’herbe verte courte. |
| `F-14` | [`ref-avoine`](references-assets/ref-avoine.jpg) | `ref-avoine-verte` | La même avoine à mi-saison : tiges vertes, grappes vertes pendantes. |
| `C-13` | [`ref-chat`](references-assets/ref-chat.jpg) | `ref-chat-tigre` | Le même chat au pelage tigré brun et gris. |
| `C-13` | [`ref-chat`](references-assets/ref-chat.jpg) | `ref-chaton` | Le chaton du même chat : tête ronde, petites oreilles, queue courte. |
| `B-07` | [`ref-cheval`](references-assets/ref-cheval.jpg) | `ref-cheval-attele` | Le même cheval de trait avec un collier d’épaule et des traits de cuir. |
| `B-16` | [`ref-chou`](references-assets/ref-chou.jpg) | `ref-chou-pomme-jeune` | Le même chou, jeune : quelques feuilles rondes ouvertes, sans pomme. |
| `E-12` | [`ref-tomate`](references-assets/ref-tomate.jpg) | `ref-tomate-jeune` | Le même plant de tomate, jeune : petit, attaché à un bâton, sans fruit. |
| `E-12` | [`ref-tomate`](references-assets/ref-tomate.jpg) | `ref-tomate-fleur` | Le même plant à mi-saison : fleurs jaunes et petites tomates vertes. |
| `E-13` | [`ref-mais`](references-assets/ref-mais.jpg) | `ref-mais-pousse` | Le même maïs, jeune : quatre longues feuilles vertes. |
| `E-13` | [`ref-mais`](references-assets/ref-mais.jpg) | `ref-mais-vert` | Le même maïs à mi-saison : haute tige verte, plumeau au sommet, épis verts fermés. |

Le stade semé et le stade fauché se font sans image : terre nue, puis chaume court.

## Sols

Un sol n’est pas un objet : pas de modèle 3D, une texture. Ne pas coller le socle ci-dessus.

```text
Fais une seule image à la fois, celle que je nomme.
Texture de sol vue exactement de dessus, qui remplit toute l’image carrée. Lumière égale, aucune ombre, aucun objet, aucun bord.
Les bords se raccordent pour répéter l’image. Peinture lisse, couleurs douces, peu de contraste.

N-26 ref-sol-laboure : Terre brune labourée à la houe, sillons irréguliers parallèles.
C-01 ref-sol-pave : Pavage de pierres grises irrégulières, joints de terre.
M-19 ref-sol-noirci : Terre noircie de suie et de charbon, quelques scories.
F-08 ref-sol-prairie-humide : Prairie humide, herbe grasse, petites flaques, boue.
S-08 ref-sol-lune : Poussière lunaire grise, petits cailloux, traces fines.
PE-05 ref-sol-goudron : Goudron gris sombre un peu usé, sans marquage.
```

## Sans prompt

Ces lignes modèlent le terrain. La vue d’ensemble de leur ère ou de leur crise suffit :

- `V-31` : rigole.
- `V-32` : champ au repos, sentier.
- `F-06` : fossé, talus.
- `B-15` : champs en trois soles.
- `E-15` : carrière profonde.
- `E-16` : colline déboisée.
- `I-13` : terre morte clôturée.
- `I-14` : friche.
- `S-15` : vallée du dernier regard.
- `S-16` : clairière brûlée.

Gestes, effets et ruines n’en demandent pas non plus. Les ruines se tirent du modèle d’origine.
