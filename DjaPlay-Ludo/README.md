# DjaPlay — Ludo classique

Application web autonome de Ludo à quatre joueurs, pensée pour une partie locale sur le même écran. Le plateau reprend la disposition traditionnelle en cases, avec quatre bases de quatre pions, un parcours de 52 cases, les quatre couloirs d’arrivée et le centre.

## Lancer le jeu

Ouvrir `index.html` dans un navigateur récent. Aucune installation ni dépendance n’est requise. Les polices web sont facultatives ; le jeu reste utilisable avec les polices système si l’accès Internet est coupé.

## Jouer

1. Cliquer sur **Lancer le dé**.
2. Si un pion peut bouger, il clignote sur le plateau : le sélectionner.
3. Passer l’appareil au joueur suivant quand le tour change.
4. **Nouvelle partie** remet les 16 pions dans leurs bases.

## Règles implémentées

- Un 6 est nécessaire pour sortir un pion. Le pion sort sur la case de départ de sa couleur.
- Un 6 donne un lancer supplémentaire ; trois 6 consécutifs annulent le troisième lancer et le tour.
- Les pions avancent dans le sens du parcours. Un résultat supérieur au nombre de cases restant avant le centre ne permet pas ce déplacement.
- Un pion adverse est renvoyé à sa base si on l’atteint sur une case non protégée. Une capture donne un lancer supplémentaire.
- Huit cases du parcours sont protégées et empêchent les captures.
- Les quatre pions doivent atteindre le centre avec le compte exact pour gagner.
- Les joueurs sont Rouge (haut gauche), Bleu (haut droite), Jaune (bas droite), Vert (bas gauche), dans cet ordre.

Les règles peuvent varier selon les familles et les régions. Cette version fixe une variante simple et explicite pour le prototype ; aucune mise d’argent, aucun compte et aucune connexion en ligne ne sont intégrés.

## Fichiers

- `index.html` : structure de la page.
- `styles.css` : interface responsive et dessin du plateau.
- `engine.js` : parcours et règles du jeu, également testables sous Node.js.
- `game.js` : rendu SVG et interactions.
- `tests/engine.test.js` : vérifications des règles principales.

## Vérifier les règles

Avec Node.js installé, depuis ce dossier :

```sh
node --test tests/engine.test.js
```

## Limites du prototype

Partie locale uniquement, un seul appareil partagé entre les joueurs. Le lancer de dé est généré dans le navigateur et n’est pas contrôlé par un serveur. Il s’agit d’un prototype gratuit sans portefeuille, mises, sons enregistrés ni fonctionnalité réseau.