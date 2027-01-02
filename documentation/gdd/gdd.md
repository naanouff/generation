# Game design document — Tison

**Statut :** relu et validé par l’auteur le 29 déc. 2026  
**Date :** 29 déc. 2026  
**Étape :** 3  
**Index :** [README.md](README.md)  
**Cadrage :** [../cadrage.md](../cadrage.md)  
**Maquette jouable :** [../etape-2.md](../etape-2.md)

Légende : **Figé** = déjà joué ou décidé. **Proposition** = à trancher en jouant.

Annexe : [assets et systèmes nécessaires](annexe-assets-systemes.md), avec ce qui existe dans la maquette.

Scénario : [un chapitre par ère](scenario.md), plan consigné.

Images : captures de la maquette pour le néolithique, illustrations générées pour le reste. Une illustration donne l’ambiance, pas la règle : en cas d’écart, le texte fait foi. Provenance et retouches : [images reçues](prompts-illustrations.md#images-reçues).

Le lore n’est pas un roman. Chaque élément sert une décision, un lieu visible, ou une crise.

---

## 1. Identité, pitch, cap, piliers

**Figé.** Titre : Tison. Un tison garde le feu d’un foyer à l’autre. Détail : [identite.md](../identite.md).

**Figé.** C’est d’abord le jeu de son auteur. Le critère reste le plaisir de jouer.

**Figé.** Colony sim, temps réel avec pause, navigateur, rendu w3dts. Solo comme jeu de base.

**Pitch.** Tu fondes un camp néolithique dans une vallée d’Europe tempérée. Les mêmes familles, le même sol et les mêmes ruines traversent les millénaires. Le camp devient village, cité, capitale, puis porte vers la Lune. On survit d’abord, puis on fait grandir le groupe en nombre et en capacité.

**Piliers.** Un lieu, une lignée. Survivre, puis prospérer. Grandir en nombre et en capacité. Les besoins changent d’ère. La chaîne de production est le jeu. Culture et technique sur la durée. Les événements racontent. Lisible et agréable à regarder. Détail : [cadrage.md](../cadrage.md).

**Figé.** Minimum de crédibilité. Pas d’anachronie. La stylisation Nintendo reste le langage visuel. Elle n’autorise ni un outil, ni un matériau, ni un ouvrage, ni un savoir avant son temps.

**Figé.** Exception d’uchronie, à partir de l’âge industriel seulement : une technique déjà connue peut aller plus loin que dans l’histoire réelle. Jusqu’à l’époque moderne comprise, la règle reste stricte. Détail : [quatre voies vers la Lune](#quatre-voies-vers-la-lune).

**Figé.** Cadre : Europe tempérée. Forêt mixte, rivière, hiver, neige. C’est déjà la vallée jouée.

---

## 2. Boucle, session, échec, fin

**Figé, maquette.** Minute par minute : observer, prioriser, affecter, construire, réagir à une crise courte. Affectation par nombre. Pause, x1, x2, x4.

```mermaid
flowchart LR
  Needs[Besoins] --> Assign[Affecter]
  Assign --> Produce[Collecter et transformer]
  Produce --> Build[Construire et stocker]
  Build --> Events[Saisons et evenements]
  Events --> Work[Travail et ouvrages]
  Work --> Era[Passage d ere]
  Era --> Needs
```

**Figé.** Une partie complète vise une dizaine d’heures. Une ère se sent comme un chapitre.

**Figé.** Après le premier printemps, les années sont compressées : quatre saisons courtes, comme la maquette. Les paliers d’ère restent jouables dans la dizaine d’heures. Après ce premier printemps, une année dure 24 jours, 6 par saison. L’étape 6 peut encore l’ajuster.

**Figé.** Chaque passage d’ère saute plusieurs générations. Une ère se joue en années ; les siècles passent entre deux ères. Le joueur retrouve le même lieu, les ruines, et les descendants de la lignée. Détail : [section 10](#10-objectifs-et-achievements).

**Figé, maquette.** La première saison va de la fin de l’été au premier jour du printemps. C’est le premier chapitre. Le printemps n’arrête plus la partie complète : l’année continue, et le palier néolithique commence vraiment.

**Figé.** Échec : famine, exode, lignée sous le seuil de survie. Dans la maquette, moins de deux survivants arrête la partie. L’échec reste narratif.

**Figé.** Fin solo : la première colonie lunaire. L’intergalactique complet reste hors des premières étapes.

**Figé.** La partie complète est sauvegardable.

---

## 3. Départ

![Maquette : Awa et Tor au premier matin, sans hutte ni feu](../mocup/ingame/11-depart.jpg)

**Figé.** Awa et Tor, adultes, sans hutte ni feu. Stocks de départ, feu d’abord, hutte, puits, séchoir : [depart-couple.md](../gameplay/depart-couple.md), [etape-2.md](../etape-2.md).

**Figé.** Outils de la maquette, déjà d’époque : hache de pierre, pic en bois de cerf, maillet, arc. [outils-glace-ressources.md](../gameplay/outils-glace-ressources.md).

Ce que la première saison fait sentir : le feu tient la nuit, l’eau manque vite, l’hiver vide la cueillette, le coup de froid force un choix, le printemps peut montrer une naissance si les vivres tiennent.

---

## 4. Lieu

![Maquette : la vallée en automne](../mocup/ingame/13-automne.jpg)

**Figé.** Une implantation. Rivière, deux rives, gué, source, grotte, forêt mixte. La carte grandit à chaque ère. Le lieu de départ reste au centre. Pas de reset. Les ruines restent visibles.

**Figé, solo.** Le territoire s’organise. Il ne se conquiert pas.

**Figé.** Nom de travail de la vallée : **la Combe**. Les gens du camp disent « la Combe », puis « notre rive ». Le nom écrit n’arrive qu’avec le contact et les signes.

### Une vallée tirée d’une graine

![Illustration : trois vallées, trois graines](illustrations/03-trois-vallees.jpg)

**Figé.** Une graine décrit toute la région dès le début de la partie. Chaque ère en révèle une partie de plus. Rien ne se retire au sort en route : le minerai de l’âge des métaux était déjà là au premier feu.

La même graine redonne la même vallée. Elle se partage avec un simple code.

| Ères | Ce que la graine décide |
| ---- | ----------------------- |
| Néolithique, village | Tracé de la rivière, gué, forêt, gibier, bonnes terres |
| Métaux, fer | Place du cuivre, du fer et des collines, étain aux bords de la carte |
| Cité, Moyen Âge | Passage de la voie, chute d’eau du moulin, zones de crue |
| Moderne, industriel | Charbon, facilité de chaque voie d’énergie |
| Spatial | Terrain dégagé du pas de tir |

**Figé.** Quatre règles :

1. **Toujours jouable.** Eau, gué, bois, pierre et terre cultivable sont près du camp. Chaque ressource qu’un passage d’ère demande existe quelque part. Une vallée qui échoue au contrôle est écartée, et une autre est tirée.
2. **Aucune voie fermée.** La graine rend une énergie plus facile ou plus chère. Jamais impossible.
3. **Des indices tôt.** Une roche colorée, un suintement noir, une eau qui tombe : une ressource s’annonce bien avant son ère.
4. **La vallée actuelle reste.** Celle de la maquette sert de première partie et de référence pour l’équilibrage.

La graine change le lieu, pas l’histoire. Awa et Tor, l’arbre, les ères et les crises restent les mêmes.

---

## 5. Première lignée

![Illustration : Awa et Tor arrivent avec le tison](illustrations/01-awa-et-tor.jpg)

**Figé.** Awa et Tor sont la première lignée jouable.

**Figé.** Ils sont les seuls survivants d’un groupe d’une vallée de montagne, après un hiver trop rude. Ils trouvent la Combe par hasard. Ils portent un tison du foyer d’avant. Détail : [scénario](scenario.md#situation). Le titre dit ce geste : garder le feu d’un camp à l’autre, puis d’une ère à l’autre. Un descendant de cette lignée voit, des générations plus tard, la première fusée.

Awa et Tor ne portent pas un destin écrit. Leurs noms restent ceux de la maquette. Leur métier de départ est le travail du camp, pas un titre.

---

## 6. Néolithique jouable

![Maquette : le feu brûle, la hutte se construit](../mocup/ingame/12-chantier.jpg)

**Figé, maquette.** Population nommée, faim, soif, froid, santé. Stocks : viande, fruits, légumes, œufs, séché, eau, bois, pierre. Postes : cueillette, chasse, bois, pierre, eau, séchoir, construction. Saisons, coup de froid, naissance au bilan de printemps sous conditions. Gibier réel, aliments qui se gâtent, rivière gelée. Détail : [etape-2.md](../etape-2.md).

**Figé.** Au départ, chacun est en slip. Les vêtements viennent ensuite, par le travail.

**Figé, partie complète.** Après le premier printemps, la population grandit de deux façons :
- naissances au printemps, si vivres, adultes et places tiennent, comme la règle actuelle étendue ;
- accueil de gens de passage, si le camp peut les nourrir et les loger.

L’accueil existe avant le commerce. Ce n’est pas encore un marché. Les gens de passage peuvent laisser des graines ou des bêtes.

**Figé.** Santé complète, hors maquette : travail excessif, aliment avarié, diversité, environnement, maladies. Les maladies restent nommées ici, sans chiffres. L’étape 4 les jouera.

---

## 7. Arbre des technologies

**Figé.** Un seul arbre, de fond, du feu jusqu’au voyage lunaire. Pas d’arbre de culture.

**Figé.** Un nœud s’ouvre par le travail ou l’ouvrage tenu. On débloque en faisant. Un nœud rend possible un geste, un ouvrage, une recette ou un stock. Il ne remplace ni le palier de population, ni la durée de tenue.

**Figé.** Un savoir acquis offre ses ateliers. Ils surgissent tout seuls au camp, sans coût ni chantier : le joueur est surpris et récompensé. Les autres ouvrages se bâtissent, l’ouvrage d’ouverture aussi.

**Figé.** Chaque nœud respecte l’époque. Prérequis déjà ouverts, ère en cours ou déjà passée.

**Figé.** Lecture des tableaux :
- **Demande** : les nœuds déjà ouverts.
- **S’ouvre quand** : le travail qui ouvre le nœud. Il se fait avec ce que le camp sait déjà faire, jamais avec ce que le nœud débloque.
- **Débloque** : ce qui devient possible.
- **Ouvrage d’ouverture** : dernier nœud de chaque ère. Il se construit dans l’ère qui finit, et ouvre la suivante.
- **Optionnel** : aucun ouvrage d’ouverture n’en dépend, même par un autre nœud.
- **Bonus d’ère** : nœud optionnel et difficile. Une domestication jusqu’à la cité antique, puis un ouvrage de patience : [section 8](#domestication), [bonus des ères suivantes](#bonus-des-ères-suivantes).

Chaque schéma reprend le tableau de son ère. Une flèche va du nœud demandé au nœud qu’il aide à ouvrir. Orange : ouvrage d’ouverture. Vert en pointillé : bonus d’ère ou optionnel. Gris : nœud d’une ère passée.

Les nœuds connus au départ sont déjà joués dans la maquette. Tous les nœuds sont **figés**. Leurs chiffres viennent aux étapes 4 et 6.

### Néolithique

| Nœud | Demande | S’ouvre quand | Débloque |
| ---- | ------- | ------------- | -------- |
| Feu | — | Connu au départ | Chaleur, feu de camp |
| Hache de pierre | — | Connu au départ | Bois, pierre, construction |
| Chasse à l’arc | — | Connu au départ | Viande |
| Cueillette | — | Connu au départ | Flore sauvage |
| Eau portée | — | Connu au départ | Réserve d’eau, puits |
| Hutte | — | Connu au départ | Places de logement |
| Séchage | — | Connu au départ | Conserve avant le grain |
| Poterie à la main | Feu | Connue au départ | Petites jarres d’eau |
| Pierre polie | Hache de pierre | Assez de bois et de pierre travaillés à la hache taillée | Abattage durable, défrichage |
| Peaux | Chasse à l’arc | Plusieurs bêtes abattues, peaux gardées | Vêtements, chaleur de base |
| Pêche | Chasse à l’arc | Os gardés, premières journées passées à la berge | Poisson, séché comme la viande |
| Chien (bonus d’ère) | Chasse à l’arc | Un jeune loup capturé, gardé un hiver, puis une portée née au camp | Aide à la chasse, garde du camp |
| Champ et grenier (ouvrage d’ouverture) | Pierre polie, Cueillette, Hutte | Une terre défrichée, des graines laissées par des gens de passage | Semis, stock de grain, village |

```mermaid
flowchart LR
  Feu["Feu"]
  HacheDePierre["Hache de pierre"]
  ChasseALArc["Chasse à l’arc"]
  Cueillette["Cueillette"]
  EauPortee["Eau portée"]
  Hutte["Hutte"]
  Sechage["Séchage"]
  PoterieALaMain["Poterie à la main"]
  PierrePolie["Pierre polie"]
  Peaux["Peaux"]
  Peche["Pêche"]
  Chien["Chien"]:::bonus
  ChampEtGrenier["Champ et grenier"]:::ouvrage
  Feu --> PoterieALaMain
  HacheDePierre --> PierrePolie
  ChasseALArc --> Peaux
  ChasseALArc --> Peche
  ChasseALArc --> Chien
  PierrePolie --> ChampEtGrenier
  Cueillette --> ChampEtGrenier
  Hutte --> ChampEtGrenier
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
  classDef avant fill:#e4e4e4,stroke:#8a8a8a,color:#333333
```

Ouvre le village : 4 habitants tenus une année, bois, pierre et nourriture pour le premier champ et le premier grenier.

Les céréales n’ont pas d’ancêtre sauvage dans cette vallée. Des gens de passage apportent les premières graines. Leur venue est certaine ; les accueillir reste un choix.

### Village agricole

| Nœud | Demande | S’ouvre quand | Débloque |
| ---- | ------- | ------------- | -------- |
| Moisson | Champ et grenier | Le premier champ arrive à maturité | Grain, semence gardée, faucille de pierre |
| Meule | Moisson | Le premier grain est au grenier | Farine moulue à la main |
| Grande poterie | Poterie à la main, Champ et grenier | De l’argile en réserve, du grain à garder au sec | Grandes jarres, stockage du grain |
| Tissage | Moisson, Peaux | Du lin récolté au champ | Tissu végétal, vêtements, sacs |
| Élevage (bonus d’ère) | Champ et grenier | Des bêtes capturées ou amenées par des gens de passage, gardées un hiver, puis une portée née au camp | Enclos, mouton, chèvre, bœuf, porc |
| Métiers | Meule, Grande poterie | Deux postes distincts tenus une année par les mêmes mains | Différenciation, meilleur rendement |
| Foyer à cuivre (ouvrage d’ouverture) | Grande poterie, Métiers | Une cuisson de terre maîtrisée, un artisan disponible | Fonte du cuivre, âge des métaux |

```mermaid
flowchart LR
  ChampEtGrenier["Champ et grenier"]:::avant
  PoterieALaMain["Poterie à la main"]:::avant
  Peaux["Peaux"]:::avant
  Moisson["Moisson"]
  Meule["Meule"]
  GrandePoterie["Grande poterie"]
  Tissage["Tissage"]
  Elevage["Élevage"]:::bonus
  Metiers["Métiers"]
  FoyerACuivre["Foyer à cuivre"]:::ouvrage
  ChampEtGrenier --> Moisson
  Moisson --> Meule
  PoterieALaMain --> GrandePoterie
  ChampEtGrenier --> GrandePoterie
  Moisson --> Tissage
  Peaux --> Tissage
  ChampEtGrenier --> Elevage
  Meule --> Metiers
  GrandePoterie --> Metiers
  GrandePoterie --> FoyerACuivre
  Metiers --> FoyerACuivre
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
  classDef avant fill:#e4e4e4,stroke:#8a8a8a,color:#333333
```

Ouvre l’âge des métaux : 12 habitants tenus deux années, grain, bois et pierre pour le premier foyer à cuivre. Le minerai se découvre avec la carte élargie.

Pas de métal, pas de charrue à soc, pas de moulin à eau.

### Âge des métaux

| Nœud | Demande | S’ouvre quand | Débloque |
| ---- | ------- | ------------- | -------- |
| Outils de cuivre | Foyer à cuivre | Le premier minerai est fondu | Hache et ciseau de cuivre. La pierre reste dominante |
| Four | Foyer à cuivre | Plusieurs fontes réussies au foyer | Chaleur d’alliage |
| Bronze | Four, Outils de cuivre | De l’étain rapporté des bords de la carte | Outils d’alliage |
| Atelier spécialisé | Métiers, Outils de cuivre | Un même artisan tient le métal une année | Rendement |
| Cheval (bonus d’ère) | Élevage, Outils de cuivre | Une bête capturée ou amenée, gardée un hiver, puis un poulain né au camp | Traction, portage |
| Laine (optionnel) | Élevage, Tissage | Des moutons à toison sélectionnés sur plusieurs années | Tissu de laine |
| Bas fourneau (ouvrage d’ouverture) | Bronze, Atelier spécialisé | Le bronze se coule à l’atelier, le combustible est en réserve | Réduction du fer, âge du fer |

```mermaid
flowchart LR
  FoyerACuivre["Foyer à cuivre"]:::avant
  Metiers["Métiers"]:::avant
  Elevage["Élevage"]:::avant
  Tissage["Tissage"]:::avant
  OutilsDeCuivre["Outils de cuivre"]
  Four["Four"]
  Bronze["Bronze"]
  AtelierSpecialise["Atelier spécialisé"]
  Cheval["Cheval"]:::bonus
  Laine["Laine"]:::bonus
  BasFourneau["Bas fourneau"]:::ouvrage
  FoyerACuivre --> OutilsDeCuivre
  FoyerACuivre --> Four
  Four --> Bronze
  OutilsDeCuivre --> Bronze
  Metiers --> AtelierSpecialise
  OutilsDeCuivre --> AtelierSpecialise
  Elevage --> Cheval
  OutilsDeCuivre --> Cheval
  Elevage --> Laine
  Tissage --> Laine
  Bronze --> BasFourneau
  AtelierSpecialise --> BasFourneau
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
  classDef avant fill:#e4e4e4,stroke:#8a8a8a,color:#333333
```

Ouvre le fer : 24 habitants tenus deux années, cuivre puis bronze, bois et pierre pour le premier bas fourneau.

### Âge du fer

| Nœud | Demande | S’ouvre quand | Débloque |
| ---- | ------- | ------------- | -------- |
| Forge | Bas fourneau | Le premier fer est réduit | Outils de fer, encore rares |
| Enceinte | Forge | De la pierre et du bois en réserve, une première alerte : bêtes ou crue | Mur ou fossé contre bêtes, crues, désordre |
| Poule (bonus d’ère) | Élevage | Quelques poules laissées par des gens de passage, gardées un hiver, puis une couvée élevée | Œufs, basse-cour |
| Ouvrage civique (ouvrage d’ouverture) | Forge, Enceinte | Le lieu est protégé, un chantier commun est décidé | Salle ou place commune, cité |

```mermaid
flowchart LR
  BasFourneau["Bas fourneau"]:::avant
  Elevage["Élevage"]:::avant
  Forge["Forge"]
  Enceinte["Enceinte"]
  Poule["Poule"]:::bonus
  OuvrageCivique["Ouvrage civique"]:::ouvrage
  BasFourneau --> Forge
  Forge --> Enceinte
  Elevage --> Poule
  Forge --> OuvrageCivique
  Enceinte --> OuvrageCivique
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
  classDef avant fill:#e4e4e4,stroke:#8a8a8a,color:#333333
```

Ouvre la cité : 40 habitants tenus trois années, fer, bois et pierre pour le premier ouvrage civique.

Le mur appartient à l’enceinte. L’ouvrage civique est une salle ou une place.

Les enceintes ne lancent pas une guerre. **Figé.** Menaces : nature, pénurie, accidents, maladies.

### Cité antique

| Nœud | Demande | S’ouvre quand | Débloque |
| ---- | ------- | ------------- | -------- |
| Voie | Ouvrage civique | Un passage très emprunté, de la pierre en réserve | Route de pierre, circulation |
| Contact | Voie | La voie tient, un marchand méditerranéen passe | Échanges de passage, biens d’ailleurs |
| Signes | Contact | Plusieurs échanges conclus avec des marchands | Comptes, stocks lisibles, mémoire écrite |
| Commerce | Contact, Signes | Des comptes tenus une année | Marchand installé, achat d’animaux et de graines |
| Eau amenée | Ouvrage civique | Le puits ne suffit plus à la population | Canal, puits collectif ou aqueduc simple, densité, santé |
| Chat (bonus d’ère) | Contact | Un grenier plein, des chats laissés par un marchand, puis une portée née au camp | Moins de souris et de rats près des stocks |
| Moulin (ouvrage d’ouverture) | Eau amenée, Meule, Forge | L’eau est conduite, la mouture à la main ne suffit plus | Farine en quantité, bourg |

```mermaid
flowchart LR
  OuvrageCivique["Ouvrage civique"]:::avant
  Meule["Meule"]:::avant
  Forge["Forge"]:::avant
  Voie["Voie"]
  Contact["Contact"]
  Signes["Signes"]
  Commerce["Commerce"]
  EauAmenee["Eau amenée"]
  Chat["Chat"]:::bonus
  Moulin["Moulin"]:::ouvrage
  OuvrageCivique --> Voie
  Voie --> Contact
  Contact --> Signes
  Contact --> Commerce
  Signes --> Commerce
  OuvrageCivique --> EauAmenee
  Contact --> Chat
  EauAmenee --> Moulin
  Meule --> Moulin
  Forge --> Moulin
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
  classDef avant fill:#e4e4e4,stroke:#8a8a8a,color:#333333
```

Ouvre le Moyen Âge : 80 habitants tenus trois années, pierre, bois et fer pour le premier moulin sur la rivière de **cette** vallée.

En Europe, le moulin à eau existe déjà dans le monde romain. Dans Tison, le village et la cité peuvent moudre à la main. Le premier moulin de la Combe ouvre le bourg. C’est un découpage de jeu, consigné pour ne pas faire croire que le moulin naît au Moyen Âge.

### Moyen Âge

| Nœud | Demande | S’ouvre quand | Débloque |
| ---- | ------- | ------------- | -------- |
| Bourg | Moulin, Métiers | La farine du moulin nourrit plusieurs ateliers une année | Ateliers groupés, bien-être |
| Outillage de fer courant | Forge, Bourg | La forge fournit plusieurs métiers | Rendement |
| Église | Bourg | Le culte chrétien atteint la vallée, de la pierre est en réserve | Rites, cimetière auprès d’elle, bien-être |
| Cloche (bonus d’ère) | Église, Bronze | Du cuivre et de l’étain réunis, un fondeur de passage accueilli, une coulée réussie | Alerte entendue de toute la vallée |
| Imprimerie ou manufacture (ouvrage d’ouverture) | Outillage de fer courant, Signes | Des ateliers outillés, des comptes tenus | L’un des deux ateliers, époque moderne |

```mermaid
flowchart LR
  Moulin["Moulin"]:::avant
  Metiers["Métiers"]:::avant
  Forge["Forge"]:::avant
  Bronze["Bronze"]:::avant
  Signes["Signes"]:::avant
  Bourg["Bourg"]
  OutillageDeFerCourant["Outillage de fer courant"]
  Eglise["Église"]
  Cloche["Cloche"]:::bonus
  ImprimerieOuManufacture["Imprimerie ou manufacture"]:::ouvrage
  Moulin --> Bourg
  Metiers --> Bourg
  Forge --> OutillageDeFerCourant
  Bourg --> OutillageDeFerCourant
  Bourg --> Eglise
  Eglise --> Cloche
  Bronze --> Cloche
  OutillageDeFerCourant --> ImprimerieOuManufacture
  Signes --> ImprimerieOuManufacture
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
  classDef avant fill:#e4e4e4,stroke:#8a8a8a,color:#333333
```

Ouvre l’époque moderne : 150 habitants tenus quatre années, stocks pour le premier atelier d’imprimerie ou de manufacture, sans vapeur.

Le joueur choisit l’un des deux. L’autre reste à ouvrir dans l’époque moderne.

### Époque moderne

| Nœud | Demande | S’ouvre quand | Débloque |
| ---- | ------- | ------------- | -------- |
| Second atelier | Imprimerie ou manufacture | Le premier atelier tourne une année | L’atelier non choisi : savoir copié, ou postes sur une même chaîne |
| Mesure | Imprimerie ou manufacture | Des artisans fabriquent des pièces précises | Temps, poids, ciel, science utile au lieu |
| Registre du ciel (bonus d’ère) | Mesure, Signes | Un relevé tenu chaque jour pendant une année entière | Crises du climat annoncées plus tôt |
| Charbon | Outillage de fer courant | Le bois de chauffe manque, un gisement est atteint | Mine, combustible |
| Vapeur ou rails (ouvrage d’ouverture) | Second atelier, Mesure, Charbon | Du charbon en réserve, des pièces de métal précises | La première machine ou la première voie, âge industriel |

```mermaid
flowchart LR
  ImprimerieOuManufacture["Imprimerie ou manufacture"]:::avant
  Signes["Signes"]:::avant
  OutillageDeFerCourant["Outillage de fer courant"]:::avant
  SecondAtelier["Second atelier"]
  Mesure["Mesure"]
  RegistreDuCiel["Registre du ciel"]:::bonus
  Charbon["Charbon"]
  VapeurOuRails["Vapeur ou rails"]:::ouvrage
  ImprimerieOuManufacture --> SecondAtelier
  ImprimerieOuManufacture --> Mesure
  Mesure --> RegistreDuCiel
  Signes --> RegistreDuCiel
  OutillageDeFerCourant --> Charbon
  SecondAtelier --> VapeurOuRails
  Mesure --> VapeurOuRails
  Charbon --> VapeurOuRails
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
  classDef avant fill:#e4e4e4,stroke:#8a8a8a,color:#333333
```

Ouvre l’industriel : 300 habitants tenus quatre années, charbon, fer et bois pour la vapeur ou la première voie ferrée.

Le joueur choisit l’un des deux. L’autre reste à ouvrir dans l’âge industriel. Une voie sans vapeur se tire à bras ou au cheval.

### Âge industriel

| Nœud | Demande | S’ouvre quand | Débloque |
| ---- | ------- | ------------- | -------- |
| Seconde force | Vapeur ou rails | La première machine ou la première voie sert une année | L’ouvrage non choisi : vapeur, ou transport sur rails |
| Usine | Seconde force | Une machine à vapeur et une voie servent ensemble | Atelier mû autrement, densité, pollution |
| Rivière vivante (bonus d’ère) | Usine, Eau amenée | Des rejets détournés, une eau filtrée, une année sans souillure | Moins de maladies, pêche retrouvée |
| Voie d’énergie | Usine | Le premier grand ouvrage d’une des quatre énergies est tenu une année | Vapeur, pétrole, plasma ou atome : une seule voie par partie |
| Électricité d’usage | Usine, Mesure | L’usine tourne la nuit, les essais aboutissent | Lumière et moteurs |
| Centrale de réseau (ouvrage d’ouverture) | Électricité d’usage, Charbon, Voie d’énergie | L’électricité d’usage manque hors de l’usine | Réseau qui alimente le lieu, âge spatial |

```mermaid
flowchart LR
  VapeurOuRails["Vapeur ou rails"]:::avant
  EauAmenee["Eau amenée"]:::avant
  Mesure["Mesure"]:::avant
  Charbon["Charbon"]:::avant
  SecondeForce["Seconde force"]
  Usine["Usine"]
  RiviereVivante["Rivière vivante"]:::bonus
  VoieDEnergie["Voie d’énergie"]
  ElectriciteDUsage["Électricité d’usage"]
  CentraleDeReseau["Centrale de réseau"]:::ouvrage
  VapeurOuRails --> SecondeForce
  SecondeForce --> Usine
  Usine --> RiviereVivante
  EauAmenee --> RiviereVivante
  Usine --> VoieDEnergie
  Usine --> ElectriciteDUsage
  Mesure --> ElectriciteDUsage
  ElectriciteDUsage --> CentraleDeReseau
  Charbon --> CentraleDeReseau
  VoieDEnergie --> CentraleDeReseau
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
  classDef avant fill:#e4e4e4,stroke:#8a8a8a,color:#333333
```

Ouvre le spatial : 600 habitants tenus cinq années, stocks pour la première centrale de réseau.

### Âge spatial

| Nœud | Demande | S’ouvre quand | Débloque |
| ---- | ------- | ------------- | -------- |
| Vol | Centrale de réseau | L’usine fournit des moteurs légers | Premier engin qui quitte le sol |
| Pas de tir | Vol | Des vols répétés, des stocks industriels réunis | Lanceurs |
| Satellite | Pas de tir | Un premier tir réussi | Mise en orbite, signal, vue du lieu |
| Le tison (bonus d’ère) | Satellite | Le premier foyer conservé, un descendant d’Awa et Tor formé au départ | Une autre fin : la lignée atteint la Lune |
| Colonie lunaire (fin de partie solo) | Satellite | Des tirs répétés, assez de stocks et de gens pour partir | Des gens de la vallée sur la Lune |

```mermaid
flowchart LR
  CentraleDeReseau["Centrale de réseau"]:::avant
  Vol["Vol"]
  PasDeTir["Pas de tir"]
  Satellite["Satellite"]
  LeTison["Le tison"]:::bonus
  ColonieLunaire["Colonie lunaire"]:::ouvrage
  CentraleDeReseau --> Vol
  Vol --> PasDeTir
  PasDeTir --> Satellite
  Satellite --> LeTison
  Satellite --> ColonieLunaire
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
  classDef avant fill:#e4e4e4,stroke:#8a8a8a,color:#333333
```

---

## 8. Branches du même arbre

**Figé.** Elles s’ouvrent par le travail. Chaque nœud respecte l’époque.

### Vêtements

Néolithique : peaux, aiguille d’os. Village : lin, fibres végétales, tissage. Laine : âge des métaux, avec les moutons à toison. Ensuite coupe, tannage, habits d’atelier. Le bonus de chaleur suit la matière.

### Conservation et qualité nutritive

Séchage dès le néolithique. Puis fumage, jarres, grenier, salaison quand le sel est disponible, cave, conserve plus tard. Un aliment mal conservé nourrit moins, ou pas du tout. La diversité compte.

### Bâtiments

Chaque logement et chaque atelier a des paliers : abri, isolation, taille, rendement. On améliore un bâtiment déjà posé. On ne saute pas à l’ouvrage d’une ère suivante.

### Sources d’alimentation

Cueillette, chasse, pêche dès le néolithique : hameçon d’os, nasse, plus tard filet. Agriculture, branche dédiée : semis, assolement, jachère, irrigation simple, sélection des semences, traction quand l’animal et l’époque le permettent. Pas de charrue à soc de métal avant l’âge des métaux. Un araire de bois peut précéder le soc.

### Potager et cultures

**Figé.** Un petit carré près des maisons, dès le village agricole. Il s’ouvre avec le premier champ, sans nœud de plus dans l’arbre. Il ne remplace pas le grain : il apporte la diversité, donc la santé. Le laisser de côté reste possible.

Chaque plante arrive à son époque. Elle s’ajoute aux autres, elle ne les remplace pas.

| Ère | Au potager | Au champ | D’où elle vient |
| --- | ---------- | -------- | --------------- |
| Village agricole | Pois, lentilles | Blé, orge, lin | Graines des gens de passage |
| Âge du fer | — | Avoine | Mauvaise herbe des champs, puis semée pour elle-même |
| Cité antique | Chou à feuilles | — | Marchands |
| Moyen Âge | Chou pommé | — | Semences choisies d’année en année |
| Époque moderne | Tomate, d’abord curiosité, puis nourriture | Maïs | Amérique, par les marchands |
| Âge spatial | Pois, chou et tomate en serre, dans la colonie | — | Graines de la vallée |

Les légumes sauvages de la cueillette restent. Rendements et effet sur la santé : à trancher en jouant.

### Domestication

![Illustration : loup, mouton et chèvre, cheval, poule, chat](illustrations/40-domestication.jpg)

**Figé.** Jamais une obligation d’ère. Domestiquer est le **bonus d’ère** : un achèvement en plus, long et difficile, pour le joueur qui veut du défi. Un bon joueur peut tout obtenir ainsi.

**Figé.** Acheter est l’autre voie, dès le commerce, à la cité antique. Comme dans Banished. Le commerce n’ouvre pas une ère à lui seul.

Deux départs possibles, selon l’animal :
- **Bête de la vallée** : loup, aurochs, sanglier, cheval sauvage. Il faut l’approcher et la capturer jeune.
- **Bête venue d’ailleurs** : mouton, chèvre, poule, chat. Son ancêtre sauvage ne vit pas ici. Des gens de passage, puis des marchands, en laissent quelques-unes. Le défi est d’en faire une lignée.

**Figé.** Trois étapes, chacune peut échouer :
1. **Obtenir** : approcher et capturer, ou accueillir ceux qui amènent la bête.
2. **Garder** : la nourrir et la surveiller tout un hiver, sur les vivres du camp. Elle peut fuir, tomber malade, mourir ou blesser.
3. **Faire naître** : une portée ou une couvée née au camp, élevée jusqu’à l’âge adulte. Le bonus est acquis.

Un échec coûte des vivres et du temps, jamais la partie. On peut recommencer tant que l’ère dure.

**Figé.** Ce que donne le bonus :
- l’effet de l’animal, une ère ou plus avant de pouvoir l’acheter, sauf pour le chat ;
- une lignée animale propre à la vallée, qui traverse le saut de générations et se lit dans le récit ;
- une bête achetée rend le même service, sans le bonus. Un animal manqué reste domesticable plus tard, sans le bonus.

Le vrai arbitrage : rester dans l’ère pour réussir le bonus, ou construire l’ouvrage d’ouverture et passer.

| Bonus d’ère | Animal | Départ | Rôle |
| ----------- | ------ | ------ | ---- |
| Néolithique | Chien | Loup de la vallée | Chasse, garde |
| Village agricole | Bœuf, porc | Aurochs, sanglier de la vallée | Viande, puis traction |
| Village agricole | Mouton, chèvre | Gens de passage | Viande, lait |
| Âge des métaux, après le cuivre | Cheval | Cheval sauvage, ou gens de passage | Traction, portage |
| Âge du fer | Poule | Gens de passage | Œufs, basse-cour |
| Cité antique | Chat | Marchand de passage | Greniers, maisons |

Au village, une seule espèce suffit pour le bonus. Du Moyen Âge à l’âge spatial, le bonus change de nature : [bonus des ères suivantes](#bonus-des-ères-suivantes).

**Note de crédibilité.** En Europe, chien, bœuf et porc domestiques arrivent avec les premiers fermiers, ou avant. Partir du loup, de l’aurochs ou du sanglier est le chemin long du joueur dans cette vallée, pas une date de première domestication. **Figé.**

### Bonus des ères suivantes

| La cloche | Le registre du ciel |
| --------- | ------------------- |
| ![Illustration : la cloche est coulée près de l’église](illustrations/41-cloche.jpg) | ![Illustration : la maison du registre sous la pleine Lune](illustrations/42-registre-du-ciel.jpg) |

| La rivière vivante | Le tison |
| ------------------ | -------- |
| ![Illustration : une eau claire au pied de l’usine](illustrations/43-riviere-vivante.jpg) | ![Illustration : le charbon du premier foyer part vers la Lune](illustrations/44-tison.jpg) |

**Figé.** Du Moyen Âge à l’âge spatial, le bonus d’ère n’est plus une bête. Il garde les mêmes règles que la domestication : optionnel, trois étapes, des échecs possibles, un effet et une trace dans la vallée. Il se gagne dans son ère.

| Ère | Bonus | Trois étapes | Échec possible | Effet | Trace |
| --- | ----- | ------------ | -------------- | ----- | ----- |
| Moyen Âge | La cloche | Réunir cuivre et étain ; accueillir un fondeur de passage et creuser la fosse ; couler, puis laisser refroidir | Moule humide, cloche fêlée : une part du métal est perdue | À l’alerte, les habitants se rassemblent plus vite : crue, incendie, moulin arrêté | La cloche se voit et s’entend dans toutes les ères suivantes |
| Époque moderne | Le registre du ciel | Fabriquer les instruments ; tenir un relevé chaque jour ; aller au bout d’une année entière, hiver compris | Un jour manqué, et l’année recommence | Coup de froid, sécheresse et crue s’annoncent plus tôt | La maison du registre, premier regard de la vallée vers la Lune |
| Âge industriel | La rivière vivante | Trouver les rejets ; les détourner et filtrer l’eau ; tenir une année, usine en marche | Une panne ou une surproduction souille l’eau, et l’année recommence | Moins de maladies, pêche de nouveau possible | Une eau claire et des poissons, au pied des cheminées |
| Âge spatial | Le tison | Garder le premier foyer de la vallée ; former un descendant d’Awa et Tor ; l’emmener avec un charbon éteint de ce foyer | Tir manqué, départ refusé, ou foyer laissé à l’abandon | Une autre fin : la lignée elle-même atteint la Lune | Le charbon du premier foyer, posé dans la colonie |

**Proposition.** Le registre du ciel peut tolérer quelques jours manqués, si l’année à recommencer frustre plus qu’elle n’amuse. À trancher en jouant.

Chaque bonus demande des gens et des stocks que l’ouvrage d’ouverture réclame aussi. C’est le même arbitrage : rester pour le bonus, ou passer.

Le tison est le seul bonus qui se prépare depuis la première ère. Le premier foyer peut s’éteindre, devenir une ruine, puis se restaurer. S’il est démoli, le joueur est prévenu que ce bonus se ferme.

### Quatre voies vers la Lune

| Vapeur | Pétrole |
| ------ | ------- |
| ![Illustration : voie de la vapeur](illustrations/20-voie-vapeur.jpg) | ![Illustration : voie du pétrole](illustrations/21-voie-petrole.jpg) |

| Plasma | Atome |
| ------ | ----- |
| ![Illustration : voie du plasma](illustrations/22-voie-plasma.jpg) | ![Illustration : voie de l’atome](illustrations/23-voie-atome.jpg) |

**Figé.** À l’âge industriel, la civilisation choisit son énergie. Le choix est exclusif et tient jusqu’à la fin de la partie. Il change les chaînes, les crises, l’allure de la vallée et la manière d’atteindre la Lune. La fin solo reste la même : la première colonie lunaire.

| Voie | Chaîne propre | Force | Crise typique | Vers la Lune | Trace dans la vallée |
| ---- | ------------- | ----- | ------------- | ------------ | -------------------- |
| Vapeur (steampunk) | Charbon, eau, laiton, chaudières | Se bâtit avec les savoirs déjà acquis | Chaudière qui éclate, bois et charbon qui manquent | Canon géant et capsule à vapeur | Cheminées, tuyaux, engrenages |
| Pétrole (carbonpunk) | Puits, raffinage, moteurs | Puissance rapide, transport facile | Nappe souillée, gisement qui s’épuise | Fusée à carburant liquide | Derricks, routes, réservoirs |
| Plasma (électric punk) | Barrages, bobines, arcs électriques | Rivière propre, énergie qui se renouvelle | Surcharge, vallée dans le noir | Rampe électrique, puis moteur à plasma | Pylônes, arcs de lumière la nuit |
| Atome (atompunk) | Minerai rare, réacteur, refroidissement | Beaucoup d’énergie pour peu de matière | Fuite, zone interdite pour des générations | Fusée à moteur nucléaire | Dômes, tours de refroidissement |

```mermaid
flowchart LR
  Canal["Village : le canal"] -.-> EauAmenee["Cité : eau amenée"]
  Metal["Métaux : quartier du métal à l’écart"]
  Marchands["Cité : marchands fidèles"]
  Carriere["Moderne : carrière profonde"]
  VapeurAvant["Moderne : vapeur avant les rails"]
  Choix{"Âge industriel<br/>une seule voie"}
  Metal -.-> Vapeur
  VapeurAvant -.-> Vapeur
  Marchands -.-> Petrole
  EauAmenee -.-> Plasma
  Carriere -.-> Atome
  Choix --> Vapeur["Vapeur"] --> Canon["Canon géant et capsule à vapeur"]
  Choix --> Petrole["Pétrole"] --> Liquide["Fusée à carburant liquide"]
  Choix --> Plasma["Plasma"] --> Rampe["Rampe électrique, moteur à plasma"]
  Choix --> Atome["Atome"] --> Nucleaire["Fusée à moteur nucléaire"]
  Canon --> Lune["Première colonie lunaire"]:::ouvrage
  Liquide --> Lune
  Rampe --> Lune
  Nucleaire --> Lune
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
```

En pointillé : un choix ancien facilite une voie. Il ne l’impose pas et n’en ferme aucune.

**Figé.** Règles du choix :
- La voie s’ouvre par le travail : c’est le premier grand ouvrage d’énergie tenu qui l’engage. Le joueur est prévenu avant.
- Les quatre voies sont possibles dans chaque partie. Le passé en rend certaines plus faciles : vapeur choisie avant les rails, eau amenée, registre du ciel, rivière vivante.
- Aucune voie n’est la bonne. Chacune a sa force et son prix.
- Les nœuds communs gardent leur nom et changent de forme : usine, centrale, pas de tir.

La vapeur et le plasma sont de l’uchronie assumée. Pétrole et atome restent plus proches de l’histoire réelle.

**Coût à surveiller.** Quatre voies demandent quatre habillages des deux dernières ères. L’étape 4 peut les jouer toutes en blocking ; l’étape 5 peut n’en habiller qu’une d’abord.

### Commerce

**Figé.** Pas de marchand au camp de départ. Premier marchand à la cité antique, par contact méditerranéen, quand la voie tient. Avant cela, rien ne s’achète : graines et bêtes viennent de la vallée, ou de gens de passage.

**Figé.** D’abord le troc. La monnaie peut suivre le contact, sans être requise pour le premier échange.

On n’achète pas une poule au néolithique. On n’achète pas un chat avant la cité.

### Spirituel

**Figé.** Pas un second arbre. Des lieux, des rites, des événements.

- Néolithique : un mort se pose près du camp. Pas encore de cimetière.
- Village agricole : premier cimetière, ou tombes groupées. Premiers rites.
- Âge des métaux : le lieu des morts s’agrandit. Enclos ou tertre.
- Cité antique : temple ou sanctuaire. Culte civique.
- Moyen Âge : église, puis cimetière auprès d’elle. Le vieux lieu des morts peut rester visible.
- Ensuite : le lieu de culte suit la cité. Il n’ouvre pas une ère à lui seul.

En Europe tempérée, l’église arrive avec la christianisation. Elle n’appartient pas à la cité antique de cette vallée.

### Bien-être

**Figé.** Comme dans Banished, à partir du Moyen Âge. Avant, faim, soif, froid et abri restent le cœur.

À partir du bourg : logement, vêtement, nourriture variée et conservée ; santé, cimetière, église ; plus tard marché, outils, chauffage, loisirs d’époque.

Un bien-être bas ralentit le travail, pousse au départ, et peut empêcher de tenir le palier. La survie reste sous le bien-être.

### Institutions

**Figé.** Deux colonies de même ère peuvent différer. Pas d’arbre de culture. Les différences viennent des lieux tenus et des arbitrages de crise : cimetière, temple, église, signes, commerce. Chaque choix laisse une mémoire visible.

---

## 9. Neuf ères

**Figé.** Ordre historique, sans saut de matériau. Cuivre et bronze dans la même ère. Les dates varient selon les régions ; le GDD retient l’ordre.

Le village agricole est le deuxième temps du néolithique, pas une ère hors de cette période. Le camp de départ peut rester sans champs.

### 9.1 Néolithique

![Maquette : nuit d’automne au camp](../mocup/ingame/14-nuit-automne.jpg)

Plaisir : tenir à deux, puis à quatre, le feu, l’hiver. Besoins : faim, soif, froid, abri. Chaînes : cueillir, chasser, sécher, porter l’eau. Crise : coup de froid, gibier rare, feu éteint. Carte : la vallée actuelle. Reste : le foyer, la première hutte. Objectif : 4 habitants une année, stocks du premier champ et du premier grenier.

### 9.2 Village agricole

![Illustration : le village agricole](illustrations/10-village.jpg)

Plaisir : le camp devient un lieu à l’année. Besoins : mêmes survies, plus le grain. Chaînes : semer, moissonner, moudre à la main, garder le troupeau, cuire la terre. Crise : mauvaise récolte, bête malade, grenier vide. Carte : champs, enclos, autre rive. Reste : le premier champ, le premier grenier, le premier cimetière. Objectif : 12 habitants deux années, foyer à cuivre.

### 9.3 Âge des métaux

![Illustration : l’âge des métaux](illustrations/11-metaux.jpg)

Plaisir : la pierre cède peu à peu. Besoins : minerai, combustible, ateliers. Chaînes : cuivre, puis bronze. Crise : mine, four, pénurie d’étain. Carte : affleurements, mines. Reste : le premier foyer à cuivre. Objectif : 24 habitants deux années, bas fourneau.

### 9.4 Âge du fer

![Illustration : l’âge du fer](illustrations/12-fer.jpg)

Plaisir : outils plus durs, lieu tenu. Besoins : fer, bois de forge. Chaînes : réduction, forge. Crise : four, crue, bêtes contre l’enceinte. Carte : collines, carrières. Reste : le premier mur. Objectif : 40 habitants trois années, ouvrage civique.

### 9.5 Cité antique

![Illustration : la cité antique](illustrations/13-cite.jpg)

Plaisir : la vallée entre en contact avec plus large qu’elle. Besoins : eau amenée, voie, comptes. Chaînes : pierre, fer, échanges. Crise : marchandise avariée, maladie apportée, crue. Carte : ville et voirie. Reste : la voie, le sanctuaire. Objectif : 80 habitants trois années, premier moulin de la Combe.

### 9.6 Moyen Âge

![Illustration : le bourg médiéval](illustrations/14-moyen-age.jpg)

Plaisir : le bourg moud, prie, tient ses métiers. Besoins : bien-être en plus de la survie. Chaînes : moulin, fer courant, laine, grain. Crise : peste, famine, moulin arrêté. Carte : terroir élargi. Reste : le moulin, l’église, le vieux tertre. Objectif : 150 habitants quatre années, imprimerie ou manufacture.

### 9.7 Époque moderne

![Illustration : l’époque moderne](illustrations/15-moderne.jpg)

Plaisir : le savoir se copie, les ateliers se groupent. Besoins : mesure, papier, métiers. Chaînes : manufacture. Crise : incendie d’atelier, disette urbaine. Carte : faubourgs, routes. Reste : le premier atelier d’imprimerie. Objectif : 300 habitants quatre années, vapeur ou rails.

### 9.8 Âge industriel

![Illustration : l’âge industriel](illustrations/16-industriel.jpg)

Plaisir : la vallée produit plus vite qu’elle ne respire. Besoins : charbon, fer, eau propre. Chaînes : vapeur, rails, usine. Crise : accident, pollution, grève de fait — gens qui refusent l’atelier. Carte : vallée productive. Reste : la première cheminée, la première voie. Objectif : 600 habitants cinq années, centrale de réseau.

### 9.9 Âge spatial

![Illustration : la première colonie lunaire](illustrations/50-colonie-lunaire.jpg)

Plaisir : le même lieu regarde la Lune. Besoins : énergie, savoir, cohésion. Chaînes : réseau, vol, lanceur. Crise : échec de tir, accident, doute collectif. Carte : la région, le pas de tir. Reste : tout ce qui précède, encore visible. Objectif : première colonie lunaire.

Si la population retombe sous le palier, la durée de tenue reprend. Une famine ou un exode retarde l’ère. La carte ne se reset pas.

Les paliers sont le point de départ. L’étape 6 les ajustera pour tenir la dizaine d’heures.

---

## 10. Objectifs et achievements

**Figé.** Les objectifs d’ère sont les achievements. Pas d’écran séparé tant que l’auteur n’en demande pas.

**Figé.** La domestication ajoute un achievement bonus à une ère. Il est difficile, et le passage d’ère ne le demande jamais. Détail : [section 8](#domestication).

**Figé.** Les quatre dernières ères ont aussi leur bonus : la cloche, le registre du ciel, la rivière vivante, le tison. Détail : [section 8](#bonus-des-ères-suivantes).

Chaque passage demande :
1. la survie ;
2. un palier de population tenu pendant une durée ;
3. assez de ressources de l’ère pour construire l’ouvrage qui ouvre la suivante.

L’arbre rend ces stocks et cet ouvrage possibles. Il ne les remplace pas. L’ouvrage d’ouverture est le dernier nœud de l’ère qui finit.

| Passage | Population | Durée | Ouvrage d’ouverture |
| ------- | ---------- | ----- | ------------------- |
| Néolithique → Village | 4 | 1 année | Champ et grenier |
| Village → Métaux | 12 | 2 années | Foyer à cuivre |
| Métaux → Fer | 24 | 2 années | Bas fourneau |
| Fer → Cité | 40 | 3 années | Ouvrage civique |
| Cité → Moyen Âge | 80 | 3 années | Moulin de la Combe |
| Moyen Âge → Moderne | 150 | 4 années | Imprimerie ou manufacture |
| Moderne → Industriel | 300 | 4 années | Vapeur ou rails |
| Industriel → Spatial | 600 | 5 années | Centrale de réseau |
| Spatial | colonie capable | — | Colonie lunaire |

Vue d’ensemble. Chaque flèche porte l’ouvrage d’ouverture, puis plusieurs générations passent. Les bonus restent à côté du chemin.

```mermaid
flowchart TD
  E0["Néolithique<br/>4 habitants, 1 année"]
  B0["Bonus : Chien"]:::bonus
  E0 -.- B0
  E1["Village agricole<br/>12 habitants, 2 années"]
  B1["Bonus : Élevage"]:::bonus
  E1 -.- B1
  E2["Âge des métaux<br/>24 habitants, 2 années"]
  B2["Bonus : Cheval"]:::bonus
  E2 -.- B2
  E3["Âge du fer<br/>40 habitants, 3 années"]
  B3["Bonus : Poule"]:::bonus
  E3 -.- B3
  E4["Cité antique<br/>80 habitants, 3 années"]
  B4["Bonus : Chat"]:::bonus
  E4 -.- B4
  E5["Moyen Âge<br/>150 habitants, 4 années"]
  B5["Bonus : Cloche"]:::bonus
  E5 -.- B5
  E6["Époque moderne<br/>300 habitants, 4 années"]
  B6["Bonus : Registre du ciel"]:::bonus
  E6 -.- B6
  E7["Âge industriel<br/>600 habitants, 5 années"]
  B7["Bonus : Rivière vivante"]:::bonus
  E7 -.- B7
  E8["Âge spatial<br/>colonie capable"]
  B8["Bonus : Le tison"]:::bonus
  E8 -.- B8
  E0 -->|"Champ et grenier"| E1
  E1 -->|"Foyer à cuivre"| E2
  E2 -->|"Bas fourneau"| E3
  E3 -->|"Ouvrage civique"| E4
  E4 -->|"Moulin"| E5
  E5 -->|"Imprimerie ou manufacture"| E6
  E6 -->|"Vapeur ou rails"| E7
  E7 -->|"Centrale de réseau"| E8
  Fin["Colonie lunaire<br/>fin solo"]:::ouvrage
  E8 --> Fin
  classDef ouvrage fill:#f2a541,stroke:#8a4b08,color:#1f1300
  classDef bonus fill:#cfe8c6,stroke:#3f7d35,color:#10240c,stroke-dasharray:5 3
```

### Saut de générations

![Illustration : le même foyer à travers les siècles](illustrations/02-saut-de-generations.jpg)

**Figé.** Quand l’ouvrage d’ouverture est achevé, plusieurs générations passent. Les durées du tableau comptent les années jouées dans l’ère, pas les siècles sautés. Le lieu, les ruines et la lignée continuent. La carte ne se reset pas.

**Figé.** Modalités :
- Le saut dure plus ou moins longtemps selon l’ère, dans l’ordre historique de la section 9.
- Les habitants du nouveau chapitre sont nouveaux. Certains descendent d’Awa et Tor, et leur fiche le dit.
- La population repart au moins au palier tenu, et sous le palier suivant. Le saut porte une part de la croissance ; naissances et accueil portent le reste.
- Les ouvrages importants restent, en usage ou en ruine. L’ouvrage d’ouverture reste toujours en usage.
- Les stocks périssables ne traversent pas le saut. Une réserve de départ les remplace.
- Un court récit rappelle deux ou trois arbitrages de l’ère finie, et ce qu’ils ont laissé dans la vallée.

### Protecteur de la nature

![Illustration : le dernier regard, vallée préservée ou abîmée](illustrations/51-dernier-regard.jpg)

**Figé.** Un achievement de partie entière, en plus des bonus d’ère. Il se juge à la première colonie lunaire. Aucun passage ne le demande.

| Rang | Condition |
| ---- | --------- |
| Vallée soignée | La vallée a été abîmée, puis réparée. À la fin, l’eau est claire, la forêt a repoussé, le gibier est revenu |
| Vallée intacte | De la première ère à la Lune, aucun rejet et aucune coupe n’a dépassé ce que la vallée peut absorber |

- **Avant l’industrie, cela compte déjà.** Forêt rasée, gibier épuisé, champ sans jachère, eau souillée par une mine.
- **Cela se voit, sans jauge.** Couleur de l’eau, arbres, poissons, gibier, fumée. Le joueur est prévenu avant de perdre le rang « Vallée intacte ».
- **Les quatre voies le permettent.** Le défi change : fumée pour la vapeur, nappes pour le pétrole, barrages pour le plasma, déchets pour l’atome.
- **Le prix.** Produire moins vite, replanter, filtrer, tenir des postes qui ne nourrissent personne.
- **La récompense.** Depuis la Lune, le dernier regard montre la vallée encore verte. Pas de bonus de production : la forêt, la pêche et le gibier gardés sont déjà l’avantage.

**À équilibrer, étape 6.** Aucune voie ne doit rendre « Vallée intacte » facile. Les barrages du plasma abîment aussi la rivière.

La rivière vivante récompense une année exemplaire à l’âge industriel. Elle aide, sans suffire.

---

## 11. Subtilités

**Figé.** Un choix discret change un risque plus tard. Ce ne sont pas des quêtes.

**Chat, calé.** Il arrive à la cité antique, devient courant au Moyen Âge. Il chasse souris et rats près des greniers et des maisons. Moins de rongeurs : moins de grain mangé ou souillé. La peste ne se réduit pas au rat : puces et poux humains comptent aussi. Un chat baisse le risque. Il ne l’annule pas. Pas de chat au néolithique.

Autres liens. Sources et réserves en [section 16](#16-sources) :

| Lien | Effet de jeu | Crédibilité |
| ---- | ------------ | ----------- |
| Chien et troupeau | Moins de bêtes perdues | Plausible dès le premier troupeau, mieux visible à l’âge du bronze |
| Drainage et eau amenée | Moins de fièvre | Eau stagnante et maladie, à tenir sans jargon |
| Cimetière et santé | Mieux que des morts près des huttes | Lieu des morts à l’écart. Effet de jeu, preuve faible |
| Laine et froid | Hiver moins dur dès l’âge des métaux | Laine après les premiers moutons à viande |
| Jachère et rendement | Champ moins vite épuisé | Fumure attestée chez les premiers fermiers, jachère au Moyen Âge |
| Commerce et maladies | Le contact peut apporter un mal | Échanges et épidémies, cité et après |
| Chat et grain | Moins de perte au grenier | Voir ci-dessus |
| Moulin arrêté | Farine en baisse, bourg tendu | Dépendance nouvelle au Moyen Âge |

Un lien sans source attend.

---

## 12. Événements

**Figé, maquette.** Annonce, pause, arbitrage. Le coup de froid : rationner ou tenir.

**Figé.** Cadre : annonce, arbitrage, mémoire. Le ton des crises reste ouvert dans le cadrage.

**Figé.** Les crises changent de cible au fil de la partie : d’abord les conditions de survie, ensuite la santé et la prospérité, pour finir l’environnement.

**Figé.** Répartition des neuf ères :

| Temps | Ères | Ce que la crise menace |
| ----- | ---- | ---------------------- |
| Survie | Néolithique, village agricole | Feu, eau, vivres, abri |
| Santé et prospérité | Âge des métaux, âge du fer, cité antique, Moyen Âge, époque moderne | Maladies, ateliers, stocks, échanges, bien-être |
| Environnement | Âge industriel, âge spatial | Eau, air, forêt, sol, selon la voie d’énergie choisie |

- Un temps s’ajoute au précédent sans l’effacer : une disette reste possible à l’âge industriel.
- La cause change aussi. Au début, la nature frappe le camp. À la fin, la colonie abîme la vallée, et la vallée répond.
- Le deuxième temps glisse de la santé vers la prospérité : le four et la fièvre d’abord, l’atelier et ses stocks à la fin.
- Les choix anciens comptent : une forêt rasée tôt aggrave les crises de la fin. Lien : [protecteur de la nature](#protecteur-de-la-nature).

### Une crise majeure par ère

**Figé.** Neuf crises, leurs deux options et leurs traces. Règles communes :
- Les deux options coûtent. Aucune ne consiste à attendre sans rien perdre.
- Le coût immédiat est annoncé avant le choix. La trace est montrée, ses suites se découvrent.
- Chaque choix laisse une trace visible, qui traverse le saut de générations et pèse sur une crise ou une voie future.
- Dans chaque crise, une option au moins garde ouvert le rang « Vallée intacte ».
- Les chiffres viennent aux étapes 4 et 6.

Dans les images en deux panneaux, la première option est à gauche, la seconde à droite.

#### Néolithique — Le feu qui baisse

![Maquette : neige et rivière gelée](../mocup/ingame/15-hiver.jpg)

![Illustration : abattre les arbres de la berge, ou se serrer dans une hutte](illustrations/30-crise-feu.jpg)

En plein coup de froid, le bois manque. Le feu ne passera pas la nuit.

| Option | Tout de suite | Trace | Plus tard |
| ------ | ------------- | ----- | --------- |
| Abattre les arbres de la berge | Le feu tient, le travail continue. Des heures dehors, dans le grand froid | Une berge nue | La crue de l’âge du fer frappe plus fort |
| Se serrer dans une seule hutte | Le bois dure. Plus personne ne travaille, les vivres fondent | Une grande hutte commune, une berge boisée | Le lieu commun devient une habitude : l’ouvrage civique coûte moins |

#### Village agricole — La sécheresse de printemps

![Illustration : creuser une rigole, ou laisser le champ](illustrations/31-crise-secheresse.jpg)

La pluie ne vient pas. Le premier champ jaunit.

| Option | Tout de suite | Trace | Plus tard |
| ------ | ------------- | ----- | --------- |
| Creuser une rigole depuis la rivière | La récolte est sauvée. Beaucoup de bras, une rivière plus basse, moins de poisson | Un canal | Aide l’eau amenée, puis la voie du plasma |
| Laisser le champ, vivre de la forêt | La récolte est perdue, sauf la semence. Chasse et cueillette puisent dans la vallée | Un champ au repos, des sentiers en forêt | La jachère est comprise plus tôt : les champs s’épuisent moins |

#### Âge des métaux — Les fumées du four

![Illustration : déplacer le four à l’écart, ou le garder entre les maisons](illustrations/32-crise-fumees.jpg)

Ceux qui fondent le métal toussent et faiblissent.

| Option | Tout de suite | Trace | Plus tard |
| ------ | ------------- | ----- | --------- |
| Déplacer le four à l’écart | L’atelier s’arrête, il faut rebâtir, les trajets s’allongent. Les malades guérissent | Un quartier du métal hors du village | Moins d’accidents à l’usine. Aide la voie de la vapeur |
| Garder le four, relayer les artisans | Le métal continue. La maladie se partage, le rendement baisse partout | Une terre noire au milieu des maisons | Plus de mains savent le métal : la forge s’ouvre plus vite, la santé du lieu reste plus basse |

#### Âge du fer — La crue

![Illustration : renforcer l’enceinte en digue, ou rendre les terres basses](illustrations/33-crise-crue.jpg)

La rivière monte vers les maisons basses. Une berge nue aggrave la crue.

| Option | Tout de suite | Trace | Plus tard |
| ------ | ------------- | ----- | --------- |
| Renforcer l’enceinte en digue | Les maisons tiennent. Pierre et bois y passent, les champs de l’autre rive sont noyés | Une digue, une rivière resserrée | Le moulin coûte moins, mais la rivière souillée se répare moins bien |
| Rendre les terres basses à la rivière | Des maisons et des réserves sont perdues, le village recule | Une prairie humide, riche en limon | De meilleures récoltes et du gibier, moins de place pour bâtir |

#### Cité antique — Le marchand malade

![Illustration : fermer la voie, ou soigner le marchand](illustrations/34-crise-marchand.jpg)

Un convoi attendu arrive. Son marchand a la fièvre.

| Option | Tout de suite | Trace | Plus tard |
| ------ | ------------- | ----- | --------- |
| Fermer la voie | Aucune contagion. Les biens attendus sont perdus, les marchands évitent la vallée | Une borne et une porte sur la voie | Le bourg sait se fermer : la peste entre plus tard |
| Ouvrir une maison et le soigner | L’échange a lieu. Des habitants tombent malades, certains peuvent mourir | Une maison de soins | La peste tue moins. Les marchands reviennent : aide la voie du pétrole, qui vit de transport |

#### Moyen Âge — La peste

![Illustration : fermer le bourg, ou disperser les familles](illustrations/35-crise-peste.jpg)

Des malades au bourg. Des chats et des greniers propres baissent le risque, sans l’annuler.

| Option | Tout de suite | Trace | Plus tard |
| ------ | ------------- | ----- | --------- |
| Fermer le bourg | Le mal reste contenu. Les ateliers et le moulin s’arrêtent, la disette menace | Un cimetière clos près de l’église, un bourg dense | Le bourg soudé manque de place : le feu de l’époque moderne s’y propage mieux |
| Disperser les familles | Les champs restent tenus. Le mal suit quelques familles, le bourg perd son bien-être | Des hameaux, des clairières neuves en forêt | Le feu détruit moins, mais la forêt a reculé |

#### Époque moderne — L’incendie de l’atelier

![Illustration : rebâtir en pierre, ou en bois](illustrations/36-crise-incendie.jpg)

Le premier atelier brûle, et le feu gagne la rue.

| Option | Tout de suite | Trace | Plus tard |
| ------ | ------------- | ----- | --------- |
| Rebâtir en pierre | Une reconstruction lente, des familles sans toit, des départs | Un quartier de pierre, une carrière profonde | Peu d’incendies. La carrière aide la voie de l’atome |
| Rebâtir en bois, tout de suite | La production repart. La forêt paie, le risque de feu reste | Une colline déboisée | Le bois manque plus tôt : le charbon s’ouvre plus vite, l’air et l’eau de l’industrie sont plus fragiles |

#### Âge industriel — La vallée répond

![Illustration : ralentir et réparer, ou repousser le mal au bout de la vallée](illustrations/37-crise-vallee.jpg)

Le mal dépend de la voie choisie : fumée et forêt morte pour la vapeur, nappe souillée pour le pétrole, rivière barrée et sans poisson pour le plasma, fuite pour l’atome.

| Option | Tout de suite | Trace | Plus tard |
| ------ | ------------- | ----- | --------- |
| Ralentir et réparer | La production chute, des ateliers ferment, des gens partent : le palier peut retomber | Des ouvrages de filtre, une friche qui reverdit | Aide la rivière vivante. L’âge spatial commence avec moins de stocks |
| Repousser le mal au bout de la vallée | La production tient, la colonie grandit. Une zone devient interdite | Une terre morte, visible de partout | Ferme « Vallée intacte ». La réparer reste possible, plus cher à l’âge spatial |

#### Âge spatial — Le dernier tir

![Illustration : tirer maintenant, ou attendre](illustrations/38-crise-dernier-tir.jpg)

Tout est prêt. Le vent porte vers les maisons, et le tir salira la vallée.

| Option | Tout de suite | Trace | Plus tard |
| ------ | ------------- | ----- | --------- |
| Tirer maintenant | La Lune est à portée. Des retombées sur les champs, des malades | Une clairière brûlée autour du pas de tir | Ferme « Vallée intacte ». Depuis la Lune, la cicatrice se voit |
| Attendre et protéger la vallée | Des années de plus, des stocks qui s’usent, un doute qui fait partir des gens | Un pas de tir déplacé, une vallée préservée | La population peut retomber avant le départ. La vallée reste verte au dernier regard |

#### Comment les crises se répondent

```mermaid
flowchart TD
  N{"Néolithique<br/>Le feu qui baisse"}
  N -->|"Abattre"| N1["Berge nue"]
  N -->|"Se serrer"| N2["Hutte commune"]
  F{"Fer<br/>La crue"}
  F -->|"Digue"| F1["Rivière resserrée"]
  F -->|"Reculer"| F2["Prairie humide"]
  C{"Cité<br/>Le marchand malade"}
  C -->|"Fermer la voie"| C1["Porte sur la voie"]
  C -->|"Soigner"| C2["Maison de soins"]
  A{"Moyen Âge<br/>La peste"}
  A -->|"Fermer le bourg"| A1["Bourg dense"]
  A -->|"Disperser"| A2["Hameaux, forêt reculée"]
  R{"Moderne<br/>L’incendie"}
  R -->|"Pierre"| R1["Carrière profonde"]
  R -->|"Bois"| R2["Colline déboisée"]
  I{"Industriel<br/>La vallée répond"}
  I -->|"Réparer"| I1["Friche qui reverdit"]
  I -->|"Repousser"| I2["Terre morte"]
  L{"Spatial<br/>Le dernier tir"}
  L -->|"Attendre"| L1["Vallée verte vue de la Lune"]
  L -->|"Tirer"| L2["Cicatrice vue de la Lune"]
  N1 -->|"aggrave"| F
  F1 -->|"aggrave"| I
  C1 -->|"retarde"| A
  C2 -->|"adoucit"| A
  A1 -->|"aggrave"| R
  A2 -->|"adoucit"| R
  R2 -->|"aggrave"| I
  I1 -->|"aide"| Vivante["Rivière vivante"]
  I2 -->|"ferme"| Intacte["Vallée intacte"]
  L2 -->|"ferme"| Intacte
```

La sécheresse et les fumées du four n’y figurent pas : leurs traces pèsent sur l’arbre et sur les [quatre voies](#quatre-voies-vers-la-lune), pas sur une autre crise.

**À surveiller.** L’option qui protège la nature ne doit jamais être la meilleure sur tous les plans. Les fumées du métal et la berge nue sont sourcées en [section 16](#16-sources), avec leurs réserves.

### Autres crises

**Figé.** Crises plus courtes, sans arbitrage écrit.

- Néolithique : gibier parti.
- Village : bête malade ; grenier humide.
- Métaux : four fendu ; mine noyée ; pénurie d’étain.
- Fer : outil qui casse en série.
- Cité : compte faux ; aqueduc fissuré.
- Moyen Âge : moulin arrêté ; hiver de disette.
- Moderne : texte perdu.
- Industriel : accident d’usine.
- Spatial : ressource épuisée ; panne de réseau.

Le joueur arbitre. L’histoire de la partie est celle de ces arbitrages.

---

## 13. Culture, croissance, savoir

**Figé.** Croissance en nombre et en capacité. Le savoir technologique passe par l’arbre. La culture passe par les lieux, les rites et les événements.

Deux colonies de même ère peuvent avoir un cimetière plus tôt, un commerce plus tard, une église tenue ou négligée. Elles restent de la même ère tant que population, durée et ouvrage tiennent.

### De deux à six cents habitants

**Figé.** Le joueur gère toujours une poignée de groupes. C’est la taille du groupe qui change, pas le nombre de décisions. L’unité change à un passage d’ère, pendant le saut de générations.

| Unité | Ères | Population | Le joueur affecte | Il suit |
| ----- | ---- | ---------- | ----------------- | ------- |
| La personne | Néolithique à âge du fer | 2 à 40 | Un nombre de personnes par poste, comme la maquette | Faim, soif, froid et santé de chacun |
| La famille | Cité antique à époque moderne | 40 à 300 | Un nombre de familles par métier | Vivres, logement, santé et bien-être de la famille |
| Le quartier | Âge industriel et âge spatial | 300 à 600 et plus | Une priorité par quartier : produire, bâtir, soigner, réparer | Santé, bien-être, énergie et pollution du quartier |

**Les noms.** Chaque habitant garde un nom, un âge et un métier, lisibles d’un clic. Le jeu n’en met en avant que quelques-uns.

**La lignée.** Elle reste suivie personne par personne, du début à la fin.
- À partir de la cité, trois à six descendants d’Awa et Tor sont mis en avant. Ils ont leur fiche, leur métier, leur maison.
- Ils travaillent comme les autres et souffrent des mêmes crises. Une crise peut passer par l’un d’eux : le fondeur malade, l’imprimeur dont l’atelier brûle.
- Si une branche s’éteint, une autre prend la suite. Après des siècles, la lignée est large. Sa mort n’arrête pas la partie.
- Au plus tard à l’âge spatial, l’un d’eux peut préparer le bonus « Le tison ».

**À l’écran.**
- Tant que l’unité est la personne, chaque habitant est visible.
- Ensuite, la foule est un échantillon juste : si un métier occupe un tiers des gens, un tiers des silhouettes le fait. Les bilans comptent toujours toute la population.
- La lignée est toujours présente à l’écran quand elle est dehors.
- Le nombre de silhouettes se fixe par la mesure, à l’étape 4. La maquette n’a été construite que pour six habitants.

**Les besoins.** À l’unité famille ou quartier, la faim, le froid et la santé se calculent pour le groupe. Un manque touche d’abord les groupes les plus mal logés. Une mort reste celle d’une personne nommée, notée au journal.

**La Lune à six cents.** La vallée ne porte pas le projet seule. Dès l’âge industriel, la région apporte des matières et des bras par le commerce. La vallée fournit le lieu, l’énergie, l’ouvrage et l’équipage.

**À surveiller.** Le passage de la personne à la famille peut faire perdre l’attachement au camp. C’est le premier point à essayer en blocking.

---

## 14. Mode à deux

**Figé, nommé sans détail.** Le solo reste le jeu de base. Ce mode n’entre pas dans l’étape 3 comme livrable jouable, ni dans le code.

- Deux joueurs. Chacun fait évoluer son village.
- Une même carte, qui grandit avec les ères.
- Victoire d’exemple, alignée sur le solo : première colonie lunaire. En mode à deux, le premier qui la pose gagne.
- Interactions principales : échanges commerciaux, vagues d’émigration et d’immigration.
- Pas de règles, de diplomatie, de combat, ni de rythme dans cette rédaction.
- Le commerce entre joueurs n’arrive pas avant le commerce du jeu.

---

## 15. DA, caméra, UI, son

Résumé. Détail : [cadrage.md](../cadrage.md).

Vue de gestion 3/4. 3D colorée, simplifiée, Nintendo comme langage visuel seulement. UI 2D par-dessus le canvas. L’interface peut vieillir avec la civilisation. Son : vent, feu, travail, puis machines, puis signal. Un descendant du camp voit la première fusée.

---

## 16. Sources

Notes courtes. Une affirmation sans source attend.

- Néolithique européen : hache polie, poterie à la main, arc, chasse et cueillette en appoint, céréales et troupeau avec l’agriculture. [Neolithic Europe](https://en.wikipedia.org/wiki/Neolithic_Europe), [Ashmolean, Neolithic](https://britisharchaeology.ashmus.ox.ac.uk/collections/neolithic.html), [arcs de La Draga](https://digital.csic.es/handle/10261/122306).
- Chien : déjà en Europe avant l’agriculture, dont un chien d’environ 14 200 ans en Suisse. [Genomic history of early dogs in Europe](https://www.crick.ac.uk/research/publications/genomic-history-of-early-dogs-in-europe), [Botigué et al. 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5520058). La voie loup du jeu est un chemin local optionnel.
- Bétail : mouton et chèvre n’ont pas d’ancêtre sauvage en Europe ; ils arrivent avec les fermiers venus du Proche-Orient. Le porc se croise ensuite avec le sanglier local. [Dispersion du bétail](https://www.cambridge.org/core/books/human-dispersal-and-species-movement/out-of-the-fertile-crescent-the-dispersal-of-domestic-livestock-through-europe-and-africa/519E8E5F0EA170D42EFA8D335B44D002), [porc et Néolithique](https://pmc.ncbi.nlm.nih.gov/articles/PMC1976408).
- Céréales : venues du Proche-Orient avec les premiers fermiers. [Spread of farming into central Europe](https://www.cambridge.org/core/product/E4B612DF1E8CAE29218473816BEBD3F3/core-reader).
- Pois, lentilles et lin : cultivés avec le blé par les premiers fermiers d’Europe centrale, vers 5550–4900 av. J.-C. [Radiocarbon, Cambridge](https://cambridge.org/core/services/aop-cambridge-core/content/view/B6BB0FE44FD36876761CAC018E6496CB/S0033822224000845a.pdf/new-radiocarbon-dates-point-to-the-early-evolution-of-resilient-agriculture-among-central-europes-first-farmers.pdf).
- Avoine : mauvaise herbe des champs, puis culture qui compte surtout à l’âge du fer. La date de domestication est discutée. [Oxford Plants 400](https://herbaria.plants.ox.ac.uk/bol/plants400/Profiles/AB/Avena).
- Chou : origine probable en Méditerranée orientale. [Mabry et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8476135/). Les auteurs antiques ne parlent pas de chou pommé, et les mentions médiévales sont ambiguës. [Oxford Plants 400](https://herbaria.plants.ox.ac.uk/bol/plants400/profiles/AB/Brassicaoleracea). Le jeu le place au Moyen Âge.
- Tomate : première description en Europe en 1544, d’abord une curiosité. [PeerJ 2022](https://peerj.com/articles/12790). Sa place à table dès l’époque moderne est une avance du jeu.
- Maïs : arrivé par Colomb au sud, puis par des variétés d’Amérique du Nord, mieux adaptées au climat tempéré. [Rebourg et al. 2003](https://pubmed.ncbi.nlm.nih.gov/12647065/).
- Cuivre : Chalcolithique, avant le bronze répandu. [Balkan metallurgy](https://link.springer.com/article/10.1007/s10963-021-09155-7).
- Laine : les premiers moutons donnent surtout viande et lait ; la laine textile se généralise plus tard, autour du IVe–IIIe millénaire av. J.-C. [From fleece to thread](https://curis.ku.dk/ws/files/410174683/vi_as_caron_et_al_2024_from_fleece_to_thread_interdisciplinary_evidence_for_the_origins_of_sheep_wool.pdf).
- Cheval domestique moderne : expansion en Europe surtout à partir d’environ 2000 av. J.-C., donc dans l’âge des métaux, après l’ouverture au cuivre. [Librado et al., Nature 2021](https://www.nature.com/articles/s41586-021-04018-9).
- Poule : pas en Europe avant le Ier millénaire av. J.-C., âge du fer, souvent par contact méditerranéen. [Peterson et al., Antiquity](https://www.cambridge.org/core/journals/antiquity/article/redefining-the-timing-and-circumstances-of-the-chickens-introduction-to-europe-and-northwest-africa/0797DAA570D51D988B0514C37C2EC534).
- Chat domestique : Europe surtout à l’époque romaine, lié aux stocks de grain. [Antiquity, cat in Central Europe](https://www.cambridge.org/core/journals/antiquity/article/history-of-the-domestic-cat-in-central-europe/310159D75603E48DE19A357A65894AA0).
- Rat noir : vagues romaine puis médiévale, liées au commerce et aux stocks. [University of York](https://www.york.ac.uk/news-and-events/news/2022/research/black-rat-europe/).
- Peste : puces et poux humains expliquent mieux que le rat sept épidémies sur neuf dans un modèle ; ce résultat est discuté. [Dean et al., PNAS 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5819418), [critique](https://pmc.ncbi.nlm.nih.gov/articles/PMC6112721/). Le GDD refuse l’immunité par le chat.
- Commerce et maladies : les grandes routes marchandes portent la peste dans l’Europe préindustrielle. [Yue et al., Scientific Reports 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5636801). Le marchand malade de la cité antique étend ce lien à une époque plus ancienne : effet de jeu.
- Écriture en Europe tempérée : le gaulois s’écrit d’abord en lettres grecques, par contact avec Marseille, puis en lettres latines. Pas une invention locale du village. [Gaulish](https://en.wikipedia.org/wiki/Gaulish), [synthèse OpenEdition](https://books.openedition.org/pcjb/5365). Les premières inscriptions précèdent la conquête romaine ; le jeu les place à la cité antique.
- Moulin à eau : connu du monde romain, y compris en Gaule. [Barbegal](https://pmc.ncbi.nlm.nih.gov/articles/PMC7578838/), [Oxford Roman Economy Project](https://oxrep.classics.ox.ac.uk/databases/). Le moulin d’ouverture du Moyen Âge est le premier de cette vallée.
- Imprimerie : bible de Gutenberg, Mayence, vers 1455. [Library of Congress](https://blogs.loc.gov/international-collections/2023/10/man-behind-the-bible-johannes-gutenbergs-life-of-adventure-and-art-loclr-blogint/). Ouverture de l’époque moderne du jeu.
- Cloche : souvent coulée sur place au Moyen Âge, dans une fosse, par un fondeur itinérant. [Fosse de Chalbury](https://heritage.dorsetcouncil.gov.uk/Monument/MDO5426), [Bellfounding](https://en.wikipedia.org/wiki/Bellfounding).
- Registre du ciel : Louis Morin relève le temps chaque jour à Paris, de 1665 à 1713. [Pliemon et al., Climate of the Past 2022](https://cp.copernicus.org/articles/18/1685/2022/). La prévision tirée du registre est un effet de jeu.
- Eau filtrée : filtre à sable à Londres en 1829. [Institution of Civil Engineers](https://www.ice.org.uk/what-is-civil-engineering/infrastructure-projects/london-s-water-supply-and-the-introduction-of-sand-filtration). Le retour des poissons est attesté dans la Tamise, déclarée morte en 1957, mais au XXe siècle. [Retour de la Tamise](https://www.downtoearth.org.in/water/from-biologically-dead-to-chart-toppingly-clean-how-the-thames-made-an-extraordinary-recovery-over-60-years-82503). Le jeu l’avance à l’âge industriel.
- Église : dans les campagnes de Gaule, les tombes se regroupent lentement autour des églises au haut Moyen Âge. [Étude, École française de Rome](https://books.openedition.org/efr/55550), [Schneider, églises rurales de Gaule](https://halshs.archives-ouvertes.fr/halshs-01097746v1/file/Schneider2014EgliseRurGaule.pdf). Les premières églises rurales datent du Ve au VIIIe siècle ; le jeu les place au Moyen Âge.
- Fumées du métal : à Faynan, en Jordanie, des os surtout d’époque romaine portent autant de cuivre et de plomb que ceux d’ouvriers exposés aujourd’hui. [Grattan et al.](https://cambridge.org/core/journals/mineralogical-magazine/article/abs/analyses-of-patterns-of-copper-and-lead-mineralization-in-human-skeletons-excavated-from-an-ancient-mining-and-smelting-centre-in-the-jordanian-desert-a-reconnaissance-study/3187CBAAECF7A09F4271C4FF5484410B). Pour l’âge du bronze, l’effet est plausible, pas démontré.
- Berge nue et crue : sans arbres, la berge perd ses racines, l’eau court plus vite et creuse. [National Academies](https://www.nationalacademies.org/read/10327/chapter/5), [Micheli et al. 2004](https://humanecology.ucdavis.edu/sites/g/files/dgvnsk161/files/inline-files/03%20Micheli%20et%20al%20final%202004.pdf). L’érosion est bien établie ; l’effet sur la hauteur de crue varie selon les lieux.
- Chien et troupeau : les chiens grandissent avec les déplacements de troupeaux, aux âges du bronze et du fer. Indice indirect. [UC Santa Barbara](https://news.ucsb.edu/2022/020626/bigger-good-boy).
- Drainage et fièvre : en Grande-Bretagne, au moins 20 % du recul du paludisme au XIXe siècle vient des marais asséchés et du bétail plus nombreux. [Étude](https://pmc.ncbi.nlm.nih.gov/articles/PMC188345).
- Sol et rendement : les premiers fermiers d’Europe fument déjà leurs champs. [Bogaard et al. 2013](https://nora.nerc.ac.uk/id/eprint/506010/). Au Moyen Âge, l’assolement en trois champs laisse reposer un champ sur trois. [Three-field system](https://en.wikipedia.org/wiki/Three-field_system). Au village, la jachère est une avance du jeu.
- Cimetière et santé : les cimetières quittent les villes au XIXe siècle pour raison de santé, mais peu de pollutions sont prouvées. [Note OMS](https://www.naccho.org/uploads/blog/nacchoessentials/WHO-Cemetery-Study.pdf). Effet de jeu, à garder léger.

---

## 17. Figé et propositions

**Figé.** Crises de survie, puis de santé et de prospérité, puis d’environnement, une crise majeure par ère avec ses deux options, affectation par personne puis famille puis quartier, lignée suivie par son nom, couple de départ, maquette néolithique, neuf ères, paliers de départ, arbre par le travail, anachronies interdites jusqu’à l’époque moderne comprise, uchronie possible dès l’âge industriel, quatre voies vers la Lune (vapeur, pétrole, plasma, atome), achievement protecteur de la nature à deux rangs, Europe tempérée, dizaine d’heures, années compressées, saut de plusieurs générations à chaque passage d’ère, premier printemps qui continue, naissances et accueil, commerce et écriture par contact à la cité, domestication optionnelle en bonus d’ère, bonus des quatre dernières ères (cloche, registre du ciel, rivière vivante, tison), spirituel progressif, bien-être au Moyen Âge, menaces hors guerre, institutions par lieux et événements, chat sans immunité, colonie lunaire, mode à deux nommé sans détail, nœuds de l’arbre, modalités du saut de générations, étapes et effets du bonus de domestication, voie loup, la Combe et l’origine d’Awa et Tor, troc puis monnaie, santé complète, crises plus courtes, vallée tirée d’une graine avec ses quatre règles, potager et cultures par ère.

**À trancher en jouant.** Chiffres de la santé et des maladies, tolérance du registre du ciel, paliers et durées, équilibre des quatre voies, écart permis entre deux vallées, rendements du potager.

---

## 18. Annexe

[Assets et systèmes nécessaires](annexe-assets-systemes.md) : tout ce que le jeu demande, ère par ère, et ce que la maquette contient déjà.

---

## 19. Hors GDD

Blocking, assets finaux, équilibrage fin, code, règles du mode à deux.
