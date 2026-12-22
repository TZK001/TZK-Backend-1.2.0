// Cree les images TZK (icone, installateur, lobby du jeu) a partir des logos .svg.
// Besoin de Playwright. A relancer seulement si le logo change.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const lire = (nom) => fs.readFileSync(path.join(__dirname, nom), "utf8");
const police = (nom) => fs.readFileSync(path.join(__dirname, "../interface/polices", nom)).toString("base64");
const logo = lire("logo.svg");
const nu = lire("../interface/logo.svg");
const petit = lire("logo-petit.svg");
const uri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

// Fond rouge sombre traverse par des trajectoires paralleles a la diagonale du Z.
const fond = (l, h, clair = false) => {
    const traits = [0.12, 0.3, 0.47, 0.66, 0.83, 0.97].map((x, i) => {
        const bas = l * x - h * 0.12, haut = bas + h * 0.62, e = Math.max(2, l * [0.004, 0.018, 0.003, 0.03, 0.005, 0.012][i]);
        return `<path d="M${bas} ${h * 1.05} h${e} L${haut + e} ${-h * 0.05} h${-e} Z" fill="#ff2f38" opacity="${[0.35, 0.16, 0.5, 0.12, 0.4, 0.2][i]}"/>`;
    }).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="${clair ? "#c21a26" : "#4a0d14"}"/><stop offset="1" stop-color="${clair ? "#5a0c14" : "#14060a"}"/></linearGradient></defs><rect width="${l}" height="${h}" fill="url(#g)"/>${traits}</svg>`;
};
const page = (l, h, { image, largeur = 0, texte = "", clair, bord = "", bas = 0 }) => `<style>
@font-face{font-family:B;font-weight:700;src:url(data:font/woff2;base64,${police("barlow-condensed-latin-700-normal.woff2")})}
*{margin:0;box-sizing:border-box}body{width:${l}px;height:${h}px;overflow:hidden;background:url(${uri(fond(l, h, clair))}) 0 0/100% 100%;display:flex;flex-direction:column;align-items:center;justify-content:center;${bord};padding-bottom:${bas}px}
p{font:700 ${Math.round(largeur * 0.2)}px/1 B;color:#fdf5f3;margin-top:${Math.round(largeur * 0.04)}px}</style>${image ? `<img src="${uri(image)}" style="width:${largeur}px">` : ""}${texte ? `<p>${texte}</p>` : ""}`;

const JEU = path.join(__dirname, "../backend/public/images");
const IMAGES = [
    ["tzk-s.png", 256, 256, { image: nu, largeur: 200 }], ["tzk-carre.png", 384, 384, { image: nu, largeur: 300 }],
    ["tzk-serveur.png", 900, 900, { image: nu, largeur: 660 }], ["tzk-large.png", 1200, 630, { image: nu, largeur: 460, texte: "TZK Backend" }],
    ["motd.png", 1920, 1080, { image: nu, largeur: 760, texte: "TZK Backend", clair: true }], ["motd-s.png", 1024, 512, { image: nu, largeur: 380, texte: "TZK Backend", clair: true }],
    ["seasonx.png", 2048, 1024, {}], ["darklobbybg.png", 2048, 1024, {}], ["lightlobbybg.png", 2048, 1024, { clair: true }],
    ["poster_back.png", 750, 1080, { bord: "border:16px solid #fdf5f3" }], ["poster_front.png", 750, 1080, { image: nu, largeur: 540, bord: "border:16px solid #fdf5f3" }],
    ["square_poster.png", 800, 800, { image: nu, largeur: 580, clair: true }], ["tournament_view_background.png", 1560, 1024, { clair: true }]
];

(async () => {
    const navigateur = await chromium.launch();
    const feuille = await navigateur.newPage();
    const prendre = async (fichier, l, h, html, transparent = false) => {
        await feuille.setViewportSize({ width: l, height: h });
        await feuille.setContent(html);
        await feuille.evaluate(() => document.fonts.ready);
        await feuille.screenshot({ path: fichier, omitBackground: transparent });
    };
    for (const [nom, l, h, choix] of IMAGES) await prendre(path.join(JEU, nom), l, h, page(l, h, choix));
    const icone = (svg, n) => `<style>*{margin:0}</style><img width="${n}" height="${n}" style="display:block" src="${uri(svg)}">`;
    for (const n of [256, 128, 64, 48, 32, 24, 20, 16]) await prendre(path.join(__dirname, "images", `icone-${n}.png`), n, n, icone(n <= 32 ? petit : logo, n), true);
    fs.copyFileSync(path.join(__dirname, "images/icone-256.png"), path.join(__dirname, "../interface/logo-256.png"));
    // Images de l'installateur (converties en .bmp par construire.js)
    await prendre(path.join(__dirname, "images", "setup-cote.png"), 164, 314, page(164, 314, { image: nu, largeur: 128, bas: 90 }));
    await prendre(path.join(__dirname, "images", "setup-haut.png"), 150, 57, page(150, 57, { image: nu, largeur: 52 }));
    await navigateur.close();
})();
