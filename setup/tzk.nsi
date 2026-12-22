; Installateur de TZK Backend. Installation pour l'utilisateur actuel, sans droits administrateur.
Unicode true
!include MUI2.nsh
!include LogicLib.nsh

!define NOM "TZK Backend"
!define EXE "TZK Backend.exe"
!define CLASSE "TZKBackendLanceur"
!define CLE "Software\Microsoft\Windows\CurrentVersion\Uninstall\TZKBackend"

Name "${NOM}"
OutFile "${SORTIE}"
InstallDir "$LOCALAPPDATA\Programs\${NOM}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "${NOM} ${VERSION}"

VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${NOM}"
VIAddVersionKey "FileDescription" "Installation de ${NOM}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "GPL-3.0"

!define MUI_ICON "${CONSTRUCTION}\tzk.ico"
!define MUI_UNICON "${CONSTRUCTION}\tzk.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "${CONSTRUCTION}\cote.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "${CONSTRUCTION}\cote.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_BITMAP "${CONSTRUCTION}\haut.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "${CONSTRUCTION}\haut.bmp"

!define MUI_WELCOMEPAGE_TITLE "Installer ${NOM}"
!define MUI_WELCOMEPAGE_TEXT "Change les armes, le bloom, les impulsions et bien plus sur les anciennes saisons de Fortnite.$\r$\n$\r$\nIl te faut aussi Reboot Launcher (Project Reboot). ${NOM} le règle tout seul : ferme-le s'il est ouvert."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "${NOM} est installé"
!define MUI_FINISHPAGE_TEXT "Ouvre ${NOM}, choisis tes réglages, puis lance ta version de Fortnite depuis Reboot Launcher.$\r$\n$\r$\nLaisse ${NOM} ouvert pendant que tu joues : son icône est près de l'horloge."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Ouvrir ${NOM}"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"

; Demande a l'appli ouverte de se fermer, et attend jusqu'a 5 secondes.
!macro FermerAppli
  StrCpy $1 0
  ${Do}
    FindWindow $0 "${CLASSE}"
    ${If} $0 = 0
      ${ExitDo}
    ${EndIf}
    SendMessage $0 ${WM_CLOSE} 0 0 /TIMEOUT=2000
    Sleep 500
    IntOp $1 $1 + 1
  ${LoopUntil} $1 >= 10
!macroend

Section
  !insertmacro FermerAppli
  ; Mise a jour : on repart d'un dossier propre. Les reglages sont ailleurs (%APPDATA%).
  ${If} ${FileExists} "$INSTDIR\${EXE}"
    RMDir /r "$INSTDIR\app"
    RMDir /r "$INSTDIR\backend"
    RMDir /r "$INSTDIR\interface"
    RMDir /r "$INSTDIR\node_modules"
  ${EndIf}
  SetOutPath "$INSTDIR"
  File /r "${CONSTRUCTION}\programme\*.*"
  WriteUninstaller "$INSTDIR\Desinstaller.exe"

  CreateShortCut "$SMPROGRAMS\${NOM}.lnk" "$INSTDIR\${EXE}"
  CreateShortCut "$DESKTOP\${NOM}.lnk" "$INSTDIR\${EXE}"

  WriteRegStr HKCU "${CLE}" "DisplayName" "${NOM}"
  WriteRegStr HKCU "${CLE}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${CLE}" "Publisher" "TZK"
  WriteRegStr HKCU "${CLE}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${CLE}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${CLE}" "UninstallString" '"$INSTDIR\Desinstaller.exe"'
  WriteRegDWORD HKCU "${CLE}" "NoModify" 1
  WriteRegDWORD HKCU "${CLE}" "NoRepair" 1
  SectionGetSize 0 $0
  WriteRegDWORD HKCU "${CLE}" "EstimatedSize" $0
SectionEnd

Section "Uninstall"
  !insertmacro FermerAppli
  ; Rend sa propre backend a Reboot Launcher.
  nsExec::Exec '"$INSTDIR\node.exe" "$INSTDIR\app\main.js" --desinstaller'
  Pop $0
  ${If} $0 != 0
    MessageBox MB_OK|MB_ICONINFORMATION "Reboot Launcher utilise encore le réglage de ${NOM}.$\r$\nDans Reboot : Backend, puis Type : Embedded." /SD IDOK
  ${EndIf}

  Delete "$SMPROGRAMS\${NOM}.lnk"
  Delete "$DESKTOP\${NOM}.lnk"
  ${If} ${FileExists} "$INSTDIR\${EXE}"
    RMDir /r "$INSTDIR"
  ${EndIf}
  DeleteRegKey HKCU "${CLE}"

  MessageBox MB_YESNO|MB_ICONQUESTION "Supprimer aussi tes réglages et tes préréglages ?" /SD IDNO IDNO garder
    RMDir /r "$APPDATA\${NOM}"
  garder:
SectionEnd
