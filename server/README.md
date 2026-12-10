# Gouffre et Baffe — serveur de jeu

Ce serveur fait tourner la partie : le DJ automatique, les règles et l'état du donjon. Les joueurs n'envoient que leurs actions et reçoivent seulement ce qui a changé. Le téléphone de celui qui crée la partie n'a donc plus rien à héberger.

- Aucun module à installer : Node 20 ou plus suffit.
- `engine.js`, `gen.js` et `rules.js` sont générés par `build.py`, à partir de la page du jeu. Ne les modifie pas à la main.

## Mise en ligne sur Render (gratuit)

1. Sur render.com, choisis **New → Web Service** et relie le dépôt GitHub du jeu.
2. Renseigne les champs suivants :
   - **Root Directory** : `server` ;
   - **Runtime** : Node ;
   - **Build Command** : `npm install` (il n'y a rien à installer) ;
   - **Start Command** : `node server.js` ;
   - **Instance Type** : Free.
3. Une fois le service créé, copie son adresse (par exemple `https://gouffre-et-baffe.onrender.com`). Dans le jeu, colle-la dans le champ « Adresse du serveur ».

## Sauvegarde dans un dépôt GitHub privé (facultatif, conseillé)

Sur l'offre gratuite de Render, le serveur s'endort au bout de 15 minutes sans joueur, et sa mémoire est alors effacée. Avec la sauvegarde, il recharge la partie quand un joueur revient avec le même n° de DJ et le même code.

1. Crée un dépôt **privé** vide, par exemple `chasm-and-slap-saves`, avec un fichier README pour que la branche `main` existe.
2. Crée un jeton dans GitHub : **Settings → Developer settings → Personal access tokens → Fine-grained tokens**. Ne donne accès qu'à ce dépôt, avec la permission **Contents : Read and write**.
3. Dans Render, ajoute ces trois variables dans **Environment** :
   - `GH_TOKEN` : le jeton ;
   - `GH_REPO` : `ton-compte/chasm-and-slap-saves` ;
   - `GH_BRANCH` : `main` (facultatif).

Le serveur sauvegarde chaque partie active une fois par minute, dans `saves/<dj>-<code>.json`. Il sauvegarde aussi avant de s'arrêter.

## Pages utiles

- `/` : état du serveur (nombre de tables, sauvegarde active ou non).
- `/ping` : réveil rapide. Le jeu l'appelle tout seul avant de se connecter.
