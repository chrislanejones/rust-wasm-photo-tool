#include "settingspage.h"

#include "ocr.h"

#include <QAction>
#include <QCheckBox>
#include <QComboBox>
#include <QGridLayout>
#include <QLabel>
#include <QProcess>
#include <QPushButton>
#include <QScrollArea>
#include <QSettings>
#include <QSpinBox>
#include <QVBoxLayout>

static QLabel *heading(const QString &text)
{
    auto *label = new QLabel("<b>" + text + "</b>");
    label->setContentsMargins(0, 8, 0, 0);
    return label;
}

SettingsPage::SettingsPage(App &app)
    : m_app(app)
{
    QSettings settings;
    auto *inside = new QWidget;
    auto *all = new QVBoxLayout(inside);
    all->setContentsMargins(0, 0, 6, 0);

    // Keep awake
    m_awake = new QComboBox;
    m_awake->addItem(tr("Off"), 0);
    m_awake->addItem(tr("For 30 minutes"), 30);
    m_awake->addItem(tr("For 1 hour"), 60);
    m_awake->addItem(tr("For 2 hours"), 120);
    m_awake->addItem(tr("For 4 hours"), 240);
    m_awake->addItem(tr("For 8 hours"), 480);
    m_awake->addItem(tr("Until I turn it off"), Awake::Forever);
    m_awakeNote = new QLabel;
    m_awakeNote->setEnabled(false);
    auto *screen = new QCheckBox(tr("Keep the screen on too"));
    screen->setChecked(app.awake.keepScreenOn());
    all->addWidget(heading(tr("Keep awake")));
    all->addWidget(m_awake);
    all->addWidget(screen);
    all->addWidget(m_awakeNote);
    connect(m_awake, &QComboBox::activated, this, [this] { m_app.awake.set(m_awake->currentData().toInt()); });
    connect(screen, &QCheckBox::toggled, &app.awake, &Awake::setKeepScreenOn);
    auto showAwake = [this] {
        m_awake->setCurrentIndex(m_awake->findData(m_app.awake.minutes()));
        m_awakeNote->setText(m_app.awake.summary());
    };
    connect(&app.awake, &Awake::changed, this, showAwake);
    showAwake();

    // Shortcut keys
    all->addWidget(heading(tr("Shortcut keys")));
    auto *keys = new QGridLayout;
    keys->setColumnStretch(0, 1);
    for (const auto &shortcut : app.shortcuts()) {
        const int row = keys->rowCount();
        keys->addWidget(new QLabel(shortcut.action->text()), row, 0);
        auto *key = new QLabel;
        keys->addWidget(key, row, 1, Qt::AlignRight);
        m_keys << key;
    }
    all->addLayout(keys);
    m_take = new QPushButton(tr("Use the missing keys here"));
    m_take->setToolTip(tr("Takes them from whatever in KDE has them now"));
    connect(m_take, &QPushButton::clicked, this, [this] {
        m_app.takeShortcuts();
        opened();
    });
    auto *change = new QPushButton(tr("Change keys…"));
    connect(change, &QPushButton::clicked, this, [this] {
        window()->hide();
        QProcess::startDetached("systemsettings", {"kcm_keys"});
    });
    auto *keyButtons = new QHBoxLayout;
    keyButtons->addWidget(m_take);
    keyButtons->addWidget(change);
    keyButtons->addStretch();
    all->addLayout(keyButtons);

    // Clipboard
    all->addWidget(heading(tr("Clipboard")));
    auto *limit = new QSpinBox;
    limit->setRange(10, 2000);
    limit->setSingleStep(50);
    limit->setValue(settings.value("history/limit", 200).toInt());
    auto *limitRow = new QHBoxLayout;
    limitRow->addWidget(new QLabel(tr("Copies to remember")), 1);
    limitRow->addWidget(limit);
    all->addLayout(limitRow);
    // Not while typing: "2" on the way to "200" would throw most of them away.
    limit->setKeyboardTracking(false);
    connect(limit, &QSpinBox::valueChanged, this, [this](int value) {
        QSettings().setValue("history/limit", value);
        m_app.history.setLimit(value);
    });
    auto *keep = new QCheckBox(tr("Remember them after a restart"));
    keep->setToolTip(tr("Pinned ones are always remembered"));
    keep->setChecked(settings.value("history/keep", true).toBool());
    connect(keep, &QCheckBox::toggled, this, [this](bool on) {
        QSettings().setValue("history/keep", on);
        m_app.history.setKeepAfterRestart(on);
    });
    all->addWidget(keep);
    auto *pause = new QCheckBox(tr("Pause: do not record copies"));
    pause->setChecked(app.recordingPaused());
    connect(pause, &QCheckBox::toggled, this, [this](bool on) { m_app.setRecordingPaused(on); });
    all->addWidget(pause);

    // Everything else
    all->addWidget(heading(tr("Other")));
    auto *language = new QComboBox;
    for (const auto &name : Ocr::languages()) {
        if (name != "osd")
            language->addItem(name);
    }
    language->setCurrentText(settings.value("ocr/language", "eng").toString());
    language->setToolTip(tr("Install more with the tesseract-data packages"));
    connect(language, &QComboBox::textActivated, this, [](const QString &name) {
        QSettings().setValue("ocr/language", name);
    });
    auto *languageRow = new QHBoxLayout;
    languageRow->addWidget(new QLabel(tr("Language to read in pictures")), 1);
    languageRow->addWidget(language);
    all->addLayout(languageRow);
    m_login = new QCheckBox(tr("Start when I log in"));
    connect(m_login, &QCheckBox::clicked, this, [this](bool on) { m_app.setStartsAtLogin(on); });
    all->addWidget(m_login);
    all->addStretch();

    auto *scroll = new QScrollArea;
    scroll->setWidget(inside);
    scroll->setWidgetResizable(true);
    scroll->setFrameShape(QFrame::NoFrame);
    scroll->setHorizontalScrollBarPolicy(Qt::ScrollBarAlwaysOff);
    scroll->viewport()->setAutoFillBackground(false);
    inside->setAutoFillBackground(false);
    auto *layout = new QVBoxLayout(this);
    layout->setContentsMargins(0, 0, 0, 0);
    layout->addWidget(scroll);
}

void SettingsPage::opened()
{
    const auto &shortcuts = m_app.shortcuts();
    for (int i = 0; i < shortcuts.size(); ++i) {
        const auto keys = m_app.keysFor(shortcuts[i]);
        auto wanted = shortcuts[i].wanted.toString();
        auto text = keys.isEmpty() ? tr("%1 is used by KDE").arg(wanted) : keys.toString();
        m_keys[i]->setText(text.replace("Meta", "Win"));
        m_keys[i]->setEnabled(!keys.isEmpty());
    }
    m_take->setVisible(!m_app.ownsAllShortcuts());
    m_login->setChecked(m_app.startsAtLogin());
}
