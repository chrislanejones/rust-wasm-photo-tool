// Functions the app puts in front of each short script it hands to KWin.
// Zones are KWin's own tiles, so Shift+drag, the highlight and saving are KDE's.

function tellApp(method, ...args) {
    callDBus("org.mousecompanion", "/Companion", "org.mousecompanion.Companion", method, ...args);
}

// KWin's lists are not full JavaScript arrays, so Array.from() copies them first.
function zonesOf(tile) {
    const inside = Array.from(tile.tiles);
    return inside.length === 0 ? [tile] : inside.reduce((all, t) => all.concat(zonesOf(t)), []);
}

// The zones of a screen on the current desktop, left to right.
function zonesOn(screen) {
    return zonesOf(workspace.rootTile(screen, workspace.currentDesktop))
        .sort((a, b) => a.absoluteGeometry.x - b.absoluteGeometry.x
                     || a.absoluteGeometry.y - b.absoluteGeometry.y);
}

function rebuild(root, widths) {
    while (root.tiles.length > 0) root.tiles[0].remove();
    root.split(1); // 1 = side by side
    while (root.tiles.length < widths.length) root.tiles[root.tiles.length - 1].split(1);
    // Zones start too narrow on the right, so place them from the left edge.
    let left = 0;
    widths.forEach((width, i) => {
        root.tiles[i].relativeGeometry = { x: left, y: 0, width: width, height: 1 };
        left += width;
    });
}

// Sets the zones of one screen on every virtual desktop not listed in doneDesktops.
function applyLayout(screenName, screenKey, widths, doneDesktops) {
    const screen = Array.from(workspace.screens).find(s => s.name === screenName);
    if (!screen) return;
    const applied = [];
    for (const desktop of Array.from(workspace.desktops)) {
        if (doneDesktops.includes(desktop.id)) continue;
        rebuild(workspace.rootTile(screen, desktop), widths);
        applied.push(desktop.id);
    }
    tellApp("LayoutApplied", screenKey, applied.join(" "));
}

function center(rect) {
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

function neighbour(screen, step) {
    const here = center(screen.geometry).x;
    return Array.from(workspace.screens)
        .filter(s => (center(s.geometry).x - here) * step > 0)
        .sort((a, b) => (center(a.geometry).x - center(b.geometry).x) * step)[0];
}

function halfTile(step) {
    if (step < 0) workspace.slotWindowQuickTileLeft();
    else workspace.slotWindowQuickTileRight();
}

// True when KDE already has the window in the half of its screen on that side.
function inHalf(window, step) {
    const area = workspace.clientArea(KWin.MaximizeArea, window.output, workspace.currentDesktop);
    const frame = window.frameGeometry;
    const edge = step < 0 ? frame.x - area.x : area.x + area.width - frame.x - frame.width;
    return Math.abs(edge) < 2 && Math.abs(frame.width - area.width / 2) < 2;
}

function putInZone(window, zone) {
    window.setMaximize(false, false);
    window.tile = zone;
}

// Moves the active window one zone left (-1) or right (+1). Screens without
// zones keep KDE's normal left and right halves.
function moveToZone(step, zonedScreens) {
    const window = workspace.activeWindow;
    if (!window || !window.normalWindow || !window.moveable) return;
    const hasZones = screen => zonedScreens.includes(screen.name);
    const next = neighbour(window.output, step);

    if (hasZones(window.output)) {
        const zones = zonesOn(window.output);
        const at = zones.indexOf(window.tile);
        if (at < 0) {
            // Not in a zone yet: the zone the window is mostly over.
            const x = center(window.frameGeometry).x;
            const distance = zone => Math.abs(center(zone.absoluteGeometry).x - x);
            return putInZone(window, zones.sort((a, b) => distance(a) - distance(b))[0]);
        }
        if (zones[at + step]) return putInZone(window, zones[at + step]);
        if (!next) return;
    } else if (!next || !hasZones(next) || !inHalf(window, step)) {
        return halfTile(step);
    }

    // Over the edge, onto the near side of the next screen.
    workspace.sendClientToScreen(window, next);
    if (!hasZones(next)) return halfTile(-step);
    const zones = zonesOn(next);
    putInZone(window, step > 0 ? zones[0] : zones[zones.length - 1]);
}

// Used when the popup is pinned open and focus has to go back by itself.
function focusPrevious() {
    const windows = Array.from(workspace.stackingOrder).filter(w =>
        w.normalWindow && !w.minimized && w.resourceClass != "mouse-companion");
    if (windows.length) workspace.activeWindow = windows[windows.length - 1];
}
