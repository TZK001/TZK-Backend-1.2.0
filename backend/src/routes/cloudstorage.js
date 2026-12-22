// Modifie pour TZK Backend : les reglages du joueur sont ajoutes aux fichiers envoyes au jeu,
// et les parametres de Fortnite sont ranges dans les donnees de TZK Backend.
const Express = require("express");
const express = Express.Router();
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const functions = require("./../utils/functions");
const chemins = require("../../chemins.js");
const hotfix = require("../../../app/hotfix");
const xmpp = require("../xmpp/xmpp");

const DOSSIER = path.join(__dirname, "..", "..", "CloudStorage");

// LawinServer n'envoie aucun fichier a ces versions. On ne leur envoie que les reglages de gameplay.
const envoiMinimal = (memory) => memory.build >= 9.40 && memory.build <= 10.40;

function contenu(nom, memory) {
    if (envoiMinimal(memory)) return nom === "DefaultGame.ini" ? hotfix.sectionJeu() : "";

    let texte = fs.readFileSync(path.join(DOSSIER, nom), "utf8");
    if (nom === "DefaultGame.ini") texte += `\n${hotfix.sectionJeu()}`;
    if (nom === "DefaultEngine.ini") {
        texte += hotfix.sectionMoteur();
        const port = new URL(xmpp.adresse()).port;
        if (port) texte = texte.replace(/ServerPort=80\b/g, `ServerPort=${port}`);
        // Fixes kicks ingame on higher versions
        if (memory.season >= 23) texte += "\n[ConsoleVariables]\nnet.AllowEncryption=0\n";
    }
    // This hotfix on versions > 19.30 would cause player to be unable to go back to BR from STW
    if (nom === "DefaultRuntimeOptions.ini" && 17.50 <= memory.build && memory.build <= 19.30) {
        texte += "\nbLoadDirectlyIntoLobby=false\n";
    }
    return texte;
}

function fichiers(memory) {
    return fs.readdirSync(DOSSIER)
        .filter((nom) => nom.toLowerCase().endsWith(".ini"))
        .map((nom) => ({ nom, octets: Buffer.from(contenu(nom, memory), "utf8") }))
        .filter(({ octets }) => octets.length > 0);
}

const somme = (algorithme, octets) => crypto.createHash(algorithme).update(octets).digest("hex");

express.use((req, res, next) => {
    // Get raw body in encoding latin1 for ClientSettings
    if (req.originalUrl.toLowerCase().startsWith("/fortnite/api/cloudstorage/user/") && req.method == "PUT") {
        req.rawBody = "";
        req.setEncoding("latin1");

        req.on("data", (chunk) => req.rawBody += chunk);
        req.on("end", () => next());
    }
    else return next();
})

express.get("/fortnite/api/cloudstorage/system", async (req, res) => {
    const liste = fichiers(functions.GetVersionInfo(req));
    if (liste.length === 0) return res.status(404).end();

    res.json(liste.map(({ nom, octets }) => ({
        "uniqueFilename": nom,
        "filename": nom,
        "hash": somme("sha1", octets),
        "hash256": somme("sha256", octets),
        "length": octets.length,
        "contentType": "application/octet-stream",
        "uploaded": new Date().toISOString(),
        "storageType": "S3",
        "storageIds": {},
        "doNotCache": true
    })));
})

express.get("/fortnite/api/cloudstorage/system/:file", async (req, res) => {
    const memory = functions.GetVersionInfo(req);
    const fichier = fichiers(memory).find(({ nom }) => nom === req.params.file);
    if (!fichier) return res.status(200).end();

    if (fichier.nom === "DefaultGame.ini" && memory.CL !== "") hotfix.noterEnvoi(memory.build);
    res.status(200).type("application/octet-stream").send(fichier.octets);
})

const parametres = (req) => path.join(chemins.PARAMETRES_JEU, `ClientSettings-${path.basename(functions.GetVersionInfo(req).CL || "0")}.Sav`);
const estParametres = (req, res) => {
    if (req.params.file.toLowerCase() == "clientsettings.sav") return true;
    res.status(404).json({ "error": "file not found" });
    return false;
}

express.get("/fortnite/api/cloudstorage/user/*/:file", async (req, res) => {
    if (!estParametres(req, res)) return;
    const file = parametres(req);
    res.set("Content-Type", "application/octet-stream");
    if (fs.existsSync(file)) return res.status(200).send(fs.readFileSync(file)).end();
    res.status(200).end();
})

express.get("/fortnite/api/cloudstorage/user/:accountId", async (req, res) => {
    const file = parametres(req);
    if (!fs.existsSync(file)) return res.json([]);

    const octets = fs.readFileSync(file);
    res.json([{
        "uniqueFilename": "ClientSettings.Sav",
        "filename": "ClientSettings.Sav",
        "hash": somme("sha1", octets),
        "hash256": somme("sha256", octets),
        "length": octets.length,
        "contentType": "application/octet-stream",
        "uploaded": fs.statSync(file).mtime,
        "storageType": "S3",
        "storageIds": {},
        "accountId": req.params.accountId,
        "doNotCache": true
    }]);
})

express.put("/fortnite/api/cloudstorage/user/*/:file", async (req, res) => {
    if (!estParametres(req, res)) return;
    fs.writeFileSync(parametres(req), req.rawBody, "latin1");
    res.status(204).end();
})

module.exports = express;
