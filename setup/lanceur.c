// TZK Backend.exe : demarre l'appli (node.exe app\main.js) sans fenetre noire
// et affiche une icone pres de l'horloge pour la rouvrir ou la quitter.
#define _WIN32_WINNT 0x0A00
#include <windows.h>
#include <shellapi.h>
#include <wchar.h>

#define NOM L"TZK Backend"
#define CLASSE L"TZKBackendLanceur"
#define WM_ICONE (WM_APP + 1)
#define WM_FINI (WM_APP + 2)
enum { MENU_OUVRIR = 1, MENU_QUITTER };

static WCHAR dossier[MAX_PATH];
static HANDLE groupe, appli;
static NOTIFYICONDATAW icone;
static UINT barreRecreee;

// Lance node.exe app\main.js. Si l'appli tourne deja, elle ouvre juste sa fenetre.
static HANDLE lancerAppli(BOOL dansGroupe) {
    WCHAR exe[MAX_PATH + 32], commande[2 * MAX_PATH + 64];
    STARTUPINFOW demarrage = { .cb = sizeof demarrage };
    PROCESS_INFORMATION infos;
    swprintf(exe, ARRAYSIZE(exe), L"%ls\\node.exe", dossier);
    swprintf(commande, ARRAYSIZE(commande), L"\"%ls\" \"%ls\\app\\main.js\"", exe, dossier);
    if (!CreateProcessW(exe, commande, NULL, NULL, FALSE, CREATE_NO_WINDOW | CREATE_SUSPENDED, NULL, dossier, &demarrage, &infos)) return NULL;
    if (dansGroupe) AssignProcessToJobObject(groupe, infos.hProcess);
    ResumeThread(infos.hThread);
    CloseHandle(infos.hThread);
    return infos.hProcess;
}

static void ouvrirFenetre(void) {
    HANDLE demande = lancerAppli(FALSE);
    if (demande) CloseHandle(demande);
}

static void ajouterIcone(HWND fenetre) {
    icone.cbSize = sizeof icone;
    icone.hWnd = fenetre;
    icone.uID = 1;
    icone.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP;
    icone.uCallbackMessage = WM_ICONE;
    icone.hIcon = LoadImageW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(1), IMAGE_ICON, GetSystemMetrics(SM_CXSMICON), GetSystemMetrics(SM_CYSMICON), LR_SHARED);
    wcscpy(icone.szTip, NOM);
    Shell_NotifyIconW(NIM_ADD, &icone);
}

static void afficherMenu(HWND fenetre) {
    POINT souris;
    HMENU menu = CreatePopupMenu();
    AppendMenuW(menu, MF_STRING, MENU_OUVRIR, L"Ouvrir " NOM);
    AppendMenuW(menu, MF_STRING, MENU_QUITTER, L"Quitter");
    SetMenuDefaultItem(menu, MENU_OUVRIR, FALSE);
    GetCursorPos(&souris);
    SetForegroundWindow(fenetre);
    TrackPopupMenu(menu, TPM_RIGHTBUTTON, souris.x, souris.y, 0, fenetre, NULL);
    DestroyMenu(menu);
}

static LRESULT CALLBACK surMessage(HWND fenetre, UINT message, WPARAM w, LPARAM l) {
    if (message == WM_ICONE) {
        if (LOWORD(l) == WM_LBUTTONUP) ouvrirFenetre();
        if (LOWORD(l) == WM_RBUTTONUP) afficherMenu(fenetre);
        return 0;
    }
    if (message == barreRecreee && barreRecreee) { Shell_NotifyIconW(NIM_ADD, &icone); return 0; }
    if (message == WM_COMMAND && LOWORD(w) == MENU_OUVRIR) { ouvrirFenetre(); return 0; }
    if ((message == WM_COMMAND && LOWORD(w) == MENU_QUITTER) || message == WM_CLOSE || message == WM_FINI) { DestroyWindow(fenetre); return 0; }
    if (message == WM_DESTROY) { Shell_NotifyIconW(NIM_DELETE, &icone); PostQuitMessage(0); return 0; }
    return DefWindowProcW(fenetre, message, w, l);
}

static VOID CALLBACK surFin(PVOID fenetre, BOOLEAN expire) { (void)expire; PostMessageW((HWND)fenetre, WM_FINI, 0, 0); }

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE precedente, PWSTR ligne, int affichage) {
    (void)precedente; (void)ligne; (void)affichage;
    GetModuleFileNameW(NULL, dossier, MAX_PATH);
    *wcsrchr(dossier, L'\\') = 0;

    CreateMutexW(NULL, FALSE, L"Local\\TZKBackendLanceur");
    if (GetLastError() == ERROR_ALREADY_EXISTS) { ouvrirFenetre(); return 0; }

    // Quitter le lanceur ferme l'appli, mais ni Reboot Launcher ni la fenetre qu'elle a ouverts.
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION limites = { 0 };
    limites.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE | JOB_OBJECT_LIMIT_SILENT_BREAKAWAY_OK;
    groupe = CreateJobObjectW(NULL, NULL);
    SetInformationJobObject(groupe, JobObjectExtendedLimitInformation, &limites, sizeof limites);

    appli = lancerAppli(TRUE);
    if (!appli) {
        MessageBoxW(NULL, L"TZK Backend n'a pas pu d\u00e9marrer. R\u00e9installe-le avec le setup.", NOM, MB_ICONERROR);
        return 1;
    }

    WNDCLASSW classe = { .lpfnWndProc = surMessage, .hInstance = instance, .lpszClassName = CLASSE };
    RegisterClassW(&classe);
    barreRecreee = RegisterWindowMessageW(L"TaskbarCreated");
    HWND fenetre = CreateWindowW(CLASSE, NOM, 0, 0, 0, 0, 0, NULL, NULL, instance, NULL);
    ajouterIcone(fenetre);

    HANDLE attente;
    RegisterWaitForSingleObject(&attente, appli, surFin, fenetre, INFINITE, WT_EXECUTEONLYONCE);

    MSG message;
    while (GetMessageW(&message, NULL, 0, 0) > 0) { TranslateMessage(&message); DispatchMessageW(&message); }

    DWORD code = STILL_ACTIVE;
    GetExitCodeProcess(appli, &code);
    if (code == STILL_ACTIVE) {
        // Quitter demande depuis l'icone ou par l'installateur.
        TerminateProcess(appli, 0);
        WaitForSingleObject(appli, 3000);
    } else if (code != 0) {
        MessageBoxW(NULL, L"TZK Backend s'est arr\u00eat\u00e9 \u00e0 cause d'une erreur.\n\nLe d\u00e9tail est dans %APPDATA%\\TZK Backend\\journal.txt", NOM, MB_ICONERROR);
    }
    return 0;
}
