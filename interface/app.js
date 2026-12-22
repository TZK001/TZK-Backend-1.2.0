// Interface de TZK Backend. Tout est enregistre au fur et a mesure, il n'y a pas de bouton "Enregistrer".
const $ = (selecteur, racine = document) => racine.querySelector(selecteur);
const numeroFenetre = Number(new URLSearchParams(location.search).get("f")) || 0;

async function api(methode, chemin, corps) {
  const reponse = await fetch(`/api/${chemin}`, { method: methode, headers: { "X-TZK": "1", "Content-Type": "application/json" }, body: corps === undefined ? undefined : JSON.stringify(corps) });
  const contenu = await reponse.json();
  if (!reponse.ok) throw new Error(contenu.erreur || "TZK Backend n'a pas répondu.");
  return contenu;
}

// Met a jour le compteur d'un bouton sans recreer le bouton : sinon un clic en cours serait perdu.
function pastille(element, nombre) {
  let compteur = element.querySelector(":scope > .pastille");
  if (nombre > 0 && !compteur) element.append(compteur = el("span", { class: "pastille" }));
  if (compteur) { if (nombre > 0) compteur.textContent = nombre; else compteur.remove(); }
  return element;
}

// Petit constructeur d'elements : el("p", { class: "doux" }, "texte", autreElement)
function el(balise, attributs = {}, ...enfants) {
  const element = document.createElement(balise);
  for (const [nom, valeur] of Object.entries(attributs)) {
    if (nom.startsWith("on")) element.addEventListener(nom.slice(2), valeur);
    else if (nom in element && nom !== "list") element[nom] = valeur;
    else if (valeur !== false && valeur != null) element.setAttribute(nom, valeur === true ? "" : valeur);
  }
  element.append(...enfants.flat().filter((enfant) => enfant !== null && enfant !== undefined && enfant !== false));
  return element;
}
const classe = (element, nom, oui) => element.classList.toggle(nom, Boolean(oui));
const afficherKit = () => { const zone = $("#commande-kit"); if (zone) zone.textContent = commandeKit || "Aucun objet choisi."; };
const francais = (nombre) => String(nombre).replace(".", ",");

let catalogue, choix, etat, commandeKit = "";
let armeChoisie = "verrou", rareteChoisie = "toutes", recherche = "";

// --- Enregistrement ------------------------------------------------------------------------------
let attente, envoiEnCours = Promise.resolve();
function modifier() {
  compter();
  clearTimeout(attente);
  attente = setTimeout(enregistrer, 250);
}
function enregistrer() {
  clearTimeout(attente);
  attente = null;
  envoiEnCours = envoiEnCours.then(async () => {
    try {
      const { lignes, kit } = await api("PUT", "reglages", choix);
      commandeKit = kit;
      afficherKit();
      annoncer("Enregistré");
      afficherNombre(lignes);
      verifierEtat();
    } catch (erreur) { annoncer(`Pas enregistré : ${erreur.message}`, true); }
  });
  return envoiEnCours;
}
addEventListener("pagehide", () => {
  if (attente) fetch("/api/reglages", { method: "PUT", keepalive: true, headers: { "X-TZK": "1", "Content-Type": "application/json" }, body: JSON.stringify(choix) });
});
function annoncer(texte, erreur = false) {
  const zone = $("#enregistre");
  zone.textContent = texte;
  classe(zone, "erreur", erreur);
}
const afficherNombre = (lignes) => { $("#compte").textContent = !choix.actif ? "Le jeu garde ses valeurs d'origine." : lignes ? `${lignes} ${lignes > 1 ? "valeurs envoyées" : "valeur envoyée"} au jeu` : "Aucun réglage pour l'instant"; };

function recevoir({ reglages, lignes, kit }) {
  choix = reglages;
  commandeKit = kit;
  afficherNombre(lignes);
  compter();
  afficherPage();
}

// --- Menu ----------------------------------------------------------------------------------------
const nombreArme = (id) => Object.values(choix.armes[id] || {}).reduce((total, champs) => total + Object.keys(champs).length, 0);
const nombreSection = (section) => section.groupes.flatMap((g) => g.reglages).filter((r) => r.id in choix.jeu).length;
const PAGES = () => [
  { id: "rapide", nom: "Rapide", rendre: pageRapide, nombre: () => Object.values(choix.rapides).reduce((t, f) => t + Object.keys(f).length, 0) },
  { id: "armes", nom: "Armes", rendre: pageArmes, nombre: () => Object.keys(choix.armes).reduce((t, id) => t + nombreArme(id), 0) },
  ...catalogue.sections.map((section) => ({ id: section.id, nom: section.nom, rendre: () => pageSection(section), nombre: () => nombreSection(section) })),
  { id: "kit", nom: "Kit trickshot", rendre: pageKit, nombre: () => 0 },
  { id: "perso", nom: "Lignes perso", rendre: pagePerso, nombre: () => choix.perso.split("\n").filter(Boolean).length },
  { id: "prereglages", nom: "Préréglages", rendre: pagePrereglages, nombre: () => 0 }
];
const pageActuelle = () => PAGES().find((page) => page.id === location.hash.slice(1)) || PAGES()[0];

function compter() {
  const actuelle = pageActuelle().id;
  const menu = $("#menu");
  if (!menu.children.length) menu.append(...PAGES().map((page) => el("li", {}, el("a", { href: `#${page.id}` }, page.nom))));
  PAGES().forEach((page, i) => {
    const lien = menu.children[i].firstChild;
    if (page.id === actuelle) lien.setAttribute("aria-current", "page"); else lien.removeAttribute("aria-current");
    pastille(lien, page.nombre());
  });
  $("#actif").checked = choix.actif;
  $("#actif-texte").textContent = choix.actif ? "Modifications activées" : "Modifications coupées";
}
function afficherPage() {
  compter();
  $("#page").replaceChildren(...alertes(), ...pageActuelle().rendre());
}
addEventListener("hashchange", () => { afficherPage(); $("#page").scrollTop = 0; });

// --- Elements communs ----------------------------------------------------------------------------
const entete = (titre, texte) => el("div", { class: "entete" }, el("h1", {}, titre), el("p", { class: "doux" }, texte));

// Case de nombre. Vide = valeur du jeu.
function saisie({ valeur, indice = "", unite, min, max, pas, idees, nom, changer }) {
  const liste = idees && el("datalist", { id: `idees-${Math.random().toString(36).slice(2)}` }, idees.map((v) => el("option", { value: v })));
  const champ = el("input", { type: "number", inputmode: "decimal", value: valeur ?? "", placeholder: indice, min, max, step: "any", "aria-label": nom, list: liste?.id });
  const lire = () => (champ.value === "" ? null : Number(champ.value));
  champ.addEventListener("input", () => { if (champ.validity.valid) changer(lire()); });
  // En quittant la case, on ramene la valeur dans les limites.
  champ.addEventListener("change", () => {
    if (champ.value === "" ) return changer(null);
    champ.value = Math.min(max, Math.max(min, Number(champ.value)));
    changer(Number(champ.value));
  });
  champ.addEventListener("keydown", (evenement) => {
    const sens = { ArrowUp: 1, ArrowDown: -1 }[evenement.key];
    if (!sens || champ.value === "") return;
    evenement.preventDefault();
    champ.value = Number(Math.min(max, Math.max(min, Number(champ.value) + sens * pas)).toFixed(4));
    changer(Number(champ.value));
  });
  const boite = el("span", { class: "saisie" }, champ, unite && el("span", { class: "unite" }, unite), liste);
  boite.ecrire = (v) => { champ.value = v ?? ""; };
  return boite;
}
const interrupteur = (coche, changer, ...texte) => el("label", { class: "interrupteur" }, el("input", { type: "checkbox", checked: coche, onchange: (e) => changer(e.target.checked) }), el("span", { class: "piste" }), texte.length > 0 && el("span", {}, ...texte));

// --- Page : reglages rapides ---------------------------------------------------------------------
function pageRapide() {
  const poser = (rapide, famille, valeur) => {
    const groupe = (choix.rapides[rapide.id] ||= {});
    if (valeur === null) delete groupe[famille.id]; else groupe[famille.id] = valeur;
    if (!Object.keys(groupe).length) delete choix.rapides[rapide.id];
    modifier();
  };
  const cellule = (rapide, famille) => {
    const actuelle = choix.rapides[rapide.id]?.[famille.id];
    const nom = `${rapide.nom} : ${famille.nom}`;
    const case_ = el("td", { class: actuelle === undefined ? "" : "actif" });
    const contenu = el("div", { class: "cellule" });
    const bouton = interrupteur(actuelle !== undefined, (oui) => {
      poser(rapide, famille, oui ? rapide.valeur : null);
      case_.replaceWith(cellule(rapide, famille));
    });
    $("input", bouton).setAttribute("aria-label", nom);
    contenu.append(bouton);
    if (rapide.min !== undefined && actuelle !== undefined) {
      contenu.append(saisie({ ...rapide, valeur: actuelle, nom, unite: rapide.unite === "s" ? "s" : null, changer: (v) => { if (v !== null) poser(rapide, famille, v); } }));
    }
    case_.append(contenu);
    return case_;
  };
  const tout = (rapide) => {
    const partout = catalogue.familles.every((f) => choix.rapides[rapide.id]?.[f.id] !== undefined);
    return el("td", {}, el("button", { type: "button", class: "bouton", onclick: () => {
      catalogue.familles.forEach((f) => { if (partout) poser(rapide, f, null); else if (choix.rapides[rapide.id]?.[f.id] === undefined) poser(rapide, f, rapide.valeur); });
      afficherPage();
    } }, partout ? "Tout enlever" : "Mettre partout"));
  };
  return [
    entete("Réglages rapides", "Un clic règle toutes les armes d'une catégorie. Pour régler une arme en détail, va dans Armes : ses réglages passent toujours avant ceux d'ici."),
    el("table", { class: "grille" },
      el("thead", {}, el("tr", {}, el("th", {}, "Catégorie"), catalogue.rapides.map((r) => el("th", { scope: "col" }, r.nom, " ", el("small", {}, r.aide))))),
      el("tbody", {},
        catalogue.familles.map((famille) => el("tr", {}, el("th", { scope: "row" }, famille.nom), catalogue.rapides.map((r) => cellule(r, famille)))),
        el("tr", { class: "toutes" }, el("th", { scope: "row" }), catalogue.rapides.map(tout))))
  ];
}

// --- Page : armes --------------------------------------------------------------------------------
function pageArmes() {
  const simple = (texte) => texte.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const liste = el("div", { class: "liste-armes" });
  const fiche = el("section", {});
  const remplirListe = () => {
    const mots = simple(recherche).split(/\s+/).filter(Boolean);
    const trouvees = catalogue.familles.map((f) => [f, f.armes.filter((a) => mots.every((m) => simple(`${a.nom} ${a.en} ${f.nom}`).includes(m)))]).filter(([, armes]) => armes.length);
    liste.replaceChildren(...trouvees.flatMap(([famille, armes]) => [
      el("h3", {}, famille.nom),
      ...armes.map((a) => pastille(el("button", { type: "button", class: "arme", "data-arme": a.id, "aria-pressed": String(a.id === armeChoisie), onclick: () => { armeChoisie = a.id; rareteChoisie = "toutes"; remplirListe(); remplirFiche(); } },
        el("span", {}, a.nom, el("small", {}, a.en))), nombreArme(a.id)))
    ]), ...(trouvees.length ? [] : [el("p", { class: "doux" }, "Aucune arme trouvée.")]));
  };
  const remplirFiche = () => {
    const famille = catalogue.familles.find((f) => f.armes.some((a) => a.id === armeChoisie));
    const arme = famille.armes.find((a) => a.id === armeChoisie);
    const lire = (rarete, champ) => choix.armes[arme.id]?.[rarete]?.[champ];
    const poser = (champ, valeur) => {
      const parRarete = (choix.armes[arme.id] ||= {});
      const champs = (parRarete[rareteChoisie] ||= {});
      if (valeur === null) delete champs[champ]; else champs[champ] = valeur;
      if (!Object.keys(champs).length) delete parRarete[rareteChoisie];
      if (!Object.keys(parRarete).length) delete choix.armes[arme.id];
      modifier();
      const bouton = $(`[data-arme="${arme.id}"]`, liste);
      if (bouton) pastille(bouton, nombreArme(arme.id));
      pastille($("[aria-pressed=true]", raretes), Object.keys(choix.armes[arme.id]?.[rareteChoisie] || {}).length);
    };
    // Ce que vaut la case quand elle est vide.
    const indice = (champ) => {
      if (rareteChoisie !== "toutes" && lire("toutes", champ.id) !== undefined) return francais(lire("toutes", champ.id));
      const rapide = catalogue.rapides.find((r) => choix.rapides[r.id]?.[famille.id] !== undefined && r.colonnes.includes(champ.colonnes[0]));
      if (rapide) return francais(choix.rapides[rapide.id][famille.id]);
      const connue = arme.v530?.[rareteChoisie]?.[champ.id];
      return connue === undefined ? "du jeu" : francais(connue);
    };
    const raretes = el("div", { class: "raretes", role: "group", "aria-label": "Rareté" }, [{ id: "toutes", nom: "Toutes les raretés" }, ...catalogue.raretes.filter((r) => arme.raretes.includes(r.id))].map((r) =>
      pastille(el("button", { type: "button", class: "rarete", style: r.id === "toutes" ? "" : `--c: var(--${r.id})`, "aria-pressed": String(r.id === rareteChoisie), onclick: () => { rareteChoisie = r.id; remplirFiche(); } }, r.nom),
        Object.keys(choix.armes[arme.id]?.[r.id] || {}).length)));
    fiche.replaceChildren(
      el("div", { class: "fiche-tete" }, el("div", {}, el("h1", {}, arme.nom), el("p", { class: "doux" }, arme.en)),
        el("button", { type: "button", class: "bouton", onclick: () => { delete choix.armes[arme.id]; modifier(); remplirListe(); remplirFiche(); } }, "Remettre d'origine")),
      ...(arme.aTester ? [el("p", { class: "note" }, "Arme à tester : le nom exact de sa ligne de statistiques n'est pas encore confirmé. Si rien ne change en jeu, son nom est différent dans ta version.")] : []),
      ...(arme.note ? [el("p", { class: "note" }, arme.note)] : []),
      raretes,
      ...catalogue.champs.map((groupe) => el("div", { class: "champs" }, el("h3", {}, groupe.groupe), groupe.champs.map((champ) => {
        const valeur = lire(rareteChoisie, champ.id);
        const ligne = el("div", { class: `champ${valeur === undefined ? "" : " actif"}` },
          el("span", {}, champ.nom, champ.aide && el("small", {}, champ.aide)),
          saisie({ ...champ, valeur, indice: indice(champ), nom: `${champ.nom}, ${arme.nom}`, changer: (v) => { classe(ligne, "actif", v !== null); poser(champ.id, v); } }));
        return ligne;
      }))),
      el("p", { class: "doux" }, `Case vide : l'arme garde sa valeur du jeu.${arme.v530 ? " Les nombres grisés sont ceux de la version 5.30." : ""}`));
  };
  remplirListe();
  remplirFiche();
  const champRecherche = el("input", { type: "search", class: "recherche", placeholder: "Chercher une arme", "aria-label": "Chercher une arme", value: recherche, oninput: (e) => { recherche = e.target.value; remplirListe(); } });
  return [el("div", { class: "armes" }, el("div", { class: "liste" }, champRecherche, liste), fiche)];
}

// --- Pages : mouvement, objets, monde ------------------------------------------------------------
function pageSection(section) {
  const ligne = (reglage) => {
    const valeur = choix.jeu[reglage.id];
    const actif = valeur !== undefined;
    const poser = (v) => { if (v === null) delete choix.jeu[reglage.id]; else choix.jeu[reglage.id] = v; modifier(); };
    const element = el("div", { class: `reglage${actif ? " actif" : ""}` });
    element.append(interrupteur(actif, (oui) => {
      poser(oui ? (reglage.type === "bascule" ? true : reglage.depart) : null);
      const nouvelle = ligne(reglage);
      element.replaceWith(nouvelle);
      $("input", nouvelle).focus();
    }, reglage.nom, " ", reglage.en && el("span", { class: "en" }, `(${reglage.en})`)));
    if (reglage.type === "bascule") return element;
    if (!actif) { element.append(el("span", { class: "valeur vide" }, "Valeur du jeu")); return element; }
    const curseur = el("input", { type: "range", min: reglage.min, max: reglage.max, step: reglage.pas, value: valeur, "aria-label": `${reglage.nom}, curseur` });
    const nombre = saisie({ ...reglage, valeur, nom: reglage.nom, changer: (v) => { if (v !== null) { curseur.value = v; poser(v); } } });
    curseur.addEventListener("input", () => { nombre.ecrire(curseur.value); poser(Number(curseur.value)); });
    element.append(el("span", { class: "valeur" }, curseur, nombre));
    return element;
  };
  return [
    entete(section.nom, section.intro),
    ...section.groupes.map((groupe) => el("section", { class: "groupe" }, el("h2", {}, groupe.nom), el("div", {}, groupe.reglages.map(ligne)), groupe.note && el("p", { class: "doux" }, groupe.note)))
  ];
}

// --- Page : kit trickshot ------------------------------------------------------------------------
const PLACES = 5;
async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); } catch {
    const zone = el("textarea", { value: texte });
    document.body.append(zone);
    zone.select();
    const fait = document.execCommand("copy");
    zone.remove();
    if (!fait) throw new Error("Impossible de copier. Ouvre « Voir la commande » et copie-la à la main.");
  }
}
function pageKit() {
  const quantite = (objet) => choix.kit[objet.id] ?? (objet.donne ? objet.nombre : 0);
  const texte = el("pre", { id: "commande-kit" }, commandeKit || "Aucun objet choisi.");
  const retour = el("p", { role: "status", class: "doux" });
  const bouton = el("button", { type: "button", class: "bouton fort grand", onclick: async () => {
    try {
      await (attente ? enregistrer() : envoiEnCours);
      if (!commandeKit) { retour.textContent = "Choisis au moins un objet."; return; }
      await copier(commandeKit);
      retour.textContent = "Commande copiée. En jeu : F8, Ctrl + V, Entrée.";
    } catch (erreur) { retour.textContent = erreur.message; }
  } }, "Copier la commande");

  const groupes = el("div", {});
  const remplir = () => {
    let libres = PLACES;
    groupes.replaceChildren(...catalogue.kit.map((groupe) => el("section", { class: "groupe" }, el("h2", {}, groupe.nom),
      el("div", {}, groupe.objets.map((objet) => {
        const nombre = quantite(objet);
        const poser = (v) => { choix.kit[objet.id] = v; modifier(); };
        const lieu = !nombre || !groupe.places ? null : libres-- > 0 ? "Dans l'inventaire" : "Posé à tes pieds";
        return el("div", { class: `reglage${nombre ? " actif" : ""}`, "data-objet": objet.id },
          interrupteur(nombre > 0, (oui) => { poser(oui ? objet.nombre : 0); remplir(); $(`[data-objet="${objet.id}"] input`, groupes).focus(); }, objet.nom, " ", objet.en && el("span", { class: "en" }, `(${objet.en})`), objet.aTester && el("span", { class: "en" }, " à tester")),
          el("span", { class: "valeur" }, el("span", { class: "doux lieu" }, lieu),
            nombre > 0 && objet.max > 1 && saisie({ valeur: nombre, min: 1, max: objet.max, pas: 1, nom: `${objet.nom}, quantité`, changer: (v) => { if (v !== null) poser(v); } })));
      })), groupe.places && el("p", { class: "doux" }, "Tu as 5 places. Les 5 premiers objets activés vont dans ton inventaire, les autres sont posés à tes pieds."))));
  };
  remplir();

  return [
    entete("Kit trickshot", "Une seule commande qui te donne tout pour tes trickshots : armes, grappin infini, pads, speed boosts, forteresse, glace, failles, munitions et matériaux. Les noms des objets sont ceux de la version 10.40."),
    el("section", { class: "bloc" }, el("div", { class: "rang" }, bouton, retour),
      el("ol", { class: "etapes" },
        el("li", {}, "Clique sur « Copier la commande »."),
        el("li", {}, "En jeu, une fois au sol, appuie sur F8 : la console s'ouvre en bas de l'écran."),
        el("li", {}, "Fais Ctrl + V, puis Entrée. Refais-le quand tu n'as plus rien.")),
      el("p", { class: "doux" }, "La commande vide d'abord ton inventaire. Elle marche sur ton propre serveur (Host). La touche F8 se change dans Reboot, page Backend."),
      el("details", {}, el("summary", {}, "Voir la commande"), texte)),
    groupes
  ];
}

// --- Page : lignes perso -------------------------------------------------------------------------
const TABLES = [
  { nom: "Armes (DataTable)", sorte: "DataTable", table: "/Game/Athena/Items/Weapons/AthenaRangedWeapons", exemples: ["Sniper_Heavy_Athena_SR_Ore_T03", "ReloadTime", "0.5"] },
  { nom: "Gameplay (CurveTable)", sorte: "CurveTable", table: "/Game/Athena/Balance/DataTables/AthenaGameData", exemples: ["Default.KnockGrenade.LaunchVelocity", "0", "5000"] }
];
function pagePerso() {
  const zone = el("textarea", { value: choix.perso, spellcheck: false, "aria-label": "Lignes personnalisées", placeholder: "+DataTable=/Game/Athena/Items/Weapons/AthenaRangedWeapons;RowUpdate;Sniper_Heavy_Athena_SR_Ore_T03;ReloadTime;0.5" });
  const retour = el("p", { class: "doux", role: "status" });
  const verifier = async () => {
    const { lignes, refusees } = await api("POST", "perso", { texte: zone.value });
    choix.perso = lignes.join("\n");
    modifier();
    retour.textContent = refusees.length ? `${refusees.length} ligne(s) ignorée(s), par exemple : ${refusees[0].slice(0, 90)}` : `${lignes.length} ligne(s) prise(s) en compte.`;
  };
  let delai;
  zone.addEventListener("input", () => { clearTimeout(delai); delai = setTimeout(verifier, 400); });
  const ajouter = (texte) => { zone.value = `${zone.value.trimEnd()}\n${texte}`.trimStart(); return verifier(); };

  const table = el("select", { class: "texte" }, TABLES.map((t, i) => el("option", { value: i }, t.nom)));
  const cases = ["Ligne", "Colonne", "Valeur"].map((nom) => ({ nom, champ: el("input", { class: "texte", type: "text", spellcheck: false }) }));
  const exemples = () => cases.forEach((c, i) => { c.champ.placeholder = TABLES[table.value].exemples[i]; });
  table.addEventListener("change", exemples);
  exemples();
  const fichier = el("input", { type: "file", accept: ".ini,.txt", hidden: true, onchange: async () => { if (fichier.files[0]) await ajouter(await fichier.files[0].text()); fichier.value = ""; } });
  return [
    entete("Lignes perso", "Pour ce qui n'est pas dans les autres pages. Tu peux ajouter n'importe quelle ligne CurveTable ou DataTable, ou ouvrir un fichier .ini que tu as déjà."),
    el("section", { class: "bloc" }, el("h2", {}, "Ajouter une ligne"),
      el("form", { onsubmit: (e) => {
        e.preventDefault();
        const valeurs = cases.map((c) => c.champ.value.trim());
        if (valeurs.some((v) => !v)) { retour.textContent = "Remplis les trois cases."; return; }
        const t = TABLES[table.value];
        ajouter(`+${t.sorte}=${t.table};RowUpdate;${valeurs.join(";")}`);
      } },
      el("div", { class: "fabrique" }, el("label", {}, "Table", table), cases.map((c) => el("label", {}, c.nom, c.champ)), el("button", { class: "bouton fort" }, "Ajouter")))),
    el("section", { class: "bloc" }, el("h2", {}, "Tes lignes"), el("p", { class: "doux" }, "Elles passent avant tous les autres réglages."), zone, retour,
      el("div", { class: "rang" }, el("button", { type: "button", class: "bouton", onclick: () => fichier.click() }, "Ouvrir un fichier .ini"), fichier,
        el("button", { type: "button", class: "bouton", onclick: async () => {
          await enregistrer();
          const { texte } = await api("GET", "apercu");
          dialogue("Ce qui est envoyé au jeu", el("pre", {}, texte || "Rien pour l'instant."));
        } }, "Voir ce qui est envoyé au jeu")))
  ];
}

// --- Page : prereglages --------------------------------------------------------------------------
function pagePrereglages() {
  const retour = el("p", { class: "doux", role: "status" });
  const essayer = (action) => async (...args) => { try { await action(...args); } catch (erreur) { retour.textContent = erreur.message; } };
  const liste = el("div", {});
  const remplir = (noms) => liste.replaceChildren(...(noms.length ? noms.map((nom) => el("div", { class: "prereglage" }, el("b", {}, nom),
    el("button", { type: "button", class: "bouton", onclick: essayer(async () => { recevoir(await api("POST", "prereglages/charger", { nom })); annoncer(`« ${nom} » est en place`); }) }, "Utiliser"),
    el("button", { type: "button", class: "bouton", onclick: () => confirmer(`Supprimer « ${nom} » ?`, "Supprimer", essayer(async () => remplir(await api("POST", "prereglages/supprimer", { nom })))) }, "Supprimer")))
    : [el("p", { class: "doux" }, "Tu n'as pas encore de préréglage.")]));
  api("GET", "prereglages").then(remplir, (erreur) => { retour.textContent = erreur.message; });

  const nom = el("input", { class: "texte", type: "text", maxLength: 40, placeholder: "Exemple : Trickshot 7.40" });
  const fichier = el("input", { type: "file", accept: ".json", hidden: true, onchange: essayer(async () => {
    const source = fichier.files[0];
    fichier.value = "";
    if (!source) return;
    let contenu;
    try { contenu = JSON.parse(await source.text()); } catch { throw new Error("Ce fichier n'est pas un préréglage TZK."); }
    if (!contenu || typeof contenu.jeu !== "object" || typeof contenu.armes !== "object") throw new Error("Ce fichier n'est pas un préréglage TZK.");
    recevoir(await api("PUT", "reglages", contenu));
    annoncer(`« ${source.name.replace(/\.json$/i, "")} » est en place`);
  }) });
  return [
    entete("Préréglages", "Garde plusieurs configurations et partage-les : la personne ouvre ton fichier dans son TZK Backend et elle a exactement tes réglages."),
    el("section", { class: "bloc" }, el("h2", {}, "Enregistrer mes réglages actuels"),
      el("form", { class: "rang", onsubmit: essayer(async (e) => {
        e.preventDefault();
        await enregistrer();
        const reponse = await api("POST", "prereglages", { nom: nom.value });
        nom.value = "";
        retour.textContent = `« ${reponse.nom} » est enregistré.`;
        remplir(reponse.liste);
      }) }, el("label", { class: "haut", style: "flex: 1; max-width: 380px" }, "Nom", nom), el("button", { class: "bouton fort", style: "align-self: end; height: 40px" }, "Enregistrer")), retour),
    el("section", { class: "bloc" }, el("h2", {}, "Mes préréglages"), liste),
    el("section", { class: "bloc" }, el("h2", {}, "Partager"), el("p", { class: "doux" }, "Le fichier contient seulement tes réglages, rien sur toi ni sur ton PC."),
      el("div", { class: "rang" },
        el("button", { type: "button", class: "bouton", onclick: () => {
          const lien = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(choix, null, 2)], { type: "application/json" })), download: "reglages-tzk.json" });
          lien.click();
          setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
        } }, "Créer un fichier à partager"),
        el("button", { type: "button", class: "bouton", onclick: () => fichier.click() }, "Ouvrir un fichier reçu"), fichier)),
    el("section", { class: "bloc" }, el("h2", {}, "Repartir de zéro"), el("p", { class: "doux" }, "Enlève tous les réglages. Tes préréglages enregistrés restent."),
      el("button", { type: "button", class: "bouton", onclick: () => confirmer("Enlever tous les réglages ?", "Tout enlever", async () => { recevoir(await api("PUT", "reglages", {})); annoncer("Tous les réglages sont enlevés"); }) }, "Tout enlever"))
  ];
}

// --- Etat de la backend, de Reboot et de Fortnite ------------------------------------------------
const puce = (genre, nom, texte) => el("span", { class: `etat ${genre}` }, el("span", {}, el("b", {}, nom), ` ${texte}`));
const bouton = (texte, action, fort) => el("button", { type: "button", class: `bouton${fort ? " fort" : ""}`, onclick: async (e) => {
  e.target.disabled = true;
  try { await action(); } catch (erreur) { annoncer(erreur.message, true); }
  e.target.disabled = false;
  derniersEtats = "";
  verifierEtat();
} }, texte);

function afficherEtats() {
  const { backend, reboot, jeuOuvert, envoi, lienCoupe } = etat;
  const b = { ok: ["ok", "prête"], demarrage: ["attention", "démarre…"], "port-occupe": ["erreur", "bloquée"], erreur: ["erreur", "en panne"] }[backend.etat];
  const r = lienCoupe ? ["attention", "utilise sa propre backend"] : { lie: ["ok", reboot.ouvert ? "relié et ouvert" : "relié"], "a-lier": ["attention", "pas encore relié"], ouvert: ["attention", "à fermer"], absent: ["erreur", "introuvable"], illisible: ["erreur", "réglages illisibles"] }[reboot.etat];
  const f = envoi?.aJour ? ["ok", `a reçu tes réglages (${envoi.version.toFixed(2)})`] : jeuOuvert && envoi ? ["attention", "à relancer pour appliquer"] : jeuOuvert ? ["attention", "ouvert, rien reçu"] : ["", "fermé"];
  $("#etats").replaceChildren(puce(b[0], "Backend", b[1]), puce(r[0], "Reboot", r[1]), puce(f[0], "Fortnite", f[1]),
    ...(reboot.etat === "lie" && !reboot.ouvert ? [bouton("Ouvrir Reboot Launcher", () => api("POST", "reboot/ouvrir"), true)] : []));
}

function alertes() {
  if (!etat) return [];
  const { backend, reboot, jeuOuvert, envoi, lienCoupe } = etat;
  const alerte = (genre, titre, texte, ...suite) => el("section", { class: `alerte ${genre}` }, el("h3", {}, titre), el("p", {}, texte), ...suite);
  const liste = [];
  if (backend.etat === "port-occupe") {
    liste.push(alerte("erreur", "Une autre backend est déjà ouverte", `${backend.programme && backend.programme !== "inconnu" ? `Le programme ${backend.programme}` : "Un autre programme, peut-être Atlas Backend,"} utilise le port 3551. Ferme-le et TZK Backend prendra sa place tout seul.`));
  } else if (backend.etat === "erreur") {
    liste.push(alerte("erreur", "La backend n'a pas démarré", `${backend.message} Quitte TZK Backend, puis relance-le.`));
  }
  if (lienCoupe) {
    liste.push(alerte("attention", "Reboot n'utilise plus TZK Backend", "Reboot a retrouvé sa propre backend, donc tes réglages ne sont pas appliqués.", el("div", { class: "rang" }, bouton("Relier Reboot à TZK Backend", () => api("POST", "reboot/lier"), true))));
  } else if (reboot.etat === "ouvert") {
    liste.push(alerte("attention", "Ferme Reboot Launcher une seconde", "TZK Backend doit régler sa backend, et il faut qu'il soit fermé pour ça. C'est automatique dès qu'il est fermé, puis tu pourras le rouvrir."));
  } else if (reboot.etat === "absent") {
    const chemin = el("input", { class: "texte", type: "text", placeholder: "C:\\Program Files\\Reboot Launcher", "aria-label": "Dossier de Reboot Launcher", style: "max-width: 460px" });
    liste.push(alerte("erreur", "Reboot Launcher est introuvable", "Installe Reboot Launcher, puis reviens ici. S'il est déjà installé ailleurs, colle son dossier.",
      el("div", { class: "rang" }, chemin, bouton("Utiliser ce dossier", () => api("POST", "reboot/dossier", { chemin: chemin.value }), true), el("a", { href: "https://github.com/Auties00/Reboot-Launcher/releases", target: "_blank", rel: "noreferrer" }, "Télécharger Reboot Launcher"))));
  } else if (reboot.etat === "illisible" || reboot.erreur) {
    liste.push(alerte("erreur", "Impossible de régler Reboot automatiquement", "Ouvre Reboot Launcher, va dans Backend, puis choisis Type : Local et le port 3551."));
  }
  if (jeuOuvert && envoi && !envoi.aJour) {
    liste.push(alerte("attention", "Tes derniers changements ne sont pas encore en jeu", "Ferme Fortnite et le serveur (Host) de Reboot, puis relance les deux."));
  }
  return liste;
}

let derniersEtats = "", echecs = 0, surveillance;
function arreter(titre, texte) {
  clearInterval(surveillance);
  document.body.replaceChildren(el("main", { style: "grid-area: page" }, entete(titre, texte)));
}
async function verifierEtat() {
  try {
    etat = await api("GET", "etat");
    echecs = 0;
  } catch {
    // Trois essais rates : l'appli a ete quittee.
    if (++echecs === 3) arreter("TZK Backend est arrêté", "Tu peux fermer cette fenêtre. Pour l'utiliser à nouveau, relance TZK Backend.");
    return;
  }
  // L'appli a ete rouverte ailleurs : une seule fenetre a la fois, pour ne pas melanger les reglages.
  if (numeroFenetre && etat.fenetre > numeroFenetre) {
    window.close();
    arreter("TZK Backend est ouvert dans une autre fenêtre", "Tu peux fermer celle-ci.");
    return;
  }
  const resume = JSON.stringify([etat.backend, etat.reboot, etat.jeuOuvert, etat.envoi, etat.lienCoupe]);
  if (resume === derniersEtats) return;
  derniersEtats = resume;
  afficherEtats();
  // Ne remplace que les alertes, pour ne pas perdre une case en cours de saisie.
  if (!document.activeElement?.closest(".alerte")) {
    document.querySelectorAll("#page > .alerte").forEach((a) => a.remove());
    $("#page").prepend(...alertes());
  }
}

// --- Fenetres de dialogue ------------------------------------------------------------------------
function dialogue(titre, ...contenu) {
  const boite = $("#dialogue");
  const fermer = el("button", { type: "button", class: "bouton", onclick: () => boite.close() }, "Fermer");
  boite.replaceChildren(el("h2", {}, titre), ...contenu, el("div", { class: "rang" }, fermer));
  boite.showModal();
  return boite;
}
function confirmer(titre, texte, action) {
  const boite = $("#dialogue");
  boite.replaceChildren(el("h2", {}, titre), el("div", { class: "rang" },
    el("button", { type: "button", class: "bouton fort", onclick: async () => { boite.close(); await action(); } }, texte),
    el("button", { type: "button", class: "bouton", onclick: () => boite.close() }, "Annuler")));
  boite.showModal();
}
const lienExterne = (adresse, texte) => el("a", { href: adresse, target: "_blank", rel: "noreferrer" }, texte);

$("[data-action=apropos]").addEventListener("click", () => {
  const suite = etat?.reboot.etat === "lie" ? bouton("Rendre sa backend à Reboot", async () => { await api("POST", "reboot/delier"); $("#dialogue").close(); }) : null;
  dialogue("À propos",
    el("p", {}, `TZK Backend ${catalogue.version}, pour jouer avec Project Reboot. Logiciel libre et gratuit, sous licence GPL-3.0.`),
    el("p", {}, "Construit à partir de ", lienExterne("https://github.com/Lawin0129/LawinServer", "LawinServer"), ", de Lawin. Certains noms de réglages viennent de ", lienExterne("https://github.com/Ralzify/LawinServer-V3", "LawinServer-V3"), " et FortBackend. Police Barlow, de Jeremy Tribby."),
    el("p", { class: "doux" }, "Ce projet n'est lié ni à Epic Games, ni à Project Reboot, ni à ATLAS."),
    ...(suite ? [el("p", {}, suite)] : []));
});
$("[data-action=quitter]").addEventListener("click", () => confirmer("Quitter TZK Backend ?", "Quitter", async () => { await enregistrer(); await api("POST", "quitter"); echecs = 2; verifierEtat(); }));
$("#actif").addEventListener("change", (e) => { choix.actif = e.target.checked; modifier(); });

// --- Demarrage -----------------------------------------------------------------------------------
catalogue = await api("GET", "catalogue");
recevoir(await api("GET", "reglages"));
surveillance = setInterval(verifierEtat, 3000);
verifierEtat();
