# Gouffre et Baffe

Jeu de rôle et de plateau en navigateur (PC et smartphone), façon donjon vu de dessus.

## Mettre en ligne sur GitHub Pages
1. Déposez tout le contenu de ce dossier à la racine d'un dépôt GitHub (index.html, jeu.html, tutoriel.html, wiki.html, pages.css, gen.js, rules.js, dossier assets).
2. Dans le dépôt : Settings → Pages → Source « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. La page est servie à l'adresse `https://<votre-compte>.github.io/<dépôt>/`.

## Jouer à plusieurs
- **Serveur (recommandé en 4G/5G)** : déployez le dossier `server/` sur Render (voir `server/README.md`), puis collez son adresse dans « Adresse du serveur ». Le DJ automatique tourne sur le serveur.
- **Navigateur du créateur** : le créateur héberge depuis sa page (MJ humain ou MJ auto) ; les navigateurs se connectent entre eux grâce à PeerJS.

On clique sur « Créer et héberger », puis on donne le numéro de DJ et le code d'accès aux joueurs.

## Fichiers
- `index.html` : la page et le moteur de jeu
- `gen.js` : génération du donjon (graine)
- `rules.js` : races, caractéristiques, compétences, objets, créatures, portraits
- `assets/img` : illustrations (384 × 576), `assets/tok` : jetons du plateau (96 px)
