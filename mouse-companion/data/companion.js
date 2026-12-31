// Runs inside KWin for as long as Mouse Companion is open.
// Wayland apps cannot see the pointer or place their own windows, so KWin does
// both here: the popup opens at the pointer, and the app is told when the window
// you were typing in has focus again, so it knows when to paste.

const APP = "mouse-companion";
const POPUP_TITLE = "Mouse Companion";
let popupHadFocus = false;

function tellApp(method, ...args) {
    callDBus("org.mousecompanion", "/Companion", "org.mousecompanion.Companion", method, ...args);
}

function isPopup(window) {
    return window && window.resourceClass == APP && window.caption == POPUP_TITLE;
}

function openAtPointer(window) {
    const pointer = workspace.cursorPos;
    const screen = workspace.screenAt(pointer) || workspace.activeScreen;
    const area = workspace.clientArea(KWin.PlacementArea, screen, workspace.currentDesktop);
    const size = window.frameGeometry;
    const gap = 12;

    // Below and right of the pointer, flipped to the other side at a screen edge.
    let x = pointer.x + gap;
    let y = pointer.y + gap;
    if (x + size.width > area.x + area.width) x = pointer.x - gap - size.width;
    if (y + size.height > area.y + area.height) y = pointer.y - gap - size.height;
    x = Math.max(area.x, Math.min(x, area.x + area.width - size.width));
    y = Math.max(area.y, Math.min(y, area.y + area.height - size.height));

    window.frameGeometry = {
        x: Math.round(x), y: Math.round(y), width: size.width, height: size.height
    };
    window.keepAbove = true;
    window.skipTaskbar = true;
    window.skipPager = true;
    window.skipSwitcher = true;
    workspace.activeWindow = window;
}

workspace.windowAdded.connect(window => {
    if (isPopup(window)) openAtPointer(window);
});

workspace.windowActivated.connect(window => {
    if (isPopup(window)) {
        popupHadFocus = true;
    } else if (window && popupHadFocus) {
        popupHadFocus = false;
        tellApp("FocusReturned", String(window.resourceClass));
    }
});

// A new virtual desktop starts with KDE's own layout, so the app re-applies yours.
workspace.desktopsChanged.connect(() => tellApp("DesktopsChanged"));
