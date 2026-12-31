#pragma once
#include "awake.h"
#include "history.h"
#include "keyboard.h"
#include "kwin.h"

#include <QKeySequence>
#include <QObject>
#include <QStringList>
#include <functional>

class Ocr;
class Popup;
class QAction;
class QScreen;
class QSystemTrayIcon;

enum class Tab { Clipboard, Emoji, Zones, Text, Settings };

struct Shortcut {
    QAction *action;
    QKeySequence wanted;
};

// Owns the parts and joins them up. The scriptable slots are its D-Bus interface,
// used by the KWin scripts and by a second "mouse-companion --emoji" command.
class App : public QObject
{
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.mousecompanion.Companion")
public:
    App();
    ~App() override;

    History history;
    Awake awake;
    KWin kwin;

    void pasteClip(const QString &id, bool plainText);
    void pasteEmoji(const QString &symbol);
    void copyText(const QString &text);
    void notify(const QString &title, const QString &text);

    // Zones. A layout is widths such as "1 1 1"; empty means KDE's normal halves.
    QString layoutOf(const QScreen *screen) const;
    void setLayout(QScreen *screen, const QString &layout);

    const QList<Shortcut> &shortcuts() const { return m_shortcuts; }
    QKeySequence keysFor(const Shortcut &shortcut) const; // empty when something else has them
    bool ownsAllShortcuts() const;
    void takeShortcuts();

    bool recordingPaused() const { return m_paused; }
    void setRecordingPaused(bool paused);
    bool startsAtLogin() const;
    void setStartsAtLogin(bool on);

public Q_SLOTS:
    Q_SCRIPTABLE void Show(int tab);
    Q_SCRIPTABLE void Snip();
    Q_SCRIPTABLE void ReadFiles(const QStringList &files);
    // Called by data/companion.js and data/zones.js
    Q_SCRIPTABLE void FocusReturned(const QString &windowClass);
    Q_SCRIPTABLE void LayoutApplied(const QString &screenKey, const QString &desktops);
    Q_SCRIPTABLE void DesktopsChanged();

private:
    void clipboardChanged();
    void paste(QMimeData *mime);
    void pressPaste(const QString &windowClass);
    void applyZones(QScreen *screen);
    void applyAllZones();
    QStringList zonedScreens() const;
    void addShortcut(const QString &id, const QString &text, const QKeySequence &keys, std::function<void()> run);
    void makeTray();

    Keyboard m_keyboard;
    Popup *m_popup = nullptr;
    QSystemTrayIcon *m_tray = nullptr;
    QList<Shortcut> m_shortcuts;
    QString m_current;   // id of the clip that is on the clipboard now
    QString m_restore;   // clip to put back after an emoji was pasted
    bool m_pastePending = false;
    bool m_paused = false;
    bool m_snipping = false;
    QTimer m_pasteFallback;
};
