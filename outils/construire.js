// Fabrique l'installateur Windows : node outils/construire.js <chemin de node.exe>
// Option --sans-setup : prepare seulement construction/programme, sans la compression finale.
// Outils necessaires : makensis, MinGW-w64 (x86_64-w64-mingw32-gcc et -windres), Python 3 avec Pillow.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const racine = path.join(__dirname, "..");
const construction = path.join(racine, "construction");
const programme = path.join(construction, "programme");
const { version } = require("../package.json");
const nodeExe = process.argv[2];
if (!nodeExe || !fs.existsSync(nodeExe)) throw new Error("Donne le chemin de node.exe (version Windows x64, depuis nodejs.org).");
const lancer = (commande, args) => execFileSync(commande, args, { cwd: construction, stdio: ["ignore", "pipe", "inherit"] });

fs.rmSync(construction, { recursive: true, force: true });
fs.mkdirSync(programme, { recursive: true });

// Images au format Windows
lancer("python3", ["-c", `
from PIL import Image
import sys
d=sys.argv[1]
a=[Image.open(f"{d}/icone-{n}.png").convert("RGBA") for n in (256,128,64,48,32,24,20,16)]
a[0].save("tzk.ico",sizes=[i.size for i in a],append_images=a[1:])
Image.open(f"{d}/setup-cote.png").convert("RGB").save("cote.bmp")
Image.open(f"{d}/setup-haut.png").convert("RGB").save("haut.bmp")
`, path.join(racine, "outils/images")]);

// Lanceur
const v = version.split(".").join(",") + ",0";
fs.writeFileSync(path.join(construction, "lanceur.rc"), `1 ICON "tzk.ico"
1 VERSIONINFO
FILEVERSION ${v}
PRODUCTVERSION ${v}
BEGIN
  BLOCK "StringFileInfo" BEGIN BLOCK "040C04B0" BEGIN
    VALUE "FileDescription", "TZK Backend"
    VALUE "ProductName", "TZK Backend"
    VALUE "CompanyName", "TZK"
    VALUE "FileVersion", "${version}"
    VALUE "ProductVersion", "${version}"
    VALUE "LegalCopyright", "GPL-3.0"
    VALUE "OriginalFilename", "TZK Backend.exe"
  END END
  BLOCK "VarFileInfo" BEGIN VALUE "Translation", 0x040C, 0x04B0 END
END
`);
lancer("x86_64-w64-mingw32-windres", ["lanceur.rc", "lanceur.o"]);
lancer("x86_64-w64-mingw32-gcc", ["-O2", "-Wall", "-Wextra", "-municode", "-mwindows", "-static", "-s", "-o", path.join(programme, "TZK Backend.exe"), path.join(racine, "setup/lanceur.c"), "lanceur.o"]);

// Programme
for (const dossier of ["app", "backend", "interface", "node_modules"]) fs.cpSync(path.join(racine, dossier), path.join(programme, dossier), { recursive: true });
for (const fichier of ["package.json", "LICENSE", "README.md", "LICENCES.md"]) fs.copyFileSync(path.join(racine, fichier), path.join(programme, fichier));
fs.copyFileSync(nodeExe, path.join(programme, "node.exe"));
fs.copyFileSync(path.join(racine, "setup/LICENCE-Node.txt"), path.join(programme, "LICENCE-Node.txt"));

if (process.argv.includes("--sans-setup")) process.exit(0);

const sortie = path.join(racine, `TZK-Backend-Setup-${version}.exe`);
lancer("makensis", ["-V2", "-INPUTCHARSET", "UTF8", `-DVERSION=${version}`, `-DCONSTRUCTION=${construction}`, `-DSORTIE=${sortie}`, path.join(racine, "setup/tzk.nsi")]);
console.log(sortie, `${(fs.statSync(sortie).size / 1048576).toFixed(1)} Mo`);
