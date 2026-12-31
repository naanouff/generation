/**
 * Le vocabulaire du néolithique. Une ligne par mot : le mot, puis ce qu’il veut dire en français.
 * Le premier sens sert de traduction. Une ligne peut porter plusieurs sens proches.
 * Un mot finit toujours par une voyelle : `-n` au bout veut dire « plusieurs ».
 */
export const NOUNS = `
# Le feu et le bois
pauma     feu, foyer
tukali    tison
tukaro    braise, charbon
paula     flamme
sumo      fumée
sela      cendre
karu      bois, bûche
karti     branche, bâton
karna     arbre
karnako   forêt
lisa      feuille
urka      racine
sila      herbe
milu      fleur
pina      graine, semence
tisa      blé, céréale
ralka     champ

# La terre et l’eau
rama      terre, sol
kora      pierre, caillou, roche, rocher
kirta     silex
orko      montagne
orpa      colline, crête
walo      vallée
korlu     grotte
tara      chemin, sentier, piste, route, voyage
lako      lieu, endroit, place
nalu      eau
nalora    rivière, fleuve
narka     torrent, ruisseau
nalopa    lac, mer
nalki     source, puits
taru      trace

# Le ciel et le temps
ela       ciel
arsa      soleil
mena      lune
tilki     étoile
wuso      vent, souffle
nipa      pluie
sunu      neige
kilsa     glace, gel
worka     orage, tempête
numo      nuage, brume
lansa     lumière
unra      ombre
ora       jour, journée
noku      nuit
oralu     matin, aube
ormu      soir
tuna      an, année
sarno     saison
surko     hiver
milsa     printemps
salma     été
rulka     automne
tena      temps, moment
kiru      froid
pasa      chaleur

# Les gens
arko      homme
amila     femme
timo      enfant
mimo      bébé
tima      fille
timaro    garçon, fils
tapa      père, papa
mama      mère, maman
raku      frère
rasi      sœur
loma      ami, amie
lomaru    voisin
olka      étranger, inconnu, voyageur
wari      gens, peuple, tribu, clan, groupe
wamila    famille
tanko     ancien, vieillard
karko     chef
nami      nom

# Le corps
manta     corps
kapa      tête
kapila    visage
miro      œil
nasu      nez
mopa      bouche
tanti     dent
mola      parole, langue, mot
molana    histoire, conte
orla      oreille
kama      main
raki      bras
tarpi     jambe
pota      pied
tosa      dos
wenta     ventre
kuma      cœur
runa      sang
karsi     os
pelu      peau, fourrure
silki     cheveu
rupa      barbe

# Le camp et les outils
uma       hutte, abri, maison, toit, cabane
umara     camp, village
turna     porte
lipo      lit
taka      hache
kiri      couteau, lame
lanka     lance
arpi      arc
tisi      flèche
kanu      outil
pali      panier
kupa      pot, poterie, bol
rila      corde, lien
rilana    filet
woka      pirogue, bateau
wela      vêtement, tenue, manteau
pelka     cuir
ramuno    tombe

# Manger
nama      nourriture, repas
ranka     viande
silpu     poisson
tunpa     pain, galette
malo      fruit, baie
mela      miel
lato      lait
salko     sel
pumo      champignon
noka      noix, noisette
owa       œuf

# Les bêtes
wurna     animal, bête, gibier
arta      cerf
ulko      loup
warpu     chien
orsu      ours
runko     sanglier
wipi      oiseau
tipa      lapin, lièvre
melka     mouton, chèvre
muru      vache, aurochs, bœuf
murusa    troupeau
sisa      serpent
simi      abeille

# Ce qu’on ne touche pas
wina      vie
muna      mort
ama       faim
ansa      soif
pawu      peur, danger
lila      joie
lilana    fête
tolo      douleur, mal
tolka     maladie
soma      rêve
sopi      sommeil
orpi      travail
turka     force
sako      chose
lalu      chant, chanson
anu       esprit, dieu
warko     guerre
pala      paix
tonu      cadeau, don
nesu      besoin
manu      aide
alka      début
pinsa     fin
olmi      savoir
`;

export const VERBS = `
# Aller et venir
iwo       aller
awi       venir
sora      partir, quitter
wira      revenir, rentrer, retourner, arriver
tewa      rester, demeurer
tolma     arrêter
tami      marcher
wako      courir
tarso     traverser, passer
orki      monter, grimper
noro      descendre
nalpi     nager
silo      suivre
walti     attendre

# Vivre
eku       exister
keta      avoir, posséder
wini      vivre, habiter
winka     survivre
muna      mourir
munka     tuer
nasi      naître
karo      grandir, pousser
sopi      dormir
sopu      reposer
ura       réveiller
elu       lever
seni      asseoir
tunpu     tomber
namu      manger
naki      boire
nuso      sentir
kika      rire
lula      pleurer
lalu      chanter
lanta     danser
liki      jouer

# Travailler
orpi      travailler
kani      faire, fabriquer, créer
umapi     construire, bâtir
taki      couper, tailler, abattre
karta     casser, briser
urpa      creuser
lira      cueillir, ramasser, récolter
pinka     planter, semer
ulka      chasser
silka     pêcher
pasi      cuire, cuisiner
pasu      chauffer, réchauffer
pauki     allumer
paura     brûler
wusi      souffler
seku      éteindre
nalsi     laver, nettoyer
tupa      porter, transporter
ruka      tirer
pona      mettre, poser, placer
opa       ouvrir
kolpa     fermer
alka      commencer
pinsa     finir, terminer
wirna     changer, devenir
tilo      compter

# Avec les autres
tona      donner, offrir
kapi      prendre, attraper
tani      tenir, garder
tari      partager
tonki     échanger, troquer
manu      aider
lomi      accueillir
tanka     protéger, sauver
salwa     soigner, guérir
tarka     battre, frapper, combattre, lutter
ersa      chercher
rowa      trouver
olsa      perdre
unki      cacher
tosi      toucher
lamo      aimer

# Voir, dire, penser
mira      voir
miru      regarder
mirta     montrer
orli      entendre, écouter
tika      dire, raconter
moli      parler
kali      appeler, crier
rimo      répondre
karsu     demander
sapi      savoir, connaître
olma      comprendre
olmi      apprendre
mensa     penser, croire
nomi      souvenir
lupa      oublier
wolu      vouloir
poti      pouvoir
turi      devoir, falloir
pawi      craindre
nesu      manquer
nipa      pleuvoir
sunu      neiger
kilsa     geler
`;

export const ADJECTIVES = `
mara      grand, gros, large
miki      petit
lana      bon
nuka      mauvais, méchant
mila      beau, joli
turka     fort, solide
lemi      faible, fragile
pasa      chaud
kiru      froid
sarka     sec
nalsa     mouillé, humide
tanko     vieux, ancien, âgé
timu      jeune
nowa      nouveau, neuf
olta      autre
sami      même, pareil
unsu      seul
muna      mort
wina      vivant
tolka     malade
tolsi     blessé
lasu      fatigué, las, épuisé
lila      content, heureux, joyeux
lulo      triste
pula      plein
wanu      vide
kunpo     lourd
wipo      léger
lonka     long
korti     court
elo       haut
noru      bas
unpo      profond
norka     noir, sombre
sunwa     blanc
ruma      rouge
silwa     vert
elwa      bleu
tilwa     jaune
wasi      rapide
lemo      lent
korna     dur, difficile
mali      doux, facile
tewi      prêt
sani      vrai, sûr
nasa      faux
alki      premier
pinso     dernier
pawu      dangereux
omi       tout, chaque
sulo      plusieurs, quelque
`;

/** Les mots qui ne changent jamais. */
export const OTHERS = `
# Où et quand
ino       ici
ano       là, là-bas
wara      loin
nosi      près, proche
nuta      maintenant
orako     aujourd'hui
orata     hier
oraso     demain
semi      toujours
wiri      encore
rulo      ensemble

# Combien
to        deux
tiri      trois
kuta      quatre
kama      cinq
kamu      six
siwa      sept
owi       huit
nilo      neuf
kaman     dix
murto     cent
mura      très, beaucoup, tant
miko      peu
murka     trop
marka     plus
lenko     moins
uli       aussi

# Comment
lana      bien
nuka      mal
wasi      vite, rapidement
lemo      lentement, doucement
polu      peut-être
samo      comme

# Relier
i         dans, en, à
eli       sur
noru      sous
lo        avec
nelo      sans
pe        pour
tarko     contre
wi        vers, jusque
enti      entre
alta      avant
posa      après
tene      pendant, depuis
tosu      derrière
kapo      devant
umi       chez
po        par
e         et
o         ou
nu        mais
se        si
pero      car, parce-que
la        donc, alors, puis, ensuite

# Demander et répondre
ki        qui
kara      quoi, quel
olo       où
tenka     quand, lorsque
maro      comment
karapo    pourquoi
tilka     combien
ila       oui
manuka    merci
orala     bonjour, salut
soralu    adieu, au-revoir
`;

/** Les petits mots de la grammaire. */
export const GRAMMAR = {
  /** Devant le verbe : ne… pas. Seul : non. */
  not: 'ma',
  /** Devant le verbe : c’est passé. */
  past: 'ta',
  /** Devant le verbe : cela viendra. */
  future: 'so',
  /** Au bout d’une question qui n’a pas d’autre mot pour demander. */
  question: 'ka',
  /** Entre une chose et celle à qui elle tient. */
  of: 'na',
  /** Ce qui relie une phrase à une autre : que, qui. */
  that: 'ke',
  this: 'ko',
  me: 'mi',
  you: 'ti',
  one: 'sa',
  /** Au bout d’un nom ou d’une personne : plusieurs. */
  many: 'n',
} as const;

/** Ces noms traversent toutes les ères, sans changer. */
export const NAMES: readonly string[] = ['Awa', 'Tor'];
