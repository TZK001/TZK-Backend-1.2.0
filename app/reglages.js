// Lecture, verification et enregistrement des reglages du joueur.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const chemins = require("./chemins");
const { SECTIONS, FAMILLES, CHAMPS, RAPIDES } = require("./catalogue");
const kit = require("./kit");

const REGLAGES = new Map(SECTIONS.flatMap((s) => s.groupes.flatMap((g) => g.reglages.map((r) => [r.id, r]))));
const LISTE_CHAMPS = new Map(CHAMPS.flatMap((g) => g.champs.map((c) => [c.id, c])));
const LISTE_ARMES = new Map(FAMILLES.flatMap((f) => f.armes.map((a) => [a.id, a])));
const LIGNE_PERSO = /^\+(CurveTable|DataTable)=(\/[^;\s]+);RowUpdate;([^;\r\n]+);([^;\r\n]+);([^;\r\n]+)$/;
const MAX_LIGNES_PERSO = 2000;

const vide = () => ({ actif: true, jeu: {}, armes: {}, rapides: {}, kit: {}, perso: "" });

function borner(valeur, { min = -Infinity, max = Infinity, entier = false }) {
    const n = typeof valeur === "string" ? Number(valeur.replace(",", ".")) : Number(valeur);
    if (valeur === "" || valeur === null || !Number.isFinite(n)) return null;
    const borne = Math.min(max, Math.max(min, n));
    return entier ? Math.round(borne) : borne;
}

// Ne garde que ce que le catalogue connait : un fichier importe ne peut rien injecter d'autre.
function nettoyer(brut) {
    const propre = vide();
    if (!brut || typeof brut !== "object") return propre;
    propre.actif = brut.actif !== false;

    for (const [id, valeur] of Object.entries(brut.jeu || {})) {
        const reglage = REGLAGES.get(id);
        if (!reglage) continue;
        if (reglage.type === "bascule") {
            if (valeur === true) propre.jeu[id] = true;
        } else {
            const n = borner(valeur, reglage);
            if (n !== null) propre.jeu[id] = n;
        }
    }

    for (const [id, parRarete] of Object.entries(brut.armes || {})) {
        const arme = LISTE_ARMES.get(id);
        if (!arme || !parRarete || typeof parRarete !== "object") continue;
        for (const [rarete, champs] of Object.entries(parRarete)) {
            if (rarete !== "toutes" && !arme.raretes.includes(rarete)) continue;
            for (const [champ, valeur] of Object.entries(champs || {})) {
                const definition = LISTE_CHAMPS.get(champ);
                const n = definition ? borner(valeur, definition) : null;
                if (n !== null) ((propre.armes[id] ||= {})[rarete] ||= {})[champ] = n;
            }
        }
    }

    for (const rapide of RAPIDES) {
        for (const famille of FAMILLES) {
            const valeur = brut.rapides?.[rapide.id]?.[famille.id];
            if (valeur === undefined || valeur === false || valeur === null) continue;
            const n = rapide.min === undefined ? rapide.valeur : borner(valeur === true ? rapide.valeur : valeur, rapide);
            if (n !== null) (propre.rapides[rapide.id] ||= {})[famille.id] = n;
        }
    }

    // Kit : seulement ce qui change par rapport au kit d'origine. 0 = ne pas donner.
    for (const [id, valeur] of Object.entries(brut.kit || {})) {
        const objet = kit.LISTE.get(id);
        const n = objet ? borner(valeur, { min: 0, max: objet.max, entier: true }) : null;
        if (n !== null && n !== kit.parDefaut(objet)) propre.kit[id] = n;
    }

    propre.perso = lirePerso(brut.perso).lignes.join("\n");
    return propre;
}

// Trie les lignes ecrites a la main ou collees depuis un fichier .ini.
function lirePerso(texte) {
    const lignes = [];
    const refusees = [];
    for (const brute of String(texte || "").split(/\r?\n/)) {
        const ligne = brute.trim();
        if (!ligne || /^[;#[]/.test(ligne)) continue;
        if (LIGNE_PERSO.test(ligne) && lignes.length < MAX_LIGNES_PERSO) lignes.push(ligne);
        else refusees.push(ligne);
    }
    return { lignes, refusees };
}

let actuels = null;

function lire() {
    if (actuels) return actuels;
    try {
        actuels = nettoyer(JSON.parse(fs.readFileSync(chemins.REGLAGES, "utf8")));
    } catch (erreur) {
        if (erreur.code !== "ENOENT") {
            // Fichier abime : on le met de cote au lieu de le perdre.
            try { fs.renameSync(chemins.REGLAGES, `${chemins.REGLAGES}.abime`); } catch {}
        }
        actuels = vide();
    }
    return actuels;
}

function enregistrer(nouveaux) {
    const propres = nettoyer(nouveaux);
    chemins.ecrire(chemins.REGLAGES, JSON.stringify(propres, null, 2));
    actuels = propres;
    return propres;
}

const empreinte = (texte) => crypto.createHash("sha1").update(texte).digest("hex");

// --- Prereglages : des reglages complets, enregistres sous un nom ---------------------------
function fichierPrereglage(nom) {
    const propre = String(nom || "").replace(/[^\p{L}\p{N} _.-]/gu, "").replace(/^\.+/, "").trim().slice(0, 40);
    if (!propre) throw new Error("Donne un nom à ce préréglage.");
    return { nom: propre, fichier: path.join(chemins.PREREGLAGES, `${propre}.json`) };
}
const prereglages = {
    liste: () => fs.readdirSync(chemins.PREREGLAGES).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort((a, b) => a.localeCompare(b, "fr")),
    enregistrer(nom) {
        const cible = fichierPrereglage(nom);
        chemins.ecrire(cible.fichier, JSON.stringify(lire(), null, 2));
        return cible.nom;
    },
    charger: (nom) => enregistrer(JSON.parse(fs.readFileSync(fichierPrereglage(nom).fichier, "utf8"))),
    supprimer: (nom) => fs.rmSync(fichierPrereglage(nom).fichier, { force: true })
};

module.exports = { REGLAGES, LISTE_CHAMPS, LISTE_ARMES, LIGNE_PERSO, vide, nettoyer, lirePerso, lire, enregistrer, empreinte, prereglages };
