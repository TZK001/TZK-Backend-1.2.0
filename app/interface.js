// Serveur de l'interface : sert les pages de l'appli et repond a ses boutons. Accessible depuis ce PC seulement.
const http = require("http");
const fs = require("fs");
const path = require("path");
const chemins = require("./chemins");
const catalogue = require("./catalogue");
const reglages = require("./reglages");
const hotfix = require("./hotfix");
const kit = require("./kit");
const reboot = require("./reboot");
const windows = require("./windows");

const JEU = "fortniteclient-win64-shipping.exe";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2" };
const MAX_CORPS = 2 << 20;

let options;
let backend = { etat: "demarrage" };
let fenetre = 0; // numero de la derniere fenetre ouverte : les anciennes se ferment

// --- Backend du jeu ------------------------------------------------------------------------------
async function demarrerJeu() {
    if (backend.etat === "ok") return;
    const { demarrer } = require("../backend/index.js");
    for (let essai = 0; essai < 2; essai++) {
        try {
            const { matchmaker } = await demarrer(options.portJeu);
            backend = { etat: "ok", matchmaker };
            console.log("Backend du jeu : port", options.portJeu, "- matchmaker : port", matchmaker);
            return;
        } catch (erreur) {
            if (erreur.code !== "EADDRINUSE" && erreur.code !== "EACCES") throw erreur;
            const occupant = await windows.occupant(options.portJeu);
            backend = { etat: "port-occupe", programme: occupant?.nom || null };
            console.log("Port", options.portJeu, "occupe par", occupant?.nom, occupant?.pid);
            // Backend integree de Reboot restee ouverte : elle ne sert plus, on la ferme.
            if (essai > 0 || occupant?.nom !== "lawinserver.exe") return;
            await windows.fermer(occupant.pid);
            await new Promise((resolve) => setTimeout(resolve, 800));
        }
    }
}

// Windows laisse parfois deux programmes ouvrir le meme port : on verifie qui repond au jeu.
const cestBienNous = () => new Promise((resolve) => {
    const requete = http.get({ host: "127.0.0.1", port: options.portJeu, path: "/tzk/identite", timeout: 2500 }, (reponse) => {
        let texte = "";
        reponse.setEncoding("utf8").on("data", (morceau) => { texte += morceau; }).on("end", () => resolve(texte === JSON.stringify({ pid: process.pid })));
    });
    requete.on("error", () => resolve(false)).on("timeout", () => requete.destroy());
});

// --- Etat affiche en haut de l'interface ---------------------------------------------------------
let dernierEtat = null;
async function calculerEtat() {
    const lances = await windows.processus();
    let lien = await reboot.etat(lances);
    if (lien.etat === "a-lier" && !options.lienCoupe) lien = await reboot.lier().catch((erreur) => ({ ...lien, erreur: erreur.message }));
    if (backend.etat === "port-occupe") await demarrerJeu();
    let jeu = backend;
    if (backend.etat === "ok" && !await cestBienNous()) jeu = { etat: "port-occupe", programme: (await windows.occupant(options.portJeu))?.nom || null };
    const envoi = hotfix.dernierEnvoi();
    return {
        backend: jeu, reboot: lien, jeuOuvert: lances.has(JEU), lienCoupe: Boolean(options.lienCoupe),
        envoi: envoi && { quand: envoi.quand, version: envoi.version, aJour: envoi.signature === hotfix.signature() }
    };
}
// Plusieurs fenetres ne declenchent qu'une seule verification a la fois.
async function etat() {
    if (dernierEtat && Date.now() - dernierEtat.quand < 1500) return dernierEtat.promesse;
    dernierEtat = { quand: Date.now(), promesse: calculerEtat() };
    return dernierEtat.promesse;
}
const rafraichir = () => { dernierEtat = null; return etat(); };

const reponseReglages = (choix) => ({ reglages: choix, lignes: hotfix.lignes(choix).length, kit: kit.commande(choix) });

function ouvrirFenetre() {
    fenetre = Date.now();
    const avec = windows.ouvrirFenetre(`${options.adresse}?f=${fenetre}`, chemins.FENETRE);
    console.log("Fenetre ouverte avec", avec);
}

// --- Actions -------------------------------------------------------------------------------------
const ACTIONS = {
    "GET catalogue": () => ({ sections: catalogue.SECTIONS, raretes: catalogue.RARETES, champs: catalogue.CHAMPS, familles: catalogue.FAMILLES, rapides: catalogue.RAPIDES, kit: catalogue.KIT, version: require("../package.json").version }),
    "GET etat": async () => ({ ...await etat(), fenetre }),
    "GET reglages": () => reponseReglages(reglages.lire()),
    "PUT reglages": (corps) => reponseReglages(reglages.enregistrer(corps)),
    "POST perso": ({ texte }) => reglages.lirePerso(texte),
    "GET apercu": () => ({ texte: hotfix.sectionJeu() + hotfix.sectionMoteur() }),
    "GET prereglages": () => reglages.prereglages.liste(),
    "POST prereglages": ({ nom }) => ({ nom: reglages.prereglages.enregistrer(nom), liste: reglages.prereglages.liste() }),
    "POST prereglages/charger": ({ nom }) => reponseReglages(reglages.prereglages.charger(nom)),
    "POST prereglages/supprimer": ({ nom }) => { reglages.prereglages.supprimer(nom); return reglages.prereglages.liste(); },
    "POST reboot/lier": async () => { options.lienCoupe = false; return rafraichir(); },
    "POST reboot/delier": async () => { await reboot.delier(); options.lienCoupe = true; return rafraichir(); },
    "POST reboot/dossier": async ({ chemin }) => { reboot.choisirDossier(chemin); return rafraichir(); },
    "POST reboot/ouvrir": async () => { await reboot.ouvrir(); return {}; },
    "POST ouvrir": () => { ouvrirFenetre(); return {}; },
    "POST quitter": () => { setTimeout(() => process.exit(0), 200); return {}; }
};

const lireCorps = (requete) => new Promise((resolve, reject) => {
    const morceaux = [];
    let taille = 0;
    requete.on("data", (morceau) => {
        taille += morceau.length;
        if (taille > MAX_CORPS) { reject(new Error("Fichier trop gros.")); requete.destroy(); } else morceaux.push(morceau);
    });
    requete.on("end", () => {
        try { resolve(morceaux.length ? JSON.parse(Buffer.concat(morceaux).toString("utf8")) : {}); }
        catch { reject(new Error("Fichier illisible.")); }
    });
    requete.on("error", reject);
});

function envoyer(reponse, code, contenu, type = "application/json; charset=utf-8") {
    reponse.writeHead(code, {
        "Content-Type": type, "Cache-Control": "no-store", "X-TZK": "1", "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'"
    });
    reponse.end(contenu);
}

async function repondre(requete, reponse) {
    // Un site web ne doit pas pouvoir piloter l'appli : adresse locale et en-tete maison obligatoires.
    if (![`127.0.0.1:${options.port}`, `localhost:${options.port}`].includes(requete.headers.host)) return envoyer(reponse, 403, "{}");
    const chemin = new URL(requete.url, options.adresse).pathname;

    if (chemin.startsWith("/api/")) {
        if (requete.headers["x-tzk"] !== "1") return envoyer(reponse, 403, "{}");
        const action = ACTIONS[`${requete.method} ${chemin.slice(5)}`];
        if (!action) return envoyer(reponse, 404, "{}");
        try {
            const corps = requete.method === "GET" ? {} : await lireCorps(requete);
            return envoyer(reponse, 200, JSON.stringify(await action(corps || {})));
        } catch (erreur) {
            console.error("Action", chemin, ":", erreur);
            return envoyer(reponse, 400, JSON.stringify({ erreur: erreur.message }));
        }
    }

    const fichier = path.join(chemins.INTERFACE, path.normalize(chemin === "/" ? "/index.html" : decodeURIComponent(chemin)));
    if (!fichier.startsWith(chemins.INTERFACE + path.sep) || !fs.existsSync(fichier) || !fs.statSync(fichier).isFile()) return envoyer(reponse, 404, "", "text/plain");
    envoyer(reponse, 200, fs.readFileSync(fichier), TYPES[path.extname(fichier)] || "application/octet-stream");
}

async function demarrer(choix) {
    options = choix;
    const serveur = http.createServer((requete, reponse) => repondre(requete, reponse).catch((erreur) => {
        console.error("Interface :", erreur);
        if (!reponse.headersSent) envoyer(reponse, 500, "{}");
    }));
    await new Promise((resolve, reject) => serveur.once("error", reject).listen(options.port, "127.0.0.1", resolve));
    ouvrirFenetre();
    await reboot.dossier();
    await demarrerJeu().catch((erreur) => {
        backend = { etat: "erreur", message: erreur.message };
        console.error("Backend du jeu :", erreur);
    });
    // Regle Reboot meme si la fenetre est fermee avant.
    await etat().catch((erreur) => console.error("Etat :", erreur));
}

module.exports = { demarrer };
