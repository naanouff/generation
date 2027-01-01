# Version et diffusion

## Version et build

Le jeu affiche une ligne comme `Version 0.4.0 · build 225.a68b959`, sur l’écran de chargement et en bas des réglages.

- **Version** : le champ `version` de `package.json`, changé à la main. Le deuxième nombre suit l’étape de la feuille de route : `0.4` pour l’étape 4. Le troisième compte les correctifs diffusés.
- **Build** : le nombre de commits, puis l’identifiant du commit. Il se calcule à la compilation, dans `vite.config.ts`. Un `+` final signale des changements non commités : le commit seul ne redonne pas ce build.

## Diffuser sur Vercel

Adresse publique : <https://tison-indol.vercel.app>.

Le jeu est un site statique, projet `tison`. La compilation se fait sur la machine de l’auteur, qui a tout l’historique git : Vercel ne le récupère pas en entier, et le numéro de build serait faux. Pour la même raison, `vercel.json` coupe les déploiements automatiques à chaque push.

La compilation doit se faire là où sont les bruits de la banque (`public/sounds/banque-*`, hors du dépôt). S’il en manque, elle le signale et le jeu sera en partie muet.

Une fois tout commité :

```powershell
npx vercel pull --yes --environment production
npx vercel build --prod
npx vercel deploy --prebuilt --prod
```

Le dossier `.vercel/` relie la copie locale au projet. Il n’est pas versionné ; `npx vercel link` le recrée.

Il faut un navigateur avec WebGPU. Sans lui, la page affiche un message à la place du jeu.
