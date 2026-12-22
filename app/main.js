// Point d'entree de TZK Backend : demarre la backend du jeu, regle Reboot Launcher et ouvre l'interface.
const fs = require("fs");
const http = require("http");
const chemins = require("./chemins");

const PORT_INTERFACE = Number(process.env.TZK_PORT_INTERFACE) || 3553;
const PORT_JEU = Number(process.env.TZK_PORT_JEU) || 3551;
const ADRESSE = `http://127.0.0.1:${PORT_INTERFACE}/`;

// Journal : utile pour comprendre un probleme. Il recommence a chaque lancement.
function ouvrirJournal() {
    const flux = fs.createWriteStream(chemins.JOURNAL, { flags: "w" });
    const ecrire = console.log;
    console.log = console.warn = console.error = (...morceaux) => {
        const ligne = morceaux.map((m) => (m instanceof Error ? m.stack : String(m))).join(" ");
        if (flux.bytesWritten < 2e6) flux.write(`${new Date().toISOString()} ${ligne}\n`);
        if (process.stdout.isTTY || process.env.TZK_CONSOLE) ecrire(ligne);
    };
}

// Deja lance ? On lui demande juste d'ouvrir sa fenetre.
const demanderOuverture = () => new Promise((resolve) => {
    const requete = http.request(`${ADRESSE}api/ouvrir`, { method: "POST", headers: { "X-TZK": "1" }, timeout: 3000 }, (reponse) => {
        reponse.resume();
        resolve(reponse.headers["x-tzk"] === "1");
    });
    requete.on("error", () => resolve(false)).on("timeout", () => requete.destroy());
    requete.end();
});

async function principal() {
    chemins.preparer();
    process.chdir(chemins.DONNEES);

    if (process.argv.includes("--desinstaller")) {
        await require("./reboot").delier();
        return process.exit(0);
    }
    if (await demanderOuverture()) return process.exit(0);

    ouvrirJournal();
    process.on("uncaughtException", (erreur) => console.error("Erreur :", erreur));
    process.on("unhandledRejection", (erreur) => console.error("Erreur :", erreur));
    console.log("TZK Backend", require("../package.json").version, "- Node", process.version);

    const interfaceWeb = require("./interface");
    await interfaceWeb.demarrer({ port: PORT_INTERFACE, adresse: ADRESSE, portJeu: PORT_JEU });
}

principal().catch((erreur) => {
    console.error("Demarrage impossible :", erreur);
    process.exit(1);
});
