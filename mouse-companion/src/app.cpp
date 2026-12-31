#include "app.h"

#include "ocr.h"
#include "popup.h"

#include <KGlobalAccel>
#include <KGlobalShortcutInfo>
#include <KSystemClipboard>
#include <QAction>
#include <QApplication>
#include <QDir>
#include <QFileInfo>
#include <QMenu>
#include <QProcess>
#include <QScreen>
#include <QSettings>
#include <QStandardPaths>
#include <QSystemTrayIcon>
#include <QTemporaryFile>

App::App()
    : history(QStandardPaths::writableLocation(QStandardPaths::GenericDataLocation) + "/mouse-companion")
{
    QSettings settings;
    history.setLimit(settings.value("history/limit", 200).toInt());
    history.setKeepAfterRestart(settings.value("history/keep", true).toBool());
    m_paused = settings.value("history/paused", false).toBool();

    if (!kwin.start())
        qWarning("KWin did not answer, so the popup cannot follow the pointer and zones will not work.");

    connect(KSystemClipboard::instance(), &KSystemClipboard::changed, this, [this](QClipboard::Mode mode) {
        if (mode == QClipboard::Clipboard)
            clipboardChanged();
    });

    addShortcut("clipboard", tr("Clipboard history"), QKeySequence("Meta+V"), [this] { Show(int(Tab::Clipboard)); });
    addShortcut("emoji", tr("Emoji picker"), QKeySequence("Meta+."), [this] { Show(int(Tab::Emoji)); });
    addShortcut("snip", tr("Copy text from the screen"), QKeySequence("Meta+Shift+T"), [this] { Snip(); });
    addShortcut("zone-left", tr("Move window one zone left"), QKeySequence("Meta+Left"),
                [this] { kwin.moveToZone(-1, zonedScreens()); });
    addShortcut("zone-right", tr("Move window one zone right"), QKeySequence("Meta+Right"),
                [this] { kwin.moveToZone(1, zonedScreens()); });

    // Normally KWin says when focus is back. This covers it never saying so.
    m_pasteFallback.setSingleShot(true);
    m_pasteFallback.setInterval(500);
    connect(&m_pasteFallback, &QTimer::timeout, this, [this] { pressPaste({}); });

    m_popup = new Popup(*this);
    makeTray();

    applyAllZones();
    connect(qApp, &QGuiApplication::screenAdded, this, [this](QScreen *screen) {
        // Give KWin a moment to finish setting up a monitor that was just plugged in.
        QTimer::singleShot(1500, screen, [this, screen] { applyZones(screen); });
    });

    if (!settings.contains("startup/chosen"))
        setStartsAtLogin(true);
}

App::~App()
{
    delete m_popup;
}

// --- Clipboard ---------------------------------------------------------------

void App::clipboardChanged()
{
    const auto *mime = KSystemClipboard::instance()->mimeData(QClipboard::Clipboard);
    if (!mime || mime->formats().isEmpty() || mime->hasFormat(History::OwnMark))
        return;
    m_current = m_paused ? QString() : history.record(mime);
}

void App::pasteClip(const QString &id, bool plainText)
{
    const auto *clip = history.find(id);
    if (!clip)
        return;
    auto *mime = history.mimeFor(*clip, plainText);
    history.touch(id);
    m_current = id;
    m_restore.clear();
    paste(mime);
}

void App::pasteEmoji(const QString &symbol)
{
    auto *mime = new QMimeData;
    mime->setText(symbol);
    mime->setData(History::OwnMark, "1");
    if (m_keyboard.available()) {
        // Pasting an emoji should not cost you what you had copied. Klipper is
        // asked to skip it too, with the mark it honours.
        mime->setData("x-kde-passwordManagerHint", "secret");
        m_restore = m_current;
    }
    paste(mime);
}

void App::paste(QMimeData *mime)
{
    KSystemClipboard::instance()->setMimeData(mime, QClipboard::Clipboard);
    if (!m_keyboard.available()) {
        m_popup->hide();
        notify(tr("Copied"), tr("Press Ctrl+V to paste it."));
        return;
    }
    m_pastePending = true;
    m_pasteFallback.start();
    if (m_popup->pinned())
        kwin.focusPrevious();
    else
        m_popup->hide();
}

void App::FocusReturned(const QString &windowClass)
{
    if (m_pastePending) // a short wait, so the window has taken the keyboard
        QTimer::singleShot(40, this, [this, windowClass] { pressPaste(windowClass); });
}

void App::pressPaste(const QString &windowClass)
{
    if (!m_pastePending)
        return;
    m_pastePending = false;
    m_pasteFallback.stop();
    m_keyboard.paste(windowClass);
    if (m_restore.isEmpty())
        return;
    QTimer::singleShot(800, this, [this, id = std::exchange(m_restore, {})] {
        // Only if nothing else was copied or pasted in the meantime.
        if (const auto *clip = history.find(id); clip && id == m_current && !m_pastePending)
            KSystemClipboard::instance()->setMimeData(history.mimeFor(*clip), QClipboard::Clipboard);
    });
}

void App::copyText(const QString &text)
{
    auto *mime = new QMimeData;
    mime->setText(text);
    if (!m_paused)
        m_current = history.record(mime);
    mime->setData(History::OwnMark, "1");
    KSystemClipboard::instance()->setMimeData(mime, QClipboard::Clipboard);
}

void App::setRecordingPaused(bool paused)
{
    m_paused = paused;
    QSettings().setValue("history/paused", paused);
}

// --- Text from the screen and from files -------------------------------------

void App::Snip()
{
    if (m_snipping)
        return;
    m_popup->hide();
    const auto file = QStandardPaths::writableLocation(QStandardPaths::RuntimeLocation) + "/mouse-companion-snip.png";
    QFile::remove(file);

    m_snipping = true;
    auto *spectacle = new QProcess(this);
    connect(spectacle, &QProcess::errorOccurred, this, [this, spectacle](QProcess::ProcessError error) {
        if (error == QProcess::FailedToStart) {
            m_snipping = false;
            spectacle->deleteLater();
            notify(tr("Cannot take a snip"), tr("Install Spectacle, KDE's screenshot tool."));
        }
    });
    connect(spectacle, &QProcess::finished, this, [this, spectacle, file] {
        m_snipping = false;
        spectacle->deleteLater();
        const QImage image(file);
        QFile::remove(file);
        if (image.isNull()) // Esc was pressed
            return;
        auto *ocr = new Ocr(this);
        connect(ocr, &Ocr::finished, this, [this](const QString &text) {
            if (text.isEmpty()) {
                notify(tr("No text found"), tr("Try a tighter box around the words."));
                return;
            }
            copyText(text);
            notify(tr("Text copied"), text.left(200));
        });
        connect(ocr, &Ocr::failed, this, [this](const QString &why) { notify(tr("Could not read that"), why); });
        ocr->readImage(image);
    });
    spectacle->start("spectacle", {"--background", "--nonotify", "--region", "--output", file});
}

void App::ReadFiles(const QStringList &files)
{
    m_popup->open(Tab::Text);
    m_popup->readFiles(files);
}

// --- Zones -------------------------------------------------------------------

static QString zoneKey(const QScreen *screen)
{
    return "zones/" + KWin::screenKey(screen);
}

QString App::layoutOf(const QScreen *screen) const
{
    const auto saved = QSettings().value(zoneKey(screen) + "/layout");
    if (saved.isValid())
        return saved.toString();
    // A super-wide monitor starts in thirds; anything else is left alone.
    const auto size = screen->size();
    return size.width() >= 2.2 * size.height() ? "1 1 1" : "";
}

void App::setLayout(QScreen *screen, const QString &layout)
{
    QSettings settings;
    settings.setValue(zoneKey(screen) + "/layout", layout);
    settings.remove(zoneKey(screen) + "/done");
    applyZones(screen);
}

void App::applyZones(QScreen *screen)
{
    const auto widths = KWin::parseWidths(layoutOf(screen));
    if (widths.isEmpty())
        return;
    // Each desktop is set once. After that KWin keeps it, with any change you
    // make by hand, and windows stay in their zones when the monitor comes back.
    const auto done = zoneKey(screen) + "/done/" + screen->name();
    kwin.applyLayout(screen->name(), done, widths, QSettings().value(done).toStringList());
}

void App::applyAllZones()
{
    for (auto *screen : QGuiApplication::screens())
        applyZones(screen);
}

void App::LayoutApplied(const QString &screenKey, const QString &desktops)
{
    if (desktops.isEmpty() || !screenKey.startsWith("zones/"))
        return;
    QSettings settings;
    settings.setValue(screenKey, settings.value(screenKey).toStringList() + desktops.split(' '));
}

void App::DesktopsChanged()
{
    applyAllZones();
}

QStringList App::zonedScreens() const
{
    QStringList names;
    for (const auto *screen : QGuiApplication::screens()) {
        if (!layoutOf(screen).isEmpty())
            names << screen->name();
    }
    return names;
}

// --- Shortcuts ---------------------------------------------------------------

// What else in KDE answers to these keys. KDE lets two apps register the same
// ones without complaint, and then only one of them hears the key.
static bool usedElsewhere(const QKeySequence &keys)
{
    const auto holders = KGlobalAccel::globalShortcutsByKey(keys);
    return std::any_of(holders.cbegin(), holders.cend(), [](auto &holder) {
        return holder.componentUniqueName() != QCoreApplication::applicationName();
    });
}

void App::addShortcut(const QString &id, const QString &text, const QKeySequence &keys, std::function<void()> run)
{
    auto *action = new QAction(text, this);
    action->setObjectName(id);
    connect(action, &QAction::triggered, this, run);
    m_shortcuts << Shortcut{action, keys};

    auto *accel = KGlobalAccel::self();
    accel->setDefaultShortcut(action, {keys});
    QSettings settings;
    if (!settings.value("shortcuts/known").toStringList().contains(id)) {
        settings.setValue("shortcuts/known", settings.value("shortcuts/known").toStringList() << id);
        if (usedElsewhere(keys)) { // leave it alone until takeShortcuts()
            accel->setShortcut(action, {}, KGlobalAccel::NoAutoloading);
            return;
        }
    }
    accel->setShortcut(action, {keys}); // or whatever was chosen in System Settings
}

QKeySequence App::keysFor(const Shortcut &shortcut) const
{
    const auto keys = KGlobalAccel::self()->shortcut(shortcut.action).value(0);
    return keys.isEmpty() || usedElsewhere(keys) ? QKeySequence() : keys;
}

bool App::ownsAllShortcuts() const
{
    return std::none_of(m_shortcuts.cbegin(), m_shortcuts.cend(), [this](auto &s) { return keysFor(s).isEmpty(); });
}

void App::takeShortcuts()
{
    auto *accel = KGlobalAccel::self();
    for (const auto &shortcut : std::as_const(m_shortcuts)) {
        if (!keysFor(shortcut).isEmpty())
            continue; // including one you changed in System Settings
        // Let go first, so that what gets taken away is never our own.
        accel->setShortcut(shortcut.action, {}, KGlobalAccel::NoAutoloading);
        for (int i = 0; i < 5 && usedElsewhere(shortcut.wanted); ++i)
            KGlobalAccel::stealShortcutSystemwide(shortcut.wanted);
        accel->setShortcut(shortcut.action, {shortcut.wanted}, KGlobalAccel::NoAutoloading);
    }
}

// --- Startup, tray, notifications --------------------------------------------

static QString autostartFile()
{
    return QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation) + "/autostart/mouse-companion.desktop";
}

bool App::startsAtLogin() const
{
    QFile file(autostartFile());
    return file.open(QIODevice::ReadOnly) && !file.readAll().contains("Hidden=true");
}

void App::setStartsAtLogin(bool on)
{
    QSettings().setValue("startup/chosen", true);
    QFile file(autostartFile());
    if (!on) {
        file.remove();
        return;
    }
    QDir().mkpath(QFileInfo(file).path());
    if (file.open(QIODevice::WriteOnly)) {
        file.write("[Desktop Entry]\nType=Application\nName=Mouse Companion\nIcon=mouse-companion\nExec="
                   + QCoreApplication::applicationFilePath().toUtf8() + " --hidden\n");
    }
}

void App::makeTray()
{
    m_tray = new QSystemTrayIcon(QIcon::fromTheme("mouse-companion", QIcon(":/mouse-companion.svg")), this);
    auto *menu = new QMenu(m_popup);
    menu->addAction(QIcon::fromTheme("edit-paste"), tr("Clipboard history"), this, [this] { Show(int(Tab::Clipboard)); });
    menu->addAction(QIcon::fromTheme("smiley"), tr("Emoji picker"), this, [this] { Show(int(Tab::Emoji)); });
    menu->addAction(QIcon::fromTheme("document-scan"), tr("Copy text from the screen"), this, &App::Snip);
    menu->addSeparator();
    auto *keepAwake = menu->addAction(tr("Keep awake"));
    keepAwake->setCheckable(true);
    connect(keepAwake, &QAction::triggered, this, [this](bool on) { awake.set(on ? Awake::Forever : 0); });
    menu->addAction(QIcon::fromTheme("configure"), tr("Settings"), this, [this] { Show(int(Tab::Settings)); });
    menu->addSeparator();
    menu->addAction(QIcon::fromTheme("application-exit"), tr("Quit"), qApp, &QApplication::quit);
    m_tray->setContextMenu(menu);

    connect(m_tray, &QSystemTrayIcon::activated, this, [this](QSystemTrayIcon::ActivationReason reason) {
        if (reason == QSystemTrayIcon::Trigger)
            Show(int(Tab::Clipboard));
    });
    auto showAwake = [this, keepAwake] {
        keepAwake->setChecked(awake.active());
        m_tray->setToolTip(tr("Mouse Companion") + '\n' + awake.summary());
    };
    connect(&awake, &Awake::changed, this, showAwake);
    showAwake();
    m_tray->show();
}

void App::notify(const QString &title, const QString &text)
{
    m_tray->showMessage(title, text, QIcon::fromTheme("mouse-companion", QIcon(":/mouse-companion.svg")), 4000);
}

void App::Show(int tab)
{
    const auto wanted = Tab(std::clamp(tab, 0, int(Tab::Settings)));
    // The same key again closes it.
    if (m_popup->isActiveWindow() && m_popup->tab() == wanted)
        m_popup->hide();
    else
        m_popup->open(wanted);
}
