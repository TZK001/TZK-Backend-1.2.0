// Les seules commandes Windows utilisees : lire le registre, lister les programmes, en lancer ou en fermer un.
const { execFile, spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const SYSTEME = path.join(process.env.SystemRoot || "C:\\Windows", "System32");
const commande = (exe, args) => new Promise((resolve) => {
    if (process.platform !== "win32") return resolve("");
    execFile(path.join(SYSTEME, exe), args, { windowsHide: true, timeout: 8000, maxBuffer: 16 << 20 }, (_erreur, sortie) => resolve((sortie || "").replaceAll("\0", "")));
});

// Dossiers d'installation d'un programme, d'apres la liste "Applications" de Windows.
async function dossiersInstalles(nom) {
    const dossiers = [];
    for (const racine of ["HKLM\\SOFTWARE", "HKLM\\SOFTWARE\\WOW6432Node", "HKCU\\SOFTWARE"]) {
        const sortie = await commande("reg.exe", ["query", `${racine}\\Microsoft\\Windows\\CurrentVersion\\Uninstall`, "/s"]);
        for (const bloc of sortie.split(/\r?\n(?=HKEY_)/)) {
            const affiche = /^\s+DisplayName\s+REG_\w+\s+(.+?)\s*$/m.exec(bloc)?.[1];
            const dossier = /^\s+InstallLocation\s+REG_\w+\s+(.+?)\s*$/m.exec(bloc)?.[1];
            if (affiche?.startsWith(nom) && dossier) dossiers.push(dossier.replace(/^"|"$/g, ""));
        }
    }
    return dossiers;
}

// Programmes ouverts : nom en minuscules -> liste de PID.
async function processus() {
    const resultat = new Map();
    const sortie = await commande("tasklist.exe", ["/FO", "CSV", "/NH"]);
    for (const ligne of sortie.split(/\r?\n/)) {
        const [, nom, pid] = /^"([^"]+)","(\d+)"/.exec(ligne) || [];
        if (nom) resultat.set(nom.toLowerCase(), [...(resultat.get(nom.toLowerCase()) || []), Number(pid)]);
    }
    return resultat;
}

// Programme qui occupe un port : { pid, nom } ou null.
async function occupant(port) {
    const sortie = await commande("netstat.exe", ["-ano", "-p", "TCP"]);
    // Une ligne en ecoute a pour adresse distante 0.0.0.0:0, quelle que soit la langue de Windows.
    const pid = Number(new RegExp(`^\\s*TCP\\s+\\S+:${port}\\s+0\\.0\\.0\\.0:0\\s+\\S+\\s+(\\d+)`, "m").exec(sortie)?.[1]);
    const lances = await processus();
    if (!pid) {
        // Windows n'a pas donne le programme : on verifie au moins si c'est la backend de Reboot.
        const [reboot] = lances.get("lawinserver.exe") || [];
        return reboot ? { pid: reboot, nom: "lawinserver.exe" } : null;
    }
    if (pid === process.pid) return null;
    for (const [nom, pids] of lances) if (pids.includes(pid)) return { pid, nom };
    return { pid, nom: "inconnu" };
}

const fermer = (pid) => commande("taskkill.exe", ["/PID", String(pid), "/F"]);

function lancer(exe, args = [], dossier) {
    const enfant = spawn(exe, args, { cwd: dossier, detached: true, stdio: "ignore" });
    enfant.on("error", (erreur) => console.log("Lancement impossible :", exe, erreur.message));
    enfant.unref();
}

// Ouvre l'interface dans une fenetre sans onglets (Edge, sinon Chrome, sinon le navigateur habituel).
function ouvrirFenetre(adresse, dossierFenetre) {
    if (process.env.TZK_SANS_FENETRE) return "aucune";
    const bases = [process.env["ProgramFiles(x86)"], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
    const navigateurs = ["Microsoft\\Edge\\Application\\msedge.exe", "Google\\Chrome\\Application\\chrome.exe"]
        .flatMap((fin) => bases.map((base) => path.join(base, fin)));
    const exe = navigateurs.find((chemin) => fs.existsSync(chemin));
    if (exe) {
        lancer(exe, [`--app=${adresse}`, `--user-data-dir=${dossierFenetre}`, "--window-size=1240,820", "--no-first-run", "--no-default-browser-check", "--disable-sync"]);
        return path.basename(exe);
    }
    if (process.platform === "win32") lancer(path.join(process.env.SystemRoot || "C:\\Windows", "explorer.exe"), [adresse]);
    return "navigateur";
}

module.exports = { dossiersInstalles, processus, occupant, fermer, lancer, ouvrirFenetre };
