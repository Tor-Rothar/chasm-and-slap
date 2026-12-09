# Gouffre et Baffe

Jeu de rôle et de plateau en navigateur (PC et smartphone), façon donjon vu de dessus.

## Mettre en ligne sur GitHub Pages
1. Déposez tout le contenu de ce dossier à la racine d'un dépôt GitHub (index.html, gen.js, rules.js, dossier assets).
2. Dans le dépôt : Settings → Pages → Source « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. La page est servie à l'adresse `https://<votre-compte>.github.io/<dépôt>/`.

## Jouer à plusieurs
Le MJ clique sur « Créer et héberger », puis donne son numéro de DJ et son code d'accès aux joueurs.
Hors de claude.ai, les navigateurs se connectent entre eux en WebRTC grâce à PeerJS (service public gratuit de mise en relation).

## Fichiers
- `index.html` : la page et le moteur de jeu
- `gen.js` : génération du donjon (graine)
- `rules.js` : races, caractéristiques, compétences, objets, créatures, portraits
- `assets/img` : illustrations (384 × 576), `assets/tok` : jetons du plateau (96 px)
