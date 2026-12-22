// Lien avec Reboot Launcher (Project Reboot).
//
// Reboot sait utiliser une backend "Local" sur le port 3551 : c'est celle de TZK Backend.
// Avec "Embedded" ou "Remote", il ferme tout ce qui occupe ce port. On change donc ce reglage a sa place.
// Reboot garde ses reglages en memoire et les reecrit : il doit etre ferme pendant la modification.
const fs = require("fs");
const path = require("path");
const windows = require("./windows");
const chemins = require("./chemins");

const EXE = "reboot_launcher.exe";
const TYPE = { INTEGREE: 0, DISTANTE: 1, LOCALE: 2 };
const MEMO = path.join(chemins.DONNEES, "reboot.json");

const estReboot = (dossier) => Boolean(dossier) && fs.existsSync(path.join(dossier, EXE));
const fichiers = (dossier) => {
    const reglages = path.join(dossier, "settings", "v3_backend_storage.gs");
    return { reglages, secours: reglages.replace(/\.gs$/, ".bak"), sauvegarde: `${reglages}.avant-tzk` };
};

let trouve = null;
async function dossier() {
    if (estReboot(trouve)) return trouve;
    let memo = null;
    try { memo = JSON.parse(fs.readFileSync(MEMO, "utf8")).dossier; } catch {}
    const candidats = [
        process.env.TZK_REBOOT, memo,
        ...[process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs")]
            .filter(Boolean).map((base) => path.join(base, "Reboot Launcher"))
    ];
    trouve = candidats.find(estReboot) || (await windows.dossiersInstalles("Reboot Launcher")).find(estReboot) || null;
    return trouve;
}

function choisirDossier(chemin) {
    let propre = String(chemin || "").trim().replace(/^"|"$/g, "");
    if (propre.toLowerCase().endsWith(EXE)) propre = path.dirname(propre);
    if (!estReboot(propre)) throw new Error(`Je ne trouve pas ${EXE} dans ce dossier.`);
    chemins.ecrire(MEMO, JSON.stringify({ dossier: propre }));
    trouve = propre;
}

// Renvoie les reglages, {} s'il n'y en a pas encore, ou null s'ils sont illisibles.
function lireReglages(ou) {
    let texte;
    try { texte = fs.readFileSync(fichiers(ou).reglages, "utf8").replace(/^\uFEFF/, ""); }
    catch (erreur) { return erreur.code === "ENOENT" ? {} : null; }
    if (!texte.trim()) return {};
    try {
        const lus = JSON.parse(texte);
        return lus && typeof lus === "object" && !Array.isArray(lus) ? lus : null;
    } catch { return null; }
}

function ecrireReglages(ou, reglages) {
    const { reglages: fichier, secours, sauvegarde } = fichiers(ou);
    fs.mkdirSync(path.dirname(fichier), { recursive: true });
    if (fs.existsSync(fichier) && !fs.existsSync(sauvegarde)) fs.copyFileSync(fichier, sauvegarde);
    const texte = JSON.stringify(reglages);
    fs.writeFileSync(fichier, texte);
    fs.writeFileSync(secours, texte);
}

const estLie = (reglages) => reglages?.type === TYPE.LOCALE && ["", "3551"].includes(String(reglages.local_port ?? ""));

// etat : absent | illisible | lie | ouvert (a fermer avant de pouvoir le regler) | a-lier
async function etat(processus) {
    const ou = await dossier();
    if (!ou) return { etat: "absent" };
    const lances = processus || await windows.processus();
    const ouvert = lances.has(EXE);
    const reglages = lireReglages(ou);
    if (reglages === null) return { etat: "illisible", dossier: ou, ouvert };
    if (estLie(reglages)) return { etat: "lie", dossier: ou, ouvert };
    return { etat: ouvert ? "ouvert" : "a-lier", dossier: ou, ouvert };
}

async function lier() {
    const actuel = await etat();
    if (actuel.etat !== "a-lier") return actuel;
    ecrireReglages(actuel.dossier, { ...lireReglages(actuel.dossier), type: TYPE.LOCALE, local_port: "3551" });
    return etat();
}

// Remet Reboot sur sa propre backend.
async function delier() {
    const actuel = await etat();
    if (actuel.etat !== "lie") return actuel;
    if (actuel.ouvert) throw new Error("Ferme d'abord Reboot Launcher, puis réessaie.");
    ecrireReglages(actuel.dossier, { ...lireReglages(actuel.dossier), type: TYPE.INTEGREE });
    fs.rmSync(fichiers(actuel.dossier).sauvegarde, { force: true });
    return etat();
}

async function ouvrir() {
    const ou = await dossier();
    if (!ou) throw new Error("Reboot Launcher est introuvable.");
    windows.lancer(path.join(ou, EXE), [], ou);
}

// Serveur de jeu choisi dans Reboot ("Join" ou adresse d'un ami). null = celui de ce PC.
function serveurDeJeu() {
    const adresse = estReboot(trouve) ? String(lireReglages(trouve)?.game_server_address || "").trim() : "";
    const [, ip, port] = /^([A-Za-z0-9.-]+)(?::(\d{1,5}))?$/.exec(adresse) || [];
    if (!ip) return null;
    return { ip: ip.toLowerCase() === "localhost" ? "127.0.0.1" : ip, port: Number(port) || 7777 };
}

module.exports = { EXE, dossier, choisirDossier, etat, lier, delier, ouvrir, serveurDeJeu };
