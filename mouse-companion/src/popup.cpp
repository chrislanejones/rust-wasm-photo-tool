#include "popup.h"

#include "clipboardpage.h"
#include "emojipage.h"
#include "settingspage.h"
#include "textpage.h"
#include "zonespage.h"

#include <QApplication>
#include <QButtonGroup>
#include <QKeyEvent>
#include <QLabel>
#include <QPainter>
#include <QPushButton>
#include <QSettings>
#include <QStackedWidget>
#include <QTimer>
#include <QToolButton>
#include <QVBoxLayout>

Popup::Popup(App &app)
    : m_app(app)
{
    setWindowTitle("Mouse Companion"); // data/companion.js finds the window by this
    setWindowFlags(Qt::Window | Qt::FramelessWindowHint);
    setAttribute(Qt::WA_TranslucentBackground);
    setFixedSize(430, 570);

    m_tabs = new QButtonGroup(this);
    m_pages = new QStackedWidget;

    auto *top = new QHBoxLayout;
    auto *tabRow = new QHBoxLayout;
    tabRow->setSpacing(4);
    m_tabRow = tabRow;
    top->addLayout(tabRow);
    top->addStretch();
    m_pin = new QToolButton;
    m_pin->setIcon(QIcon::fromTheme("window-pin"));
    m_pin->setToolTip(tr("Keep open"));
    m_pin->setCheckable(true);
    m_pin->setAutoRaise(true);
    m_pin->setFocusPolicy(Qt::NoFocus);
    auto *close = new QToolButton;
    close->setIcon(QIcon::fromTheme("window-close"));
    close->setToolTip(tr("Close (Esc)"));
    close->setAutoRaise(true);
    close->setFocusPolicy(Qt::NoFocus);
    connect(close, &QToolButton::clicked, this, &QWidget::hide);
    top->addWidget(m_pin);
    top->addWidget(close);

    m_banner = new QFrame;
    m_banner->setFrameShape(QFrame::StyledPanel);
    auto *bannerRow = new QHBoxLayout(m_banner);
    auto *words = new QLabel(tr("KDE is still using some of the shortcut keys, such as Win+V."));
    words->setWordWrap(true);
    auto *take = new QPushButton(tr("Use them here"));
    auto *later = new QPushButton(tr("No thanks"));
    bannerRow->addWidget(words, 1);
    bannerRow->addWidget(take);
    bannerRow->addWidget(later);
    connect(take, &QPushButton::clicked, this, [this] {
        m_app.takeShortcuts();
        m_banner->hide();
        static_cast<Page *>(m_pages->currentWidget())->opened();
    });
    connect(later, &QPushButton::clicked, this, [this] {
        QSettings().setValue("shortcuts/declined", true);
        m_banner->hide();
    });

    auto *layout = new QVBoxLayout(this);
    layout->setContentsMargins(10, 10, 10, 10);
    layout->addLayout(top);
    layout->addWidget(m_banner);
    layout->addWidget(m_pages, 1);

    // In the order of the Tab enum.
    addTab(new ClipboardPage(app, *this), "edit-paste", tr("Clipboard"));
    addTab(new EmojiPage(app, *this), "smiley", tr("Emoji"));
    addTab(new ZonesPage(app), "view-grid", tr("Zones"));
    addTab(m_text = new TextPage(app), "document-scan", tr("Text from images and PDFs"));
    addTab(new SettingsPage(app), "configure", tr("Quick settings"));

    connect(m_tabs, &QButtonGroup::idToggled, this, [this](int id, bool on) {
        if (on) {
            m_pages->setCurrentIndex(id);
            static_cast<Page *>(m_pages->currentWidget())->opened();
        }
    });
    m_tabs->button(0)->setChecked(true);
    qApp->installEventFilter(this);
}

void Popup::addTab(Page *page, const QString &icon, const QString &name)
{
    const int number = m_pages->addWidget(page);
    auto *button = new QToolButton;
    button->setIcon(QIcon::fromTheme(icon));
    button->setIconSize({22, 22});
    button->setFixedSize(44, 36);
    button->setCheckable(true);
    button->setAutoRaise(true);
    button->setFocusPolicy(Qt::NoFocus);
    button->setAccessibleName(name);
    button->setToolTip(tr("%1 (Ctrl+%2)").arg(name).arg(number + 1));
    m_tabs->addButton(button, number);
    m_tabRow->addWidget(button);
}

void Popup::open(Tab tab)
{
    m_banner->setVisible(!m_app.ownsAllShortcuts() && !QSettings().value("shortcuts/declined").toBool());
    if (auto *button = m_tabs->button(int(tab)); button->isChecked())
        static_cast<Page *>(m_pages->currentWidget())->opened();
    else
        button->setChecked(true);
    // Left open somewhere else, with the Text tab or pinned: bring it to the pointer.
    if (isVisible() && !isActiveWindow())
        hide();
    show(); // data/companion.js moves it to the pointer and gives it focus
}

Tab Popup::tab() const
{
    return Tab(m_pages->currentIndex());
}

bool Popup::pinned() const
{
    return m_pin->isChecked();
}

void Popup::readFiles(const QStringList &files)
{
    m_text->readFiles(files);
}

void Popup::whenKeysReleased(std::function<void()> run)
{
    if (QGuiApplication::queryKeyboardModifiers() == Qt::NoModifier)
        run();
    else
        m_waiting = run;
}

void Popup::closeIfLeft()
{
    // The Text tab stays, so a file can be dragged onto it and a result read.
    if (!isActiveWindow() && !pinned() && tab() != Tab::Text && !QApplication::activePopupWidget()
        && !QApplication::activeModalWidget())
        hide();
}

void Popup::changeEvent(QEvent *event)
{
    // A menu or list opening also takes focus for an instant, so look again shortly.
    if (event->type() == QEvent::ActivationChange && !isActiveWindow())
        QTimer::singleShot(100, this, &Popup::closeIfLeft);
    QWidget::changeEvent(event);
}

void Popup::hideEvent(QHideEvent *event)
{
    m_waiting = nullptr;
    QWidget::hideEvent(event);
}

bool Popup::eventFilter(QObject *object, QEvent *event)
{
    if (event->type() == QEvent::KeyRelease && m_waiting) {
        auto left = static_cast<QKeyEvent *>(event)->modifiers();
        switch (static_cast<QKeyEvent *>(event)->key()) {
        case Qt::Key_Shift: left &= ~Qt::ShiftModifier; break;
        case Qt::Key_Control: left &= ~Qt::ControlModifier; break;
        case Qt::Key_Alt: left &= ~Qt::AltModifier; break;
        case Qt::Key_Meta: left &= ~Qt::MetaModifier; break;
        default: break;
        }
        if ((left & ~Qt::KeypadModifier) == Qt::NoModifier)
            std::exchange(m_waiting, nullptr)();
    }
    if (event->type() == QEvent::KeyPress && object->isWidgetType() && static_cast<QWidget *>(object)->window() == this) {
        const auto *key = static_cast<QKeyEvent *>(event);
        if (key->key() == Qt::Key_Escape) {
            hide();
            return true;
        }
        if (key->modifiers() == Qt::ControlModifier && key->key() >= Qt::Key_1 && key->key() < Qt::Key_1 + m_pages->count()) {
            m_tabs->button(key->key() - Qt::Key_1)->setChecked(true);
            return true;
        }
        const bool back = key->key() == Qt::Key_Backtab;
        if (key->modifiers().testFlag(Qt::ControlModifier) && (back || key->key() == Qt::Key_Tab)) {
            const int count = m_pages->count();
            m_tabs->button((m_pages->currentIndex() + (back ? count - 1 : 1)) % count)->setChecked(true);
            return true;
        }
    }
    return QWidget::eventFilter(object, event);
}

void Popup::paintEvent(QPaintEvent *)
{
    QPainter painter(this);
    painter.setRenderHint(QPainter::Antialiasing);
    auto line = palette().color(QPalette::WindowText);
    line.setAlphaF(0.25);
    painter.setPen(line);
    painter.setBrush(palette().window());
    painter.drawRoundedRect(QRectF(rect()).adjusted(0.5, 0.5, -0.5, -0.5), 10, 10);
}
