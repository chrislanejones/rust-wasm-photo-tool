# Mouse Companion

A small window that opens at your mouse pointer on KDE Plasma, like Win+V on
Windows. Written in C++ with Qt, for Arch and CachyOS. It needs Plasma 6 on
Wayland, which is the default there.

| Tab | What it does | Key |
| --- | --- | --- |
| Clipboard | Everything you copied: text, pictures, files. Search, pin, paste | Win+V |
| Emoji | Type a word, press Enter, it lands in your text | Win+. |
| Zones | Splits each monitor into columns, like FancyZones | Win+← and Win+→ |
| Text | Reads the words in scanned PDFs and pictures | Win+Shift+T to snip the screen |
| Quick settings | Keep awake, shortcut keys, how much to remember | |

## Install

```bash
sudo pacman -S --needed base-devel git
```

Then, in this folder:

```bash
cd arch && makepkg -si
```

Open **Mouse Companion** from the app menu once. It starts by itself after that.
KDE already uses some of these keys, so the window asks before taking them:
click **Use them here**.

To remove it: `sudo pacman -R mouse-companion`. Your history is in
`~/.local/share/mouse-companion` and settings in `~/.config/mouse-companion`.
KDE's own keys come back from System Settings, Keyboard, Shortcuts.

## Good to know

- **Zones.** A super-wide monitor is set to thirds the first time it is plugged
  in. Other screens are left alone. Hold Shift while dragging a window to drop it
  in a zone. These are KDE's own tiles, so a layout you draw by hand (Win+T) is kept.
- **Scanned PDFs.** Right-click one in Dolphin and choose **Extract text**, or drop
  it on the Text tab. **Save searchable PDF** makes a copy with selectable words.
  Nothing leaves your computer.
- **Snips** use Spectacle: draw a box, press Enter, and the words are copied. To skip
  Enter, turn on capture-on-release in Spectacle's settings.
- **Passwords** copied from KeePassXC and other managers that mark them are never
  recorded. Anything else you copy is kept, readable only by your user, until it is
  pushed out by newer copies or you clear it. **Pause** stops recording.
- **Shift+Enter** or Shift+click pastes without formatting. **Ctrl+P** pins, **Delete**
  deletes, **Ctrl+1** to **Ctrl+5** switch tabs, and **Esc** closes.
- **Keep awake** cannot stop a laptop sleeping when you shut the lid.
- Other languages for reading pictures: install `tesseract-data-spa` and so on.

## Working on it

```bash
cmake -B build && cmake --build build && ctest --test-dir build
```

Pasting only works from the installed copy, because KWin checks the app's launcher
file before letting it press keys.

| File | Holds |
| --- | --- |
| `src/app.cpp` | Joins everything up: pasting, shortcuts, zones, tray |
| `src/popup.cpp`, `src/*page.cpp` | The window, and one file per tab |
| `data/companion.js` | Runs inside KWin: opens the window at the pointer |
| `data/zones.js` | Runs inside KWin: builds zones and moves windows |

A new tab is a `Page` class, one `addTab` line in `src/popup.cpp`, and a name in the
`Tab` list in `src/app.h`. The emoji list comes from
[emojibase](https://github.com/milesj/emojibase) (MIT); `tools/make-emoji.mjs` rebuilds it.
