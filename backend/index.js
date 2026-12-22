// Backend du jeu, basee sur LawinServer (https://github.com/Lawin0129/LawinServer), licence GPL-3.0.
// Modifie pour TZK Backend : demarre a la demande et n'ecoute que ce PC.
const Express = require("express");
const fs = require("fs");
const path = require("path");

function creer() {
    const express = Express();
    express.disable("x-powered-by");
    express.use(Express.json({ limit: "5mb" }));
    express.use(Express.urlencoded({ limit: "5mb", extended: true }));
    express.use(Express.static(path.join(__dirname, "public")));

    // Permet a TZK Backend de verifier que c'est bien lui qui repond sur ce port.
    express.get("/tzk/identite", (req, res) => res.json({ pid: process.pid }));

    fs.readdirSync(path.join(__dirname, "src", "routes")).forEach((fileName) => {
        if (fileName.endsWith(".js")) {
            express.use(require(`./src/routes/${fileName}`));
        }
    });

    // if endpoint not found, return this error
    express.use((req, res, next) => {
        var XEpicErrorName = "errors.com.tzkbackend.common.not_found";
        var XEpicErrorCode = 1004;

        res.set({
            'X-Epic-Error-Name': XEpicErrorName,
            'X-Epic-Error-Code': XEpicErrorCode
        });

        res.status(404);
        res.json({
            "errorCode": XEpicErrorName,
            "errorMessage": "Sorry the resource you were trying to find could not be found",
            "numericErrorCode": XEpicErrorCode,
            "originatingService": "any",
            "intent": "prod"
        });
    });
    return express;
}

let express;
function demarrer(port) {
    express ||= creer();
    return new Promise((resolve, reject) => {
        const serveur = express.listen(port, "127.0.0.1", async () => {
            resolve({ matchmaker: await require("./src/xmpp/xmpp").demarrer() });
        });
        serveur.once("error", reject);
    });
}

module.exports = { demarrer };
