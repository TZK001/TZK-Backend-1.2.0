// Verifie les reglages, les lignes envoyees au jeu et le lien avec Reboot. Lancer avec : npm test
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const temporaire = fs.mkdtempSync(path.join(os.tmpdir(), "tzk-"));
process.env.TZK_DONNEES = path.join(temporaire, "donnees");
process.env.TZK_REBOOT = path.join(temporaire, "Reboot Launcher");
fs.mkdirSync(path.join(process.env.TZK_REBOOT, "settings"), { recursive: true });
fs.writeFileSync(path.join(process.env.TZK_REBOOT, "reboot_launcher.exe"), "");

const chemins = require("../app/chemins");
chemins.preparer();
const catalogue = require("../app/catalogue");
const reglages = require("../app/reglages");
const hotfix = require("../app/hotfix");
const reboot = require("../app/reboot");
const windows = require("../app/windows");
const { demarrer } = require("../backend/index.js");

const PORT = 3987;
const LIGNE = /^\+(CurveTable|DataTable)=\/Game\/[\w/]+;RowUpdate;[\w.]+;\w+;-?\d+(\.\d+)?$/;
const jeu = (version, chemin) => fetch(`http://127.0.0.1:${PORT}${chemin}`, { headers: { "User-Agent": `Fortnite/++Fortnite+Release-${version}-CL-4980928 Windows/10.0.19041.1.768.64bit` } });
const fichierReboot = path.join(process.env.TZK_REBOOT, "settings", "v3_backend_storage.gs");

before(() => demarrer(PORT));
after(() => { fs.rmSync(temporaire, { recursive: true, force: true }); setTimeout(() => process.exit(), 100).unref(); });

test("chaque reglage du catalogue produit des lignes valides", () => {
    const tout = { jeu: {}, armes: {}, rapides: {} };
    for (const r of reglages.REGLAGES.values()) tout.jeu[r.id] = r.type === "bascule" ? true : r.depart;
    for (const a of reglages.LISTE_ARMES.values()) tout.armes[a.id] = Object.fromEntries(["toutes", ...a.raretes].map((r) => [r, Object.fromEntries([...reglages.LISTE_CHAMPS.values()].map((c) => [c.id, c.idees[0]]))]));
    for (const r of catalogue.RAPIDES) tout.rapides[r.id] = Object.fromEntries(catalogue.FAMILLES.map((f) => [f.id, r.valeur]));
    const propre = reglages.nettoyer(tout);
    assert.equal(Object.keys(propre.jeu).length, reglages.REGLAGES.size);
    assert.equal(Object.keys(propre.armes).length, reglages.LISTE_ARMES.size);
    const lignes = hotfix.lignes(propre);
    for (const ligne of lignes) assert.match(ligne, LIGNE);
    assert.equal(new Set(lignes.map((l) => l.slice(0, l.lastIndexOf(";")))).size, lignes.length, "une seule valeur par case");
});

test("la valeur la plus precise gagne : rapide, puis arme, puis rarete, puis ligne perso", () => {
    const ligne = (choix, rarete) => hotfix.lignes(reglages.nettoyer(choix)).find((l) => l.includes(`Sniper_Heavy_Athena_${rarete}_Ore_T03;ReloadTime;`))?.split(";").pop();
    const choix = { rapides: { recharge: { snipers: 1 } } };
    assert.equal(ligne(choix, "SR"), "1");
    choix.armes = { lourd: { toutes: { recharge: 2 }, SR: { recharge: 3 } } };
    assert.deepEqual([ligne(choix, "VR"), ligne(choix, "SR")], ["2", "3"]);
    choix.perso = "+DataTable=/Game/Athena/Items/Weapons/AthenaRangedWeapons;RowUpdate;Sniper_Heavy_Athena_SR_Ore_T03;ReloadTime;4";
    assert.equal(ligne(choix, "SR"), "4");
    assert.equal(ligne({ ...choix, actif: false }, "SR"), undefined);
});

test("un fichier importe ne peut injecter que des reglages valides", () => {
    const propre = reglages.nettoyer({
        jeu: { silex: "9000", impulsion: 1e12, chute: "oui", inconnu: 5, "faille-hauteur": "abc" },
        armes: { lourd: { SR: { degats: -5, chargeur: 2.6, piege: 1 }, C: { degats: 1 } }, faux: { toutes: { degats: 1 } } },
        rapides: { droit: { snipers: 50, faux: 0 } },
        perso: "[AssetHotfix]\n; commentaire\n+CurveTable=/Game/A;RowUpdate;B;0;1\nn'importe quoi\n+CurveTable=/Game/A;RowUpdate;B;0;1;extra"
    });
    assert.deepEqual(propre.jeu, { silex: 9000, impulsion: 30000 });
    assert.deepEqual(propre.armes, { lourd: { SR: { degats: 0, chargeur: 3 } } });
    assert.deepEqual(propre.rapides, { droit: { snipers: 0 } });
    assert.equal(propre.perso, "+CurveTable=/Game/A;RowUpdate;B;0;1");
    for (const faux of [null, 3, "x", [], { jeu: null, armes: { lourd: null } }]) assert.deepEqual(reglages.nettoyer(faux), reglages.vide());
});

test("le kit trickshot donne tout en une commande et respecte les 5 places", () => {
    const commande = (kit) => require("../app/kit").commande(reglages.nettoyer({ kit })).split("|");
    const origine = commande({});
    assert.equal(origine[0], "cheat wipequickbars");
    for (const ligne of origine.slice(1)) assert.match(ligne, /^cheat (giveitem|spawnpickup) \w+ [1-9]\d{0,2}$/);
    assert.equal(origine.filter((l) => /giveitem (WID_|Athena_)/.test(l)).length, 5);
    assert.ok(origine.includes("cheat giveitem WID_Hook_Gun_Slide 1"), "le grappin infini est dans l'inventaire");
    for (const code of ["TID_Floor_Player_Launch_Pad_Athena", "TID_Context_BouncePad_Athena", "TID_Floor_SpeedBoost", "TID_Floor_Player_Jump_Pad_Free_Direction_Athena", "TID_Floor_Player_Jump_Pad_Athena", "TID_Context_Freeze_Athena"]) assert.ok(origine.includes(`cheat giveitem ${code} 20`), code);
    assert.ok(origine.includes("cheat spawnpickup Athena_SuperTowerGrenade_A 1"), "forteresse posee au sol");
    assert.ok(!origine.join().match(/badger/i), "pas le grappin de Batman");
    // Enlever la SCAR libere une place pour les failles.
    const sansScar = commande({ scar: 0, choc: 500, boogie: 3, inconnu: 4, bois: "abc" });
    assert.ok(!sansScar.join().includes("AutoHigh"));
    assert.ok(sansScar.includes("cheat giveitem Athena_Rift_Item 2") && sansScar.includes("cheat giveitem Athena_ShockGrenade 99") && sansScar.includes("cheat spawnpickup Athena_DanceGrenade 3") && sansScar.includes("cheat giveitem WoodItemData 999"));
    assert.deepEqual(reglages.nettoyer({ kit: { scar: 1, boogie: 0 } }).kit, {}, "seuls les changements sont gardes");
    assert.deepEqual(commande(Object.fromEntries(catalogue.KIT.flatMap((g) => g.objets.map((o) => [o.id, 0])))), [""]);
});

test("le jeu recoit les reglages, avec la bonne taille et la bonne empreinte", async () => {
    reglages.enregistrer({ jeu: { silex: 9000, "double-pompe": true, eau: 4 } });
    for (const version of ["1.8", "4.5", "7.40", "9.41", "10.40", "12.41", "19.10"]) {
        const liste = await (await jeu(version, "/fortnite/api/cloudstorage/system")).json();
        const fichier = liste.find((f) => f.filename === "DefaultGame.ini");
        const octets = Buffer.from(await (await jeu(version, "/fortnite/api/cloudstorage/system/DefaultGame.ini")).arrayBuffer());
        assert.equal(octets.length, fichier.length, version);
        assert.equal(crypto.createHash("sha1").update(octets).digest("hex"), fichier.hash, version);
        assert.match(octets.toString(), /\[AssetHotfix\]\n\+CurveTable=.*KnockMagSelf;0;9000\n/, version);
    }
    assert.match(await (await jeu("7.40", "/fortnite/api/cloudstorage/system/DefaultEngine.ini")).text(), /TryToFireRestrictedByTypeCooldowns=0/);
    const calendrier = async (version) => JSON.stringify(await (await jeu(version, "/fortnite/api/calendar/v1/timeline")).json());
    assert.match(await calendrier("13.40"), /"WL4"/);
    assert.doesNotMatch(await calendrier("7.40"), /"WL4"/);
    assert.equal(hotfix.dernierEnvoi().signature, hotfix.signature());
    reglages.enregistrer({});
    assert.notEqual(hotfix.dernierEnvoi().signature, hotfix.signature());
    assert.equal((await jeu("10.40", "/fortnite/api/cloudstorage/system")).status, 404, "sans reglage, comme LawinServer");
});

test("connexion et casier fonctionnent", async () => {
    const jeton = await fetch(`http://127.0.0.1:${PORT}/account/api/oauth/token`, { method: "POST", body: new URLSearchParams({ grant_type: "password", username: "Test@projectreboot.dev", password: "Rebooted" }) });
    assert.equal((await jeton.json()).displayName, "Test");
    for (const profil of ["athena", "common_core"]) {
        const reponse = await fetch(`http://127.0.0.1:${PORT}/fortnite/api/game/v2/profile/Test/client/QueryProfile?profileId=${profil}&rvn=-1`, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Fortnite/++Fortnite+Release-7.40-CL-4980928 Windows" }, body: "{}" });
        assert.equal((await reponse.json()).profileId, profil);
    }
});

test("Reboot est regle sur Local quand il est ferme, jamais quand il est ouvert", async () => {
    const origine = '{"type":0,"embedded_port":"3551","console_key":458819,"game_server_address":"82.1.2.3:7790"}';
    fs.writeFileSync(fichierReboot, origine);
    const reel = windows.processus;
    windows.processus = async () => new Map([["reboot_launcher.exe", [12]]]);
    assert.equal((await reboot.lier()).etat, "ouvert");
    assert.equal(fs.readFileSync(fichierReboot, "utf8"), origine);
    windows.processus = async () => new Map();
    assert.equal((await reboot.lier()).etat, "lie");
    const { type, local_port, console_key } = JSON.parse(fs.readFileSync(fichierReboot, "utf8"));
    assert.deepEqual({ type, local_port, console_key }, { type: 2, local_port: "3551", console_key: 458819 });
    assert.equal(fs.readFileSync(`${fichierReboot}.avant-tzk`, "utf8"), origine);
    assert.deepEqual(reboot.serveurDeJeu(), { ip: "82.1.2.3", port: 7790 });
    assert.equal((await reboot.delier()).etat, "a-lier");
    assert.equal(JSON.parse(fs.readFileSync(fichierReboot, "utf8")).type, 0);
    fs.writeFileSync(fichierReboot, "{casse");
    assert.equal((await reboot.lier()).etat, "illisible");
    assert.equal(fs.readFileSync(fichierReboot, "utf8"), "{casse");
    windows.processus = reel;
});

test("un prereglage se garde et se recharge, son nom ne sort pas du dossier", () => {
    reglages.enregistrer({ jeu: { silex: 1234 } });
    assert.equal(reglages.prereglages.enregistrer("../../Été 7.40"), "Été 7.40");
    reglages.enregistrer({});
    assert.deepEqual(reglages.prereglages.liste(), ["Été 7.40"]);
    assert.deepEqual(reglages.prereglages.charger("Été 7.40").jeu, { silex: 1234 });
    reglages.prereglages.supprimer("Été 7.40");
    assert.deepEqual(reglages.prereglages.liste(), []);
    assert.throws(() => reglages.prereglages.enregistrer("../"));
});
