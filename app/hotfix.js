// Transforme les reglages en lignes que Fortnite applique a son demarrage ("hotfix").
// Le joueur ET le serveur de jeu lances par Reboot telechargent ces lignes.
const { ARMES, FAMILLES, LIGNES_EN_PLUS, RAPIDES } = require("./catalogue");
const reglages = require("./reglages");

const ligneArme = (arme, rarete) => `${arme.ligne}_${rarete}_Ore_T03`;

function lignesDeFamille(famille) {
    const lignes = famille.armes.flatMap((arme) => arme.raretes.map((rarete) => ligneArme(arme, rarete)));
    return [...new Set([...lignes, ...(LIGNES_EN_PLUS[famille.id] || [])])];
}

// Du plus general au plus precis : une valeur plus precise remplace la precedente.
function lignes(choix = reglages.lire()) {
    const resultat = new Map();
    if (!choix.actif) return [];
    const ajouter = (sorte, table, ligne, colonne, valeur) =>
        resultat.set(`${sorte}|${table}|${ligne}|${colonne}`, `+${sorte}=${table};RowUpdate;${ligne};${colonne};${valeur}`);

    for (const [id, valeur] of Object.entries(choix.jeu)) {
        const reglage = reglages.REGLAGES.get(id);
        const envoyee = reglage.type === "bascule" ? reglage.valeur : valeur;
        for (const cle of reglage.cles) {
            for (const point of reglage.points || [0]) ajouter("CurveTable", reglage.table, cle, point, envoyee);
        }
    }

    for (const rapide of RAPIDES) {
        for (const famille of FAMILLES) {
            const valeur = choix.rapides[rapide.id]?.[famille.id];
            if (valeur === undefined) continue;
            for (const ligne of lignesDeFamille(famille)) {
                for (const colonne of rapide.colonnes) ajouter("DataTable", ARMES, ligne, colonne, valeur);
            }
        }
    }

    for (const [id, parRarete] of Object.entries(choix.armes)) {
        const arme = reglages.LISTE_ARMES.get(id);
        for (const portee of ["toutes", ...arme.raretes]) {
            for (const [champ, valeur] of Object.entries(parRarete[portee] || {})) {
                for (const rarete of portee === "toutes" ? arme.raretes : [portee]) {
                    for (const colonne of reglages.LISTE_CHAMPS.get(champ).colonnes) {
                        ajouter("DataTable", ARMES, ligneArme(arme, rarete), colonne, valeur);
                    }
                }
            }
        }
    }

    for (const ligne of choix.perso.split("\n").filter(Boolean)) {
        const [, sorte, table, nom, colonne, valeur] = reglages.LIGNE_PERSO.exec(ligne);
        ajouter(sorte, table, nom, colonne, valeur);
    }
    return [...resultat.values()];
}

// Les seules lignes de gameplay, sans le reste du fichier.
function sectionJeu(choix) {
    const contenu = lignes(choix);
    return contenu.length ? `[AssetHotfix]\n${contenu.join("\n")}\n` : "";
}

function sectionMoteur(choix = reglages.lire()) {
    if (!choix.actif) return "";
    const commandes = Object.keys(choix.jeu).map((id) => reglages.REGLAGES.get(id).moteur).filter(Boolean);
    return commandes.length ? `\n[ConsoleVariables]\n${commandes.join("\n")}\n` : "";
}

// Evenements du calendrier (niveau de l'eau de la saison 13).
function evenements(saison, choix = reglages.lire()) {
    if (choix.actif && saison === 13 && choix.jeu.eau !== undefined) return [`WL${choix.jeu.eau}`];
    return [];
}

// Identifie l'etat envoye au jeu : sert a savoir si Fortnite a recu les derniers reglages.
const signature = (choix = reglages.lire()) =>
    reglages.empreinte(sectionJeu(choix) + sectionMoteur(choix) + evenements(13, choix).join());

// Dernier telechargement par le jeu.
let dernierEnvoi = null;
function noterEnvoi(version) {
    dernierEnvoi = { quand: Date.now(), version, signature: signature() };
}

module.exports = { lignes, sectionJeu, sectionMoteur, evenements, signature, noterEnvoi, dernierEnvoi: () => dernierEnvoi };
