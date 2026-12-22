# TZK Backend

Change les armes, le bloom, les impulsions et plein d'autres choses sur les anciennes saisons de Fortnite, avec [Reboot Launcher](https://github.com/Auties00/Reboot-Launcher) (Project Reboot).

![Les réglages rapides de TZK Backend](docs/rapide.png)

## Installer

1. Installe [Reboot Launcher](https://github.com/Auties00/Reboot-Launcher/releases) si tu ne l'as pas.
2. Dans la [dernière version](../../releases/latest), télécharge **TZK-Backend-Setup** (pas « Source code »). Fais clic droit sur le .zip, puis **Extraire tout**, et ouvre le setup.
3. Si Windows affiche « Windows a protégé votre ordinateur », c'est parce que le setup n'est pas signé (la signature est payante). Clique sur **Informations complémentaires**, puis **Exécuter quand même**.

Tu n'as rien d'autre à installer. TZK Backend règle Reboot Launcher tout seul.

## Utiliser

1. Ouvre **TZK Backend** et choisis tes réglages. Ils sont enregistrés automatiquement.
2. Clique sur **Ouvrir Reboot Launcher** et lance ta version de Fortnite.
3. Laisse TZK Backend ouvert pendant que tu joues. Son icône est près de l'horloge.

Après un changement, ferme Fortnite **et** le serveur (Host) de Reboot, puis relance les deux : le jeu ne lit les réglages qu'au démarrage.

## Ce que tu peux changer

| Page | Réglages |
|---|---|
| **Rapide** | Tir droit, sans recul, rechargement express et gros chargeur, pour toute une catégorie d'armes |
| **Armes** | 43 armes, par rareté : dégâts, tir à la tête, dégâts aux constructions, rechargement, chargeur, cadence, balles par tir, bloom, recul, temps de visée, projection, portée |
| **Mouvement** | Pistolet à silex, grenades à impulsion et à onde de choc, grappin de Jules, pads, rebondisseurs, coussin gonflable, failles, vitesse du planeur |
| **Objets** | Munitions, matériaux, potions, bandages, bombe Boogie |
| **Monde** | Tempête, double pompe, niveau de l'eau (saison 13), véhicules |
| **Kit trickshot** | Une commande à coller en jeu qui donne armes, grappin infini, pads, speed boosts, forteresse, glace, failles, munitions et matériaux |
| **Lignes perso** | N'importe quelle ligne `CurveTable` ou `DataTable`, ou un fichier `.ini` |
| **Préréglages** | Plusieurs configurations, à partager dans un fichier |

Un réglage ne fait rien si l'arme ou l'objet n'existe pas dans ta version de Fortnite. Les armes marquées « à tester » ont un nom de ligne qui n'est pas encore confirmé.

## Le kit trickshot

![La page Kit trickshot](docs/kit.png)

1. Dans la page **Kit trickshot**, choisis tes objets et clique sur **Copier la commande**.
2. En jeu, une fois au sol, appuie sur **F8**, fais **Ctrl + V**, puis **Entrée**.

Les 5 premiers objets vont dans ton inventaire, les autres sont posés à tes pieds. La commande marche sur ton propre serveur (Host). Les noms des objets sont ceux de la version 10.40.

## Un problème ?

- **« Une autre backend est déjà ouverte »** : ferme l'autre programme, par exemple Atlas Backend.
- **« Ferme Reboot Launcher une seconde »** : ferme-le, attends que Reboot passe au vert, puis rouvre-le.
- **Rien ne change en jeu** : vérifie que TZK Backend affiche « Fortnite a reçu tes réglages », puis relance Fortnite et le serveur (Host).
- **Autre chose** : le fichier `%APPDATA%\TZK Backend\journal.txt` explique ce qui s'est passé.

Pour que Reboot retrouve sa propre backend, désinstalle TZK Backend, ou va dans **À propos et crédits**, puis **Rendre sa backend à Reboot**.

## Code source

```
npm install
npm start          # lance l'appli
npm test           # lance les tests
node outils/construire.js chemin/vers/node.exe   # fabrique le setup
```

## Licence et crédits

Logiciel libre sous licence [GPL-3.0](LICENSE), construit à partir de [LawinServer](https://github.com/Lawin0129/LawinServer), de Lawin. Le détail est dans [LICENCES.md](LICENCES.md).

Ce projet n'est lié ni à Epic Games, ni à Project Reboot, ni à ATLAS.
