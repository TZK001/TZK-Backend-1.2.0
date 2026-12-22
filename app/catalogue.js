// Tout ce que TZK Backend sait modifier.
//
// CurveTable : une valeur de gameplay du jeu (force d'une impulsion, taille d'une pile...).
// DataTable  : les statistiques d'une arme, une ligne par rarete et une colonne par statistique.
// Les noms de tables, de lignes et de colonnes sont ceux de Fortnite. Si une version du jeu
// n'a pas l'arme ou la valeur demandee, elle ignore simplement la ligne.

const JEU = "/Game/Athena/Balance/DataTables/AthenaGameData";
const ARMES = "/Game/Athena/Items/Weapons/AthenaRangedWeapons";
const INFINI = 99999999999999;

// nombre(id, nom, cle(s), [min, max, pas], valeur de depart, options)
const nombre = (id, nom, cles, [min, max, pas], depart, options = {}) =>
    ({ id, nom, type: "nombre", cles: [].concat(cles), min, max, pas, depart, table: JEU, ...options });
// bascule(id, nom, cle(s), valeur envoyee quand c'est active, options)
const bascule = (id, nom, cles, valeur, options = {}) =>
    ({ id, nom, type: "bascule", cles: [].concat(cles), valeur, table: JEU, ...options });

const FORCE = [0, 30000, 50];
const PILE = [1, 9999, 1];
const POURCENT = [0, 100, 1];
const apparition = (id, nom, cle) =>
    nombre(id, nom, [`Default.${cle}.MinSpawnPercent`, `Default.${cle}.MaxSpawnPercent`], POURCENT, 100, { unite: "%" });

const SECTIONS = [
    {
        id: "mouvement", nom: "Mouvement",
        intro: "Tout ce qui te propulse : impulsions, pistolet à silex, grappins, pads et planeur.",
        groupes: [
            { nom: "Armes qui propulsent", reglages: [
                nombre("silex", "Pistolet à silex : recul sur toi", "Default.PistolFlintlock.KnockMagSelf", FORCE, 5000, { en: "Flint-Knock" }),
                nombre("dub", "Fusil Dub : recul sur toi", "Default.Dub.KnockMagSelf", FORCE, 5000, { en: "The Dub" })
            ] },
            { nom: "Grenades", reglages: [
                nombre("impulsion", "Grenade à impulsion : force", "Default.KnockGrenade.LaunchVelocity", FORCE, 5000, { en: "Impulse" }),
                nombre("impulsion-vehicule", "Grenade à impulsion : force sur les véhicules", "Default.KnockGrenade.LaunchVelocity.Vehicle", FORCE, 5000),
                nombre("onde", "Grenade à onde de choc : force", "Default.ShockwaveGrenade.LaunchVelocity", FORCE, 5000, { en: "Shockwave" }),
                bascule("onde-murs", "Onde de choc : ne casse plus les constructions", "Default.ShockwaveGrenade.ShouldDestroyStructure", 0),
                nombre("glace", "Grenade glaciale : force", "Default.IceGrenade.LaunchVelocity", FORCE, 5000, { en: "Chiller" }),
                nombre("glace-vitesse", "Pieds gelés : vitesse de marche", "Default.IceGrenade.WalkSpeedMultiplier", [0, 10, 0.1], 1.5, { unite: "×" })
            ] },
            { nom: "Grappins", reglages: [
                nombre("grappin-jules", "Lance-grappin de Jules : vitesse", "Default.GrapplingHoot.Speed", FORCE, 10000, { en: "Jules' Glider Gun" }),
                bascule("grappin-jules-planeur", "Lance-grappin de Jules : sans planeur", "Default.GrapplingHoot.DisableGliderDeploy", 1)
            ], note: "Le nombre de tirs et la cadence du grappin classique et de celui de Batman se règlent dans Armes, catégorie Grappins." },
            { nom: "Pads et rebonds", reglages: [
                nombre("plateforme", "Plateforme de lancement : force", "Default.Launchpad.LaunchStrength", FORCE, 5000, { en: "Launch Pad" }),
                nombre("rebond-sol", "Rebondisseur au sol : vitesse", "Default.BouncePad.Floor.Player.MaxVelocity", FORCE, 5000, { en: "Bouncer" }),
                nombre("rebond-mur", "Rebondisseur au mur : vitesse", "Default.BouncePad.Wall.Player.MaxLateralVelocity", FORCE, 5000),
                nombre("rebond-sol-vehicule", "Rebondisseur au sol : véhicules", "Default.BouncePad.Floor.Vehicle.MaxLateralVelocity", FORCE, 5000),
                nombre("rebond-mur-vehicule", "Rebondisseur au mur : véhicules", "Default.BouncePad.Wall.Vehicle.MaxLateralVelocity", FORCE, 5000)
            ] },
            { nom: "Coussin gonflable", reglages: [
                nombre("coussin", "Force horizontale", "Default.AppleSun.LaunchVelocity.HorizontalLaunch", FORCE, 5000, { en: "Crash Pad" }),
                bascule("coussin-infini", "Ne disparaît jamais", "Default.AppleSun.Lifespan", INFINI),
                bascule("coussin-murs", "Ne casse plus les constructions", "Default.AppleSun.EnvironmentDamage", 0),
                nombre("coussin-vehicule-xy", "Véhicules : poussée à l'horizontale", "Default.AppleSun.LaunchVelocity.VehicleMultiplierXY", [0, 50, 0.1], 2, { unite: "×" }),
                nombre("coussin-vehicule-z", "Véhicules : poussée vers le haut", "Default.AppleSun.LaunchVelocity.VehicleMultiplierZ", [0, 50, 0.1], 2, { unite: "×" }),
                nombre("coussin-projectile-xy", "Projectiles : poussée à l'horizontale", "Default.AppleSun.LaunchVelocity.ProjectileMultiplierXY", [0, 50, 0.1], 2, { unite: "×" }),
                nombre("coussin-projectile-z", "Projectiles : poussée vers le haut", "Default.AppleSun.LaunchVelocity.ProjectileMultiplierZ", [0, 50, 0.1], 2, { unite: "×" })
            ] },
            { nom: "Failles, cube et geysers", reglages: [
                nombre("faille-hauteur", "Faille : hauteur de téléportation", "Default.Rift.TeleportHeight", [0, 200000, 500], 50000, { en: "Rift-To-Go" }),
                bascule("faille-infinie", "Faille portable : reste ouverte", "Default.Rift.Item.ActiveDuration", INFINI),
                nombre("cube", "Cube : force du rebond", "Default.Cube.Impulseamount", FORCE, 5000),
                nombre("geyser-xy", "Geyser runique : force horizontale", "Default.RuneVent.LaunchXYVelocity", FORCE, 5000, { en: "Rune vent" }),
                nombre("geyser-z", "Geyser runique : force vers le haut", "Default.RuneVent.LaunchZVelocity", FORCE, 5000)
            ] },
            { nom: "Planeur", reglages: [
                nombre("planeur-vitesse", "Planeur redéployé : vitesse", "Default.ParachuteControlGliderRedeploy.MaxLateralSpeed", [0, 20000, 50], 3000)
            ] }
        ]
    },
    {
        id: "objets", nom: "Objets",
        intro: "Munitions, matériaux, soins et objets spéciaux.",
        groupes: [
            { nom: "Munitions : taille des piles", reglages: [
                nombre("mun-lourdes", "Balles lourdes (sniper)", "Default.Ammo.MaxStackAmount.Heavy", PILE, 999),
                nombre("mun-moyennes", "Balles moyennes", "Default.Ammo.MaxStackAmount.Medium", PILE, 999),
                nombre("mun-legeres", "Balles légères", "Default.Ammo.MaxStackAmount.Light", PILE, 999),
                nombre("mun-cartouches", "Cartouches", "Default.Ammo.MaxStackAmount.Shells", PILE, 999)
            ] },
            { nom: "Matériaux : taille des piles", reglages: [
                nombre("bois", "Bois", "Default.MaxStack.Resources.Wood", PILE, 999),
                nombre("brique", "Brique", "Default.MaxStack.Resources.Stone", PILE, 999),
                nombre("metal", "Métal", "Default.MaxStack.Resources.Metal", PILE, 999)
            ] },
            { nom: "Bouclier et soins", reglages: [
                nombre("mini-soin", "Petite potion : bouclier rendu", "Default.ShieldSmallAmount", [0, 100, 1], 50),
                bascule("mini-max", "Petite potion : monte jusqu'à 100", "Default.ShieldSmallCap", 100),
                nombre("mini-pile", "Petite potion : taille de la pile", "Default.Consumables.MaxStackAmount.SmallShield", [1, 999, 1], 10),
                nombre("grosse-soin", "Grande potion : bouclier rendu", "Default.ShieldPotion.ShieldHealAmount", [0, 100, 1], 100),
                nombre("bandage-soin", "Bandage : vie rendue", "Default.Bandage.HealAmount", [0, 100, 1], 50),
                bascule("bandage-max", "Bandage : soigne jusqu'à 100", "Default.Bandage.HealCap", 1),
                nombre("slurp", "Jus de Slurp : soin à chaque palier", "Default.PurpleStuff.EffectiveHealthPerTick", [0, 100, 1], 5),
                nombre("eclabousse", "Chug Splash : soin", "Default.ChillBronco.MaxHeal", [0, 100, 1], 50),
                nombre("poisson", "Poisson : soin", "Default.Flopper.Heal", [0, 100, 1], 50),
                nombre("poisson-slurp", "Poisson Slurp : soin", "Default.FlopperEffective.Heal", [0, 100, 1], 100),
                nombre("deadpool", "Pistolets de Deadpool : vie volée", "Default.Donut.LifeStealMult", [0, 10, 0.1], 1, { unite: "×" })
            ] },
            { nom: "Objets spéciaux", reglages: [
                nombre("boogie-saut", "Bombe Boogie : hauteur de saut", "Default.DanceGrenade.JumpMultiplier", [0, 50, 0.1], 3, { unite: "×" }),
                nombre("boogie-duree", "Bombe Boogie : durée", "Default.DanceGrenade.Duration", [0, 120, 0.5], 10, { unite: "s" }),
                nombre("boogie-pile", "Bombe Boogie : taille de la pile", "Default.Consumables.MaxStackAmount.BoogieBomb", [1, 999, 1], 10),
                bascule("poisson-saut", "Poisson sauteur : effet illimité", "Default.HopFlopper.Duration", INFINI, { en: "Hop Flopper" }),
                bascule("jerrican", "Jerrican : n'explose pas tout seul", ["Default.PetrolPickup.FuseTime.Min", "Default.PetrolPickup.FuseTime.Max"], INFINI)
            ] }
        ]
    },
    {
        id: "monde", nom: "Monde",
        intro: "La tempête, la carte et les véhicules.",
        groupes: [
            { nom: "Partie", reglages: [
                bascule("tempete", "La tempête ne fait pas de dégâts", "Default.SafeZone.Damage", 0),
                bascule("double-pompe", "Double pompe : pas d'attente entre deux armes", [], 0, { moteur: "Weapon.TryToFireRestrictedByTypeCooldowns=0", en: "Double pump" }),
                bascule("edition", "Éditer les constructions neutres", "AllowNeutralEditing", 1),
                bascule("sable", "Pas de sable mouvant", "Default.Sand.Enabled", 0),
                nombre("eau", "Saison 13 : niveau de l'eau", [], [0, 7, 1], 0, { evenement: "eau" })
            ] },
            { nom: "Véhicules : chance d'apparition", reglages: [
                apparition("v-choppa", "Choppa (hélicoptère)", "Choppa"),
                apparition("v-avion", "Avion X-4", "BiPlane"),
                apparition("v-boule", "Baller (la boule)", "HamsterBall"),
                apparition("v-quad", "Quad", "QuadBike"),
                apparition("v-golf", "Voiturette", "GolfCart"),
                apparition("v-hover", "Hoverboard", "HoverBoard"),
                apparition("v-bateau", "Bateau à moteur", "Boat"),
                apparition("v-canon", "Canon pirate", "Cannon"),
                apparition("v-caddie", "Caddie", "ShoppingCart"),
                apparition("v-voiture", "Voitures", "Valet")
            ] }
        ]
    }
];

const RARETES = [
    { id: "C", nom: "Commun" }, { id: "UC", nom: "Atypique" }, { id: "R", nom: "Rare" },
    { id: "VR", nom: "Épique" }, { id: "SR", nom: "Légendaire" }
];

// Un champ regroupe une ou plusieurs colonnes de la table des armes.
const CHAMPS = [
    { groupe: "Dégâts", champs: [
        { id: "degats", nom: "Dégâts", colonnes: ["DmgPB", "DmgMid", "DmgLong", "DmgMaxRange"], idees: [1, 50, 100, 200, 9999], min: 0, max: 100000, pas: 1, aide: "À toutes les distances" },
        { id: "tete", nom: "Tir à la tête", colonnes: ["DamageZone_Critical"], idees: [1, 2, 5, 10], min: 0, max: 1000, pas: 0.1, unite: "×" },
        { id: "murs", nom: "Dégâts aux constructions", colonnes: ["EnvDmgPB", "EnvDmgMid", "EnvDmgLong", "EnvDmgMaxRange"], idees: [0, 100, 1000, 99999], min: 0, max: 100000, pas: 1 }
    ] },
    { groupe: "Tir et rechargement", champs: [
        { id: "recharge", nom: "Temps de rechargement", colonnes: ["ReloadTime"], idees: [0.1, 0.5, 1, 2], min: 0.05, max: 60, pas: 0.05, unite: "s" },
        { id: "chargeur", nom: "Taille du chargeur", colonnes: ["ClipSize"], idees: [1, 5, 30, 100, 999], min: 1, max: 9999, pas: 1, entier: true },
        { id: "cadence", nom: "Cadence de tir", colonnes: ["FiringRate"], idees: [0.5, 1, 5, 10, 20], min: 0.05, max: 60, pas: 0.05, unite: "tirs/s" },
        { id: "balles", nom: "Balles par tir", colonnes: ["BulletsPerCartridge"], idees: [1, 5, 10], min: 1, max: 100, pas: 1, entier: true },
        { id: "cout", nom: "Munitions utilisées par tir", colonnes: ["AmmoCostPerFire"], idees: [0, 1], min: 0, max: 100, pas: 1, entier: true }
    ] },
    { groupe: "Précision", champs: [
        { id: "bloom", nom: "Bloom sans viser", colonnes: ["Spread"], idees: [0], min: 0, max: 50, pas: 0.05, aide: "0 = tout droit" },
        { id: "bloom-visee", nom: "Bloom en visant", colonnes: ["SpreadDownsights"], idees: [0], min: 0, max: 50, pas: 0.05, aide: "0 = tout droit" },
        { id: "bloom-saut", nom: "Bloom en l'air", colonnes: ["AthenaJumpingFallingSpreadMultiplier"], idees: [0, 1], min: 0, max: 50, pas: 0.05, unite: "×" },
        { id: "bloom-course", nom: "Bloom en courant", colonnes: ["AthenaSprintingSpreadMultiplier"], idees: [0, 1], min: 0, max: 50, pas: 0.05, unite: "×" },
        { id: "recul-haut", nom: "Recul vertical", colonnes: ["RecoilVert"], idees: [0], min: 0, max: 100, pas: 0.1 },
        { id: "recul-cote", nom: "Recul horizontal", colonnes: ["RecoilHoriz"], idees: [0], min: 0, max: 100, pas: 0.1 },
        { id: "visee", nom: "Temps pour viser", colonnes: ["ADSTransitionInTime"], idees: [0.05, 0.2], min: 0, max: 10, pas: 0.01, unite: "s" }
    ] },
    { groupe: "Projection et portée", champs: [
        { id: "projection", nom: "Projection de la cible", colonnes: ["KnockbackMagnitude", "MidRangeKnockbackMagnitude", "LongRangeKnockbackMagnitude"], idees: [0, 1000, 5000, 20000], min: 0, max: 100000, pas: 50 },
        { id: "projection-angle", nom: "Angle de projection", colonnes: ["KnockbackZAngle"], idees: [0, 20, 45, 90], min: -90, max: 90, pas: 1, unite: "°" },
        { id: "portee", nom: "Portée maximum", colonnes: ["RngMax"], idees: [50000, 200000], min: 0, max: 1000000, pas: 500 }
    ] }
];

const TOUTES = ["C", "UC", "R", "VR", "SR"];
const arme = (id, nom, en, ligne, raretes, options = {}) => ({ id, nom, en, ligne, raretes, ...options });
const aTester = { aTester: true }; // nom de ligne deduit du nom de l'objet, pas encore vu dans une table du jeu

const FAMILLES = [
    { id: "snipers", nom: "Snipers", armes: [
        arme("verrou", "Fusil de sniper à verrou", "Bolt-Action Sniper", "Sniper_BoltAction_Scope_Athena", TOUTES),
        arme("lourd", "Sniper lourd", "Heavy Sniper", "Sniper_Heavy_Athena", ["R", "VR", "SR"]),
        arme("chasse", "Fusil de chasse", "Hunting Rifle", "Sniper_NoScope_Athena", ["UC", "R", "VR", "SR"]),
        arme("silencieux", "Sniper à silencieux", "Suppressed Sniper", "Sniper_BoltAction_Scope_Suppressed_Athena", ["R", "VR", "SR"]),
        arme("semi", "Sniper semi-automatique", "Semi-Auto Sniper", "Sniper_Standard_Scope_Athena", ["VR", "SR"]),
        arme("tempete", "Sniper chasse-tempête", "Storm Scout", "Sniper_Weather_Athena", ["VR", "SR"]),
        arme("chasseur", "Sniper à verrou de chasseur", "Hunter Bolt-Action", "Sniper_BoltAction_Hunter_Athena", TOUTES),
        arme("boom", "Sniper Boom", "Boom Sniper", "Sniper_Heavy_Boom_Athena", ["SR"])
    ] },
    { id: "assaut", nom: "Fusils d'assaut", armes: [
        arme("ar", "Fusil d'assaut", "AR / SCAR", "Assault_Auto_Athena", TOUTES),
        arme("ar-silencieux", "Fusil d'assaut à silencieux", "Suppressed AR", "Assault_Auto_Suppressed_Athena", ["VR", "SR"], { v530: {
            VR: { degats: 32, tete: 2, murs: 32, recharge: 2.185, chargeur: 30, cadence: 5.5, balles: 1, bloom: 0.3, "bloom-visee": 0.5, "recul-haut": 3.325, "recul-cote": 0.25, projection: 100 },
            SR: { degats: 33, tete: 2, murs: 33, recharge: 2.07, chargeur: 30, cadence: 5.5, balles: 1, bloom: 0.3, "bloom-visee": 0.5, "recul-haut": 3.15, "recul-cote": 0.25, projection: 100 } } }),
        arme("infanterie", "Fusil d'infanterie", "Infantry Rifle", "Assault_Infantry_Athena", ["C", "UC", "R"], { v530: {
            C: { degats: 34, tete: 2, murs: 34, recharge: 2.53, chargeur: 8, cadence: 5, balles: 1, bloom: 1.2, "bloom-visee": 0, "recul-haut": 7.15, "recul-cote": 0.2, projection: 100 },
            UC: { degats: 36, tete: 2, murs: 36, recharge: 2.415, chargeur: 8, cadence: 5, balles: 1, bloom: 1.2, "bloom-visee": 0, "recul-haut": 6.825, "recul-cote": 0.2, projection: 100 },
            R: { degats: 38, tete: 2, murs: 38, recharge: 2.3, chargeur: 8, cadence: 5, balles: 1, bloom: 1.2, "bloom-visee": 0, "recul-haut": 6.5, "recul-cote": 0.2, projection: 100 } } }),
        arme("infanterie-lunette", "Fusil d'infanterie à lunette", "Scoped Infantry", "Assault_Infantry_Scoped_Athena", ["VR", "SR"], { v530: {
            VR: { degats: 42, tete: 2, murs: 42, recharge: 2.185, chargeur: 20, cadence: 4, balles: 1, bloom: 1.2, "bloom-visee": 0, "recul-haut": 6.175, "recul-cote": 0.2, projection: 100 },
            SR: { degats: 44, tete: 2, murs: 44, recharge: 2.07, chargeur: 20, cadence: 4, balles: 1, bloom: 1.2, "bloom-visee": 0, "recul-haut": 5.85, "recul-cote": 0.2, projection: 100 } } }),
        arme("minigun", "Minigun", "Minigun", "Assault_LMG_Athena", ["VR", "SR"]),
        arme("rafale", "Fusil d'assaut à rafales", "Burst AR", "Assault_SemiAuto_Athena", TOUTES, aTester),
        arme("ar-lunette", "Fusil d'assaut à lunette", "Scoped AR", "Assault_Surgical_Athena", ["R", "VR", "SR"], aTester),
        arme("ar-lourd", "Fusil d'assaut lourd", "Heavy AR", "Assault_Heavy_Athena", TOUTES, aTester),
        arme("mitrailleuse", "Mitrailleuse légère", "LMG", "Assault_LMGSAW_Athena", ["R", "VR", "SR"], aTester)
    ] },
    { id: "pompes", nom: "Fusils à pompe", armes: [
        arme("pompe", "Fusil à pompe", "Pump", "Shotgun_Standard_Athena", TOUTES),
        arme("tactique", "Fusil à pompe tactique", "Tac Shotgun", "Shotgun_SemiAuto_Athena", TOUTES),
        arme("pompe-lourd", "Fusil à pompe lourd", "Heavy Shotgun", "Shotgun_SlugFire_Athena", ["VR", "SR"]),
        arme("double-canon", "Fusil à double canon", "Double Barrel", "Shotgun_Break_Athena", ["VR", "SR"]),
        arme("combat", "Fusil à pompe de combat", "Combat Shotgun", "Shotgun_Combat_Athena", ["UC", "R", "VR", "SR"]),
        arme("tambour", "Fusil à pompe à tambour", "Drum Shotgun", "Shotgun_AutoDrum_Athena", ["C", "UC", "R"]),
        arme("charge", "Fusil à pompe à charge", "Charge Shotgun", "Shotgun_Charge_Athena", TOUTES),
        arme("dragon", "Souffle du dragon", "Dragon's Breath", "Shotgun_Break_Dragon_Athena", ["VR", "SR"]),
        arme("levier", "Fusil à pompe à levier", "Lever Action", "Shotgun_Swing_Athena", TOUTES),
        arme("frappeur", "Fusil à pompe Striker", "Striker Pump", "Shotgun_Pump_Striker_Athena", TOUTES)
    ] },
    { id: "pistolets", nom: "Pistolets et PM", armes: [
        arme("silex", "Pistolet à silex", "Flint-Knock", "Pistol_Flintlock_Athena", ["C", "UC"], { note: "Pour voler plus haut, change plutôt « recul sur toi » dans Mouvement." }),
        arme("pm-tactique", "PM tactique", "Tactical SMG", "Pistol_Scavenger_Athena", ["UC", "R", "VR"]),
        arme("canon-main", "Canon à main", "Deagle", "Pistol_HandCannon_Athena", ["VR", "SR"], aTester),
        arme("pistolet", "Pistolet", "Pistol", "Pistol_SemiAuto_Athena", TOUTES, aTester),
        arme("six-coups", "Six-coups", "Six Shooter", "Pistol_SixShooter_Athena", ["UC", "R", "VR"], aTester),
        arme("pm", "Pistolet-mitrailleur", "SMG", "Pistol_AutoHeavyPDW_Athena", TOUTES, aTester),
        arme("pm-rapide", "PM à tir rapide", "Rapid Fire SMG", "Pistol_RapidFireSMG_Athena", ["C", "UC", "R"], aTester),
        arme("pm-rafale", "PM à rafales", "Burst SMG", "Pistol_BurstSMG_Athena", TOUTES, aTester),
        arme("double-pistolets", "Double pistolets", "Dual Pistols", "DualPistol_SemiAuto_Athena", ["R", "VR"], aTester)
    ] },
    { id: "explosifs", nom: "Explosifs", armes: [
        arme("roquettes", "Lance-roquettes", "Rocket Launcher", "Launcher_Rocket_Athena", ["UC", "R", "VR", "SR"]),
        arme("grenades", "Lance-grenades", "Grenade Launcher", "Launcher_Grenade_Athena", ["R", "VR", "SR"]),
        arme("quadri", "Quadrilanceur", "Quad Launcher", "Launcher_Military_Athena", ["VR", "SR"], { v530: {
            VR: { degats: 80, tete: 1, murs: 315, recharge: 4.75, chargeur: 4, cadence: 0.8, balles: 1, bloom: 2.5, "bloom-visee": 1, "recul-haut": 4.275, "recul-cote": 1.5, projection: 800 },
            SR: { degats: 84, tete: 1, murs: 330, recharge: 4.5, chargeur: 4, cadence: 0.8, balles: 1, bloom: 2.5, "bloom-visee": 1, "recul-haut": 4.05, "recul-cote": 1.5, projection: 800 } } }),
        arme("enclume", "Lance-roquettes Enclume", "Anvil Launcher", "Launcher_Anvil_Athena", ["R", "VR", "SR"])
    ] },
    { id: "grappins", nom: "Grappins", armes: [
        arme("grappin", "Grappin", "Grappler", "Special_HookGun_Athena", ["SR"]),
        arme("batman", "Grappin de Batman", "Batman's Grapnel Gun", "Special_BadgerGrape_Athena", ["SR"]),
        arme("grappin-aventure", "Grappin (versions récentes)", "Grappler, newer builds", "Adventure_Special_HookGun_Athena", ["SR"])
    ] }
];

// Lignes en plus pour le tir droit : meme arme, autre nom selon la version du jeu.
const LIGNES_EN_PLUS = {
    snipers: ["Sniper_BoltAction_Scope_Athena_C_Ore_T03", "Sniper_Heavy_Athena_UR_Ore_T03", "Sniper_Standard_Scope_Athena_HighTier_VR_Ore_T03", "Sniper_Standard_Scope_Athena_HighTier_SR_Ore_T03", "Sniper_Standard_Scope_Athena_UC_Ore_T03", "Sniper_Standard_Scope_Athena_R_Ore_T03", "WaffleTruck_Sniper_DragonBreath"]
};

// Reglages rapides : appliques a toute une categorie d'armes d'un coup.
const COLONNES_BLOOM = ["Spread", "SpreadDownsights", "StandingStillSpreadMultiplier", "AthenaCrouchingSpreadMultiplier", "AthenaJumpingFallingSpreadMultiplier", "AthenaSprintingSpreadMultiplier", "AthenaSlidingSpreadMultiplier", "MinSpeedForSpreadMultiplier", "MaxSpeedForSpreadMultiplier"];
const RAPIDES = [
    { id: "droit", nom: "Tir droit", en: "Straight bloom", aide: "Enlève tout le bloom : la balle part exactement là où tu vises.", colonnes: COLONNES_BLOOM, valeur: 0 },
    { id: "sans-recul", nom: "Sans recul", en: "No recoil", aide: "L'arme ne monte plus quand tu tires.", colonnes: ["RecoilVert", "RecoilHoriz", "AthenaRecoilMagnitudeMin", "AthenaRecoilMagnitudeMax", "AthenaRecoilRollMagnitudeMin", "AthenaRecoilRollMagnitudeMax"], valeur: 0 },
    { id: "recharge", nom: "Rechargement express", en: "Fast reload", aide: "Le même temps de rechargement pour toute la catégorie.", colonnes: ["ReloadTime"], valeur: 0.3, min: 0.05, max: 60, pas: 0.05, unite: "s" },
    { id: "chargeur", nom: "Gros chargeur", en: "Big clip", aide: "La même taille de chargeur pour toute la catégorie.", colonnes: ["ClipSize"], valeur: 100, min: 1, max: 9999, pas: 1, unite: "balles", entier: true }
];

// Kit trickshot : une seule commande "cheat" qui donne tout. Les noms sont ceux des objets de la 10.40.
// "places" : armes et objets qui prennent une des 5 places. Les suivants sont poses au sol.
const objet = (id, nom, en, code, nombre, options = {}) => ({ id, nom, en, code, nombre, max: 99, donne: true, ...options });
const option = { donne: false };
const pile = { max: 999 };
const KIT = [
    { nom: "Armes et objets", places: true, objets: [
        objet("scar", "SCAR légendaire", "Assault Rifle", "WID_Assault_AutoHigh_Athena_SR_Ore_T03", 1, { max: 1 }),
        objet("sniper", "Sniper à verrou légendaire", "Bolt-Action", "WID_Sniper_BoltAction_Scope_Athena_SR_Ore_T03", 1, { max: 1 }),
        objet("silex", "Pistolet à silex", "Flint-Knock", "WID_Pistol_Flintlock_Athena_UC", 1, { max: 1 }),
        // Grappin du mode temporaire "Slide" : munitions infinies. Le classique sert de secours.
        objet("grappin", "Grappin infini", "Infinite Grappler", "WID_Hook_Gun_Slide", 1, { max: 1 }),
        objet("choc", "Grenades à onde de choc", "Shockwave", "Athena_ShockGrenade", 6),
        objet("faille", "Failles portables", "Rift-To-Go", "Athena_Rift_Item", 2),
        objet("impulsion", "Grenades à impulsion", "Impulse", "Athena_KnockGrenade", 9),
        objet("glace", "Grenades glaciales", "Chiller Grenade", "Athena_IceGrenade", 6),
        objet("forteresse", "Forteresse portable légendaire", "Port-a-Fortress", "Athena_SuperTowerGrenade_A", 1, { max: 1 }),
        objet("lourd", "Sniper lourd légendaire", "Heavy Sniper", "WID_Sniper_Heavy_Athena_SR_Ore_T03", 1, { max: 1 }),
        objet("ballons", "Ballons", "Balloons", "Athena_Balloons_Consumable", 10),
        objet("grappin-classique", "Grappin classique", "10 tirs, si le grappin infini n'apparaît pas", "WID_Hook_Gun_VR_Ore_T03", 1, { max: 1, ...option }),
        objet("chasse", "Fusil de chasse", "Hunting Rifle", "WID_Sniper_NoScope_Athena_R_Ore_T03", 1, { max: 1, ...option }),
        objet("silencieux", "Sniper à silencieux légendaire", "Suppressed Sniper", "WID_Sniper_Suppressed_Scope_Athena_SR_Ore_T03", 1, { max: 1, ...option }),
        objet("boogie", "Bombes Boogie", "Boogie Bomb", "Athena_DanceGrenade", 10, option),
        objet("fort", "Forts portables", "Port-a-Fort", "Athena_TowerGrenade", 5, option),
        objet("potions", "Grandes potions de bouclier", "Shield Potion", "Athena_Shields", 3, option)
    ] },
    { nom: "Pads et pièges", objets: [
        objet("pad", "Tremplins", "Launch Pad", "TID_Floor_Player_Launch_Pad_Athena", 20),
        objet("rebond", "Bouncers", "Bouncer", "TID_Context_BouncePad_Athena", 20),
        objet("boost", "Speed boosts, les flèches jaunes", "Speed Boost", "TID_Floor_SpeedBoost", 20),
        objet("saut-cote", "Pads directionnels", "Directional Jump Pad", "TID_Floor_Player_Jump_Pad_Free_Direction_Athena", 20),
        objet("saut-haut", "Pads vers le haut", "Upward Jump Pad", "TID_Floor_Player_Jump_Pad_Athena", 20),
        objet("piege-glace", "Pièges de glace", "Chiller", "TID_Context_Freeze_Athena", 20)
    ] },
    { nom: "Munitions et matériaux", objets: [
        objet("mun-lourdes", "Balles lourdes", "sniper", "AthenaAmmoDataBulletsHeavy", 999, pile),
        objet("mun-moyennes", "Balles moyennes", "SCAR", "AthenaAmmoDataBulletsMedium", 999, pile),
        objet("mun-legeres", "Balles légères", "PM, pistolets", "AthenaAmmoDataBulletsLight", 999, pile),
        objet("mun-cartouches", "Cartouches", "fusils à pompe", "AthenaAmmoDataShells", 999, pile),
        objet("bois", "Bois", "", "WoodItemData", 999, pile),
        objet("brique", "Brique", "", "StoneItemData", 999, pile),
        objet("metal", "Métal", "", "MetalItemData", 999, pile)
    ] }
];

module.exports = { ARMES, SECTIONS, RARETES, CHAMPS, FAMILLES, LIGNES_EN_PLUS, RAPIDES, KIT };
