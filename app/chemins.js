// Emplacements des fichiers.
// Le programme (lecture seule) et les donnees du joueur (reglages, casier, parametres) sont separes :
// une mise a jour de TZK Backend n'efface donc jamais les reglages.
const fs = require("fs");
const os = require("os");
const path = require("path");

const PROGRAMME = path.join(__dirname, "..");
const BACKEND = path.join(PROGRAMME, "backend");
const INTERFACE = path.join(PROGRAMME, "interface");
const DONNEES = process.env.TZK_DONNEES || path.join(process.env.APPDATA || path.join(os.homedir(), ".config"), "TZK Backend");

const PROFILS = path.join(DONNEES, "profiles");
const CONFIG = path.join(DONNEES, "config.ini");
// Fichiers que la backend modifie pendant le jeu.
const ETATS = [["", "friendslist.json"], ["", "friendslist2.json"], ["", "privacy.json"], ["Athena", "SeasonData.json"]];

function copierSiAbsent(source, cible) {
    if (!fs.existsSync(cible)) fs.copyFileSync(source, cible);
}

// A appeler avant de charger la backend.
function preparer() {
    for (const dossier of [DONNEES, PROFILS, path.join(DONNEES, "ClientSettings"), path.join(DONNEES, "prereglages")]) {
        fs.mkdirSync(dossier, { recursive: true });
    }
    for (const fichier of fs.readdirSync(path.join(BACKEND, "profiles"))) {
        copierSiAbsent(path.join(BACKEND, "profiles", fichier), path.join(PROFILS, fichier));
    }
    copierSiAbsent(path.join(BACKEND, "Config", "config.ini"), CONFIG);
    for (const [source, nom] of ETATS) copierSiAbsent(path.join(BACKEND, "responses", source, nom), path.join(DONNEES, nom));
}

// Ecrit dans un fichier temporaire puis le renomme : jamais de fichier a moitie ecrit.
function ecrire(fichier, contenu) {
    const temporaire = `${fichier}.${process.pid}.tmp`;
    fs.writeFileSync(temporaire, contenu);
    fs.renameSync(temporaire, fichier);
}

module.exports = {
    PROGRAMME, BACKEND, INTERFACE, DONNEES, PROFILS, CONFIG,
    CACHE: path.join(DONNEES, "cache"),
    PARAMETRES_JEU: path.join(DONNEES, "ClientSettings"),
    REGLAGES: path.join(DONNEES, "reglages.json"),
    PREREGLAGES: path.join(DONNEES, "prereglages"),
    FENETRE: path.join(DONNEES, "fenetre"),
    JOURNAL: path.join(DONNEES, "journal.txt"),
    // basename : un nom de profil recu du jeu ne peut pas sortir du dossier.
    profil: (nom) => path.join(PROFILS, path.basename(nom)),
    etat: (nom) => path.join(DONNEES, nom),
    preparer, ecrire
};
