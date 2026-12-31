#include "emojipage.h"

#include "emoji.h"

#include <QAbstractListModel>
#include <QApplication>
#include <QButtonGroup>
#include <QKeyEvent>
#include <QLabel>
#include <QLineEdit>
#include <QListView>
#include <QMenu>
#include <QPushButton>
#include <QSettings>
#include <QStyledItemDelegate>
#include <QPainter>
#include <QToolButton>
#include <QVBoxLayout>

constexpr int Recent = -1;
constexpr int Cell = 43;

class EmojiModel : public QAbstractListModel
{
public:
    using QAbstractListModel::QAbstractListModel;

    void show(const QList<const Emoji *> &emoji, int tone)
    {
        beginResetModel();
        m_emoji = emoji;
        m_tone = tone;
        endResetModel();
    }
    int rowCount(const QModelIndex &parent = {}) const override { return parent.isValid() ? 0 : m_emoji.size(); }
    const Emoji *at(const QModelIndex &index) const { return m_emoji.value(index.row()); }
    QVariant data(const QModelIndex &index, int role) const override
    {
        const auto *emoji = at(index);
        if (!emoji)
            return {};
        if (role == Qt::DisplayRole)
            return emoji->toned(m_tone);
        if (role == Qt::ToolTipRole || role == Qt::AccessibleTextRole)
            return emoji->name;
        return {};
    }

private:
    QList<const Emoji *> m_emoji;
    int m_tone = 0;
};

class EmojiDelegate : public QStyledItemDelegate
{
public:
    using QStyledItemDelegate::QStyledItemDelegate;
    QSize sizeHint(const QStyleOptionViewItem &, const QModelIndex &) const override { return {Cell, Cell}; }
    void paint(QPainter *painter, const QStyleOptionViewItem &option, const QModelIndex &index) const override
    {
        if (option.state & (QStyle::State_Selected | QStyle::State_MouseOver)) {
            painter->save();
            painter->setRenderHint(QPainter::Antialiasing);
            auto color = option.palette.color(QPalette::Highlight);
            if (option.state & QStyle::State_Selected)
                painter->setPen(QPen(color, 2));
            else
                painter->setPen(Qt::NoPen);
            color.setAlphaF(0.25);
            painter->setBrush(color);
            painter->drawRoundedRect(QRectF(option.rect).adjusted(2, 2, -2, -2), 6, 6);
            painter->restore();
        }
        painter->setFont(option.font);
        painter->setPen(option.palette.color(QPalette::Text));
        painter->drawText(option.rect, Qt::AlignCenter, index.data().toString());
    }
};

static QFont emojiFont(int pixels)
{
    QFont font;
    font.setFamilies({"Noto Color Emoji", "Twemoji", font.family()});
    font.setPixelSize(pixels);
    return font;
}

// The list is often newer than the installed font, which would draw a blank box.
static bool canDraw(const Emoji *emoji)
{
    static const QFontMetrics metrics(emojiFont(27));
    return metrics.inFontUcs4(emoji->symbol.toUcs4().value(0));
}

EmojiPage::EmojiPage(App &app, Popup &popup)
    : m_app(app), m_popup(popup)
{
    m_search = new QLineEdit;
    m_search->setPlaceholderText(tr("Type a word, then press Enter"));
    m_search->setClearButtonEnabled(true);
    m_search->installEventFilter(this);

    struct Group { int id; QString icon; QString name; };
    const QList<Group> groups{{Recent, "🕘", tr("Recent")},   {0, "😀", tr("Smileys")},  {1, "👋", tr("People")},
                              {3, "🐻", tr("Animals and nature")}, {4, "🍔", tr("Food")},     {6, "⚽", tr("Activities")},
                              {5, "🚗", tr("Travel")},         {7, "💡", tr("Objects")},  {8, "❤️", tr("Symbols")},
                              {9, "🏁", tr("Flags")}};
    m_groups = new QButtonGroup(this);
    auto *strip = new QHBoxLayout;
    strip->setSpacing(1);
    for (const auto &group : groups) {
        auto *button = new QToolButton;
        button->setText(group.icon);
        button->setFont(emojiFont(18));
        button->setToolTip(group.name);
        button->setAccessibleName(group.name);
        button->setCheckable(true);
        button->setAutoRaise(true);
        button->setFocusPolicy(Qt::NoFocus);
        button->setSizePolicy(QSizePolicy::Expanding, QSizePolicy::Fixed);
        m_groups->addButton(button, group.id + 1); // QButtonGroup keeps -1 for itself
        strip->addWidget(button);
    }

    m_model = new EmojiModel(this);
    m_grid = new QListView;
    m_grid->setModel(m_model);
    m_grid->setItemDelegate(new EmojiDelegate(m_grid));
    m_grid->setFont(emojiFont(27));
    m_grid->setViewMode(QListView::IconMode);
    m_grid->setMovement(QListView::Static);
    m_grid->setGridSize({Cell, Cell});
    m_grid->setUniformItemSizes(true);
    m_grid->setResizeMode(QListView::Adjust);
    m_grid->setFrameShape(QFrame::NoFrame);
    m_grid->viewport()->setAutoFillBackground(false);
    m_grid->setMouseTracking(true);
    m_grid->setFocusPolicy(Qt::NoFocus);
    m_grid->setVerticalScrollMode(QListView::ScrollPerPixel);

    m_name = new QLabel;
    m_name->setTextInteractionFlags(Qt::NoTextInteraction);
    m_tone = new QPushButton;
    m_tone->setFont(emojiFont(18));
    m_tone->setToolTip(tr("Skin tone"));
    m_tone->setAccessibleName(tr("Skin tone"));
    m_tone->setFocusPolicy(Qt::NoFocus);
    auto *tones = new QMenu(m_tone);
    const QStringList hands{"✋", "✋🏻", "✋🏼", "✋🏽", "✋🏾", "✋🏿"};
    for (int tone = 0; tone < hands.size(); ++tone) {
        auto *action = tones->addAction(hands[tone], this, [this, tone] { setTone(tone); });
        action->setFont(emojiFont(20));
    }
    m_tone->setMenu(tones);
    m_tone->setText(hands[QSettings().value("emoji/tone", 0).toInt()]);

    auto *bottom = new QHBoxLayout;
    bottom->addWidget(m_name, 1);
    bottom->addWidget(m_tone);

    auto *layout = new QVBoxLayout(this);
    layout->setContentsMargins(0, 0, 0, 0);
    layout->addWidget(m_search);
    layout->addLayout(strip);
    layout->addWidget(m_grid, 1);
    layout->addLayout(bottom);

    connect(m_search, &QLineEdit::textChanged, this, &EmojiPage::refresh);
    connect(m_groups, &QButtonGroup::idClicked, this, [this] {
        m_search->clear();
        refresh();
    });
    connect(m_grid, &QListView::clicked, this, &EmojiPage::pick);
    connect(m_grid->selectionModel(), &QItemSelectionModel::currentChanged, this, [this](const QModelIndex &index) {
        m_name->setText(index.data(Qt::ToolTipRole).toString());
    });
}

void EmojiPage::opened()
{
    m_search->clear();
    const bool used = !QSettings().value("emoji/recent").toStringList().isEmpty();
    m_groups->button(used ? Recent + 1 : 1)->setChecked(true);
    refresh();
    m_search->setFocus();
}

void EmojiPage::refresh()
{
    QList<const Emoji *> emoji;
    const int group = m_groups->checkedId() - 1;
    if (!m_search->text().trimmed().isEmpty()) {
        emoji = searchEmoji(m_search->text());
    } else if (group == Recent) {
        const auto recent = QSettings().value("emoji/recent").toStringList();
        for (const auto &symbol : recent) {
            for (const auto &e : allEmoji()) {
                if (e.symbol == symbol)
                    emoji << &e;
            }
        }
    } else {
        for (const auto &e : allEmoji()) {
            if (e.group == group)
                emoji << &e;
        }
    }
    emoji.removeIf([](const Emoji *e) { return !canDraw(e); });
    m_model->show(emoji, QSettings().value("emoji/tone", 0).toInt());
    m_grid->setCurrentIndex(m_model->index(0, 0));
    m_grid->scrollToTop();
    if (emoji.isEmpty())
        m_name->setText(tr("Nothing matches"));
}

void EmojiPage::setTone(int tone)
{
    QSettings().setValue("emoji/tone", tone);
    m_tone->setText(m_tone->menu()->actions().at(tone)->text());
    refresh();
}

void EmojiPage::pick(const QModelIndex &index)
{
    const auto *emoji = m_model->at(index);
    if (!emoji)
        return;
    QSettings settings;
    auto recent = settings.value("emoji/recent").toStringList();
    recent.removeAll(emoji->symbol);
    recent.prepend(emoji->symbol);
    settings.setValue("emoji/recent", recent.mid(0, 45));
    m_popup.whenKeysReleased([this, symbol = index.data().toString()] { m_app.pasteEmoji(symbol); });
}

bool EmojiPage::eventFilter(QObject *object, QEvent *event)
{
    if (event->type() != QEvent::KeyPress)
        return Page::eventFilter(object, event);
    switch (static_cast<QKeyEvent *>(event)->key()) {
    case Qt::Key_Left:
    case Qt::Key_Right:
    case Qt::Key_Up:
    case Qt::Key_Down:
    case Qt::Key_PageUp:
    case Qt::Key_PageDown:
        QApplication::sendEvent(m_grid, event);
        return true;
    case Qt::Key_Return:
    case Qt::Key_Enter:
        pick(m_grid->currentIndex());
        return true;
    default:
        return false;
    }
}
