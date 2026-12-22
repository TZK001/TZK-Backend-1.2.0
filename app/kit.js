// La commande du kit trickshot : une seule ligne a coller dans la console du jeu.
// "|" separe les commandes dans la console d'Unreal Engine. giveitem met dans l'inventaire,
// spawnpickup pose aux pieds du joueur. Le serveur de jeu (Project Reboot) execute le tout.
const { KIT } = require("./catalogue");

const PLACES = 5;
const LISTE = new Map(KIT.flatMap((g) => g.objets.map((o) => [o.id, o])));
const parDefaut = (objet) => (objet.donne ? objet.nombre : 0);

// Ce que donne la commande, dans l'ordre : [{ id, code, nombre, sol }]
function contenu(choix) {
    let places = PLACES;
    return KIT.flatMap((groupe) => groupe.objets.map((objet) => ({ id: objet.id, code: objet.code, nombre: choix.kit[objet.id] ?? parDefaut(objet), places: Boolean(groupe.places) })))
        .filter((objet) => objet.nombre > 0)
        .map(({ places: prendUnePlace, ...objet }) => ({ ...objet, sol: prendUnePlace && places-- <= 0 }));
}

function commande(choix) {
    const objets = contenu(choix);
    if (!objets.length) return "";
    // Vide d'abord l'inventaire : au-dela de 5 armes, le jeu ne peut plus les afficher.
    return ["cheat wipequickbars", ...objets.map((o) => `cheat ${o.sol ? "spawnpickup" : "giveitem"} ${o.code} ${o.nombre}`)].join("|");
}

module.exports = { LISTE, parDefaut, contenu, commande };
