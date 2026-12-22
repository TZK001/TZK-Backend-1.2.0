# Licences et crédits

TZK Backend est un logiciel libre sous licence GNU GPL version 3 (voir `LICENSE`).

| Élément | Auteur | Licence |
|---|---|---|
| Backend du jeu, dossier `backend/` : [LawinServer](https://github.com/Lawin0129/LawinServer), modifié | Lawin | GPL-3.0 |
| Noms de certaines lignes et colonnes : [LawinServer-V3](https://github.com/Ralzify/LawinServer-V3) et FortBackend | Ralzify, Project FortBackend | GPL-3.0 |
| Moteur `node.exe` : [Node.js](https://nodejs.org), non modifié | OpenJS Foundation | MIT et autres |
| Police [Barlow](https://github.com/jpt/barlow) | Jeremy Tribby | SIL Open Font License 1.1 |
| Bibliothèques du dossier `node_modules/` | voir chaque dossier | MIT, ISC, BSD |

## Ce qui a été modifié dans LawinServer (décembre 2026)

- Démarre depuis TZK Backend et n'écoute que ce PC (`127.0.0.1`).
- Ajoute les réglages du joueur aux fichiers `DefaultGame.ini` et `DefaultEngine.ini` envoyés au jeu, y compris pour les versions 9.40 à 10.40.
- Range les profils et les paramètres du joueur dans `%APPDATA%\TZK Backend`.
- Lit dans Reboot Launcher l'adresse du serveur de jeu à rejoindre.
- Utilise un autre port pour le matchmaker si le port 80 est pris.
- Remplace les noms, les textes et les images affichés en jeu.

Fortnite appartient à Epic Games. Ce projet n'est lié ni à Epic Games, ni à Project Reboot, ni à ATLAS.
