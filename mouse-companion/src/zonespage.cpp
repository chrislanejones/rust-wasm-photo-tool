#include "zonespage.h"

#include <QAbstractButton>
#include <QButtonGroup>
#include <QFrame>
#include <QGuiApplication>
#include <QLabel>
#include <QLineEdit>
#include <QPainter>
#include <QPushButton>
#include <QScreen>
#include <QScrollArea>
#include <QVBoxLayout>

namespace {

// A small drawing of the screen with its zones.
class LayoutButton : public QAbstractButton
{
public:
    LayoutButton(const QString &layout, const QString &name) : m_widths(KWin::parseWidths(layout))
    {
        setCheckable(true);
        setToolTip(name);
        setAccessibleName(name);
        setFixedSize(68, 34);
        setAttribute(Qt::WA_Hover);
    }

protected:
    void paintEvent(QPaintEvent *) override
    {
        QPainter painter(this);
        painter.setRenderHint(QPainter::Antialiasing);
        const auto accent = palette().color(QPalette::Highlight);
        auto line = isChecked() || hasFocus() ? accent : palette().color(QPalette::Text);
        if (!isChecked())
            line.setAlphaF(underMouse() ? 0.6 : 0.3);
        painter.setPen(QPen(line, isChecked() ? 2 : 1));
        painter.setBrush(palette().base());
        const auto area = QRectF(rect()).adjusted(1, 1, -1, -1);
        painter.drawRoundedRect(area, 5, 5);
        if (m_widths.isEmpty()) {
            painter.setPen(palette().color(QPalette::Text));
            painter.drawText(rect(), Qt::AlignCenter, ZonesPage::tr("Off"));
            return;
        }
        auto fill = isChecked() ? accent : palette().color(QPalette::Text);
        fill.setAlphaF(isChecked() ? 0.6 : 0.2);
        painter.setPen(Qt::NoPen);
        painter.setBrush(fill);
        const auto inside = area.adjusted(4, 4, -4, -4);
        double x = inside.x();
        for (double width : m_widths) {
            painter.drawRoundedRect(QRectF(x, inside.y(), inside.width() * width, inside.height()).adjusted(1, 0, -1, 0), 2, 2);
            x += inside.width() * width;
        }
    }

private:
    QList<double> m_widths;
};

}

ZonesPage::ZonesPage(App &app)
    : m_app(app)
{
    auto *help = new QLabel(tr("Hold <b>Shift</b> while you drag a window to drop it in a zone. "
                               "<b>Win+←</b> and <b>Win+→</b> move the window you are in."));
    help->setWordWrap(true);
    auto *edit = new QPushButton(QIcon::fromTheme("document-edit"), tr("Draw zones by hand…"));
    edit->setToolTip(tr("Opens KDE's own editor on every screen (Win+T)"));
    connect(edit, &QPushButton::clicked, this, [this] {
        window()->hide();
        m_app.kwin.editZones();
    });

    auto *inside = new QWidget;
    m_layout = new QVBoxLayout(inside);
    m_layout->setContentsMargins(0, 0, 0, 0);
    m_layout->addStretch();
    auto *scroll = new QScrollArea;
    scroll->setWidget(inside);
    scroll->setWidgetResizable(true);
    scroll->setFrameShape(QFrame::NoFrame);
    scroll->viewport()->setAutoFillBackground(false);
    inside->setAutoFillBackground(false);

    auto *layout = new QVBoxLayout(this);
    layout->setContentsMargins(0, 0, 0, 0);
    layout->addWidget(help);
    layout->addWidget(scroll, 1);
    layout->addWidget(edit, 0, Qt::AlignLeft);

    auto refresh = [this] {
        if (isVisible())
            opened();
    };
    connect(qApp, &QGuiApplication::screenAdded, this, refresh);
    connect(qApp, &QGuiApplication::screenRemoved, this, refresh, Qt::QueuedConnection);
}

void ZonesPage::opened()
{
    delete m_cards;
    m_cards = new QWidget;
    auto *cards = new QVBoxLayout(m_cards);
    cards->setContentsMargins(0, 0, 0, 0);
    for (auto *screen : QGuiApplication::screens())
        cards->addWidget(cardFor(screen));
    m_layout->insertWidget(0, m_cards);
}

QWidget *ZonesPage::cardFor(QScreen *screen)
{
    auto *card = new QFrame;
    card->setFrameShape(QFrame::StyledPanel);
    auto name = (screen->manufacturer() + ' ' + screen->model()).simplified();
    if (name.isEmpty())
        name = screen->name();
    const auto pixels = screen->size() * screen->devicePixelRatio();
    auto *title = new QLabel(tr("<b>%1</b><br>%2 × %3").arg(name.toHtmlEscaped()).arg(pixels.width()).arg(pixels.height()));

    const QList<std::pair<QString, QString>> presets{{"", tr("Off: Win+← and Win+→ use KDE's halves")},
                                                     {"1 1", tr("Halves")},
                                                     {"1 1 1", tr("Thirds")},
                                                     {"1 2 1", tr("Wide middle")},
                                                     {"1 1 1 1", tr("Quarters")}};
    const auto current = m_app.layoutOf(screen);
    auto *group = new QButtonGroup(card);
    auto *row = new QHBoxLayout;
    row->setSpacing(6);
    for (const auto &[layout, label] : presets) {
        auto *button = new LayoutButton(layout, label);
        button->setChecked(layout == current);
        group->addButton(button);
        row->addWidget(button);
        connect(button, &QAbstractButton::clicked, screen, [this, screen, layout] { m_app.setLayout(screen, layout); });
    }
    row->addStretch();

    const bool own = std::none_of(presets.cbegin(), presets.cend(), [&](auto &p) { return p.first == current; });
    auto *widths = new QLineEdit(own ? current : QString());
    widths->setPlaceholderText(tr("Own widths, such as 30 40 30"));
    auto *use = new QPushButton(tr("Use"));
    use->setEnabled(own);
    connect(widths, &QLineEdit::textChanged, use, [use](const QString &text) {
        use->setEnabled(!KWin::parseWidths(text).isEmpty());
    });
    connect(widths, &QLineEdit::returnPressed, use, &QPushButton::click);
    connect(use, &QPushButton::clicked, screen, [this, screen, widths, group] {
        m_app.setLayout(screen, widths->text().simplified());
        group->setExclusive(false);
        for (auto *button : group->buttons())
            button->setChecked(false);
        group->setExclusive(true);
    });
    auto *custom = new QHBoxLayout;
    custom->addWidget(widths, 1);
    custom->addWidget(use);

    auto *layout = new QVBoxLayout(card);
    layout->addWidget(title);
    layout->addLayout(row);
    layout->addLayout(custom);
    return card;
}
