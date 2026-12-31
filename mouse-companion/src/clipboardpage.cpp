#include "clipboardpage.h"

#include "textpage.h"

#include <QAbstractListModel>
#include <QApplication>
#include <QLabel>
#include <QLineEdit>
#include <QListView>
#include <QLocale>
#include <QMenu>
#include <QMouseEvent>
#include <QPainter>
#include <QPainterPath>
#include <QPushButton>
#include <QStyledItemDelegate>
#include <QTextLayout>
#include <QToolButton>
#include <QVBoxLayout>

class ClipModel : public QAbstractListModel
{
public:
    enum { IdRole = Qt::UserRole };

    ClipModel(const History &history, QObject *parent) : QAbstractListModel(parent), m_history(history) {}

    void filter(const QString &query, bool pinnedOnly)
    {
        beginResetModel();
        m_ids.clear();
        const auto words = query.split(' ', Qt::SkipEmptyParts);
        for (const auto &clip : m_history.clips()) {
            const auto text = clip.isImage() ? tr("picture image") : clip.text;
            const bool matches = std::all_of(words.cbegin(), words.cend(), [&](auto &word) {
                return text.contains(word, Qt::CaseInsensitive);
            });
            if (matches && (clip.pinned || !pinnedOnly))
                m_ids << clip.id;
        }
        endResetModel();
    }
    int rowCount(const QModelIndex &parent = {}) const override { return parent.isValid() ? 0 : m_ids.size(); }
    QVariant data(const QModelIndex &index, int role) const override
    {
        if (role == IdRole)
            return m_ids.value(index.row());
        if (role == Qt::AccessibleTextRole) {
            const auto *clip = m_history.find(m_ids.value(index.row()));
            return clip ? (clip->isImage() ? tr("Picture") : clip->text.left(200)) : QVariant();
        }
        return {};
    }

private:
    const History &m_history;
    QStringList m_ids;
};

namespace {

QString ago(const QDateTime &time)
{
    const auto seconds = time.secsTo(QDateTime::currentDateTime());
    if (seconds < 60)
        return QObject::tr("just now");
    if (seconds < 3600)
        return QObject::tr("%1 min ago").arg(seconds / 60);
    if (time.date() == QDate::currentDate())
        return QLocale().toString(time.time(), QLocale::ShortFormat);
    return QLocale().toString(time.date(), "MMM d");
}

class ClipDelegate : public QStyledItemDelegate
{
public:
    ClipDelegate(History &history, QObject *parent) : QStyledItemDelegate(parent), m_history(history) {}

    QSize sizeHint(const QStyleOptionViewItem &option, const QModelIndex &index) const override
    {
        const auto *clip = m_history.find(index.data(ClipModel::IdRole).toString());
        const int line = option.fontMetrics.height();
        if (!clip)
            return {0, line};
        const int body = clip->isImage() ? 84 : line * std::min(3, lineCount(*clip, option));
        return {100, body + line + 26};
    }

    void paint(QPainter *painter, const QStyleOptionViewItem &option, const QModelIndex &index) const override
    {
        const auto *clip = m_history.find(index.data(ClipModel::IdRole).toString());
        if (!clip)
            return;
        painter->save();
        painter->setRenderHint(QPainter::Antialiasing);
        const bool selected = option.state & QStyle::State_Selected;
        const bool hovered = option.state & QStyle::State_MouseOver;
        const auto &colors = option.palette;

        const auto card = QRectF(option.rect).adjusted(2.5, 3.5, -2.5, -3.5);
        auto border = selected ? colors.color(QPalette::Highlight) : colors.color(QPalette::Text);
        if (!selected)
            border.setAlphaF(hovered ? 0.35 : 0.15);
        painter->setPen(QPen(border, selected ? 2 : 1));
        painter->setBrush(colors.base());
        painter->drawRoundedRect(card, 6, 6);

        const auto inside = option.rect.adjusted(12, 10, -12, -10);
        const int line = option.fontMetrics.height();
        auto body = inside.adjusted(0, 0, 0, -line - 4);
        if (clip->isImage()) {
            const auto picture = m_history.thumbnail(*clip);
            auto size = picture.size().scaled(body.size(), Qt::KeepAspectRatio);
            if (size.width() > picture.width())
                size = picture.size();
            painter->setRenderHint(QPainter::SmoothPixmapTransform);
            painter->drawImage(QRect(body.topLeft(), size), picture);
        } else {
            painter->setPen(colors.color(QPalette::Text));
            drawText(painter, body, *clip, option);
        }

        auto quiet = colors.color(QPalette::Text);
        quiet.setAlphaF(0.65);
        painter->setPen(quiet);
        auto note = ago(clip->time);
        if (clip->isImage())
            note += tr("  ·  %1 × %2").arg(clip->imageSize.width()).arg(clip->imageSize.height());
        else if (!clip->urls.isEmpty())
            note += clip->urls.size() == 1 ? tr("  ·  1 file") : tr("  ·  %1 files").arg(clip->urls.size());
        painter->drawText(inside, Qt::AlignLeft | Qt::AlignBottom, note);

        if (clip->pinned || hovered || selected)
            QIcon::fromTheme(clip->pinned ? "window-unpin" : "window-pin").paint(painter, pinButton(option.rect));
        if (hovered || selected)
            QIcon::fromTheme("edit-delete").paint(painter, deleteButton(option.rect));
        painter->restore();
    }

    bool editorEvent(QEvent *event, QAbstractItemModel *, const QStyleOptionViewItem &option,
                     const QModelIndex &index) override
    {
        if (event->type() != QEvent::MouseButtonRelease)
            return false;
        const auto at = static_cast<QMouseEvent *>(event)->position().toPoint();
        const auto id = index.data(ClipModel::IdRole).toString();
        if (pinButton(option.rect).contains(at))
            m_history.togglePin(id);
        else if (deleteButton(option.rect).contains(at))
            m_history.remove(id);
        return false;
    }

    static bool onButton(const QRect &row, const QPoint &at)
    {
        return pinButton(row).contains(at) || deleteButton(row).contains(at);
    }

private:
    static QRect deleteButton(const QRect &row) { return {row.right() - 32, row.bottom() - 30, 20, 20}; }
    static QRect pinButton(const QRect &row) { return deleteButton(row).translated(-28, 0); }

    static QString preview(const Clip &clip)
    {
        if (!clip.urls.isEmpty()) {
            QStringList names;
            for (const auto &url : clip.urls)
                names << url.fileName();
            return names.join('\n');
        }
        // Enough for three lines, however long the clip is.
        auto text = clip.text.left(1000).trimmed();
        return text.replace('\t', "    ");
    }

    // Breaks lines the same way for measuring and for painting.
    template<typename Line>
    static int layOut(const Clip &clip, const QFont &font, int width, Line drawLine)
    {
        int lines = 0;
        for (const auto &paragraph : preview(clip).split('\n')) {
            QTextLayout layout(paragraph, font);
            layout.beginLayout();
            for (auto line = layout.createLine(); line.isValid(); line = layout.createLine()) {
                line.setLineWidth(width);
                line.setPosition({0, 0});
                drawLine(lines++, line);
                if (lines > 3)
                    return lines;
            }
            layout.endLayout();
            if (paragraph.isEmpty())
                ++lines;
            if (lines > 3)
                return lines;
        }
        return lines;
    }
    static int lineCount(const Clip &clip, const QStyleOptionViewItem &option)
    {
        const auto *view = qobject_cast<const QAbstractItemView *>(option.widget);
        const int width = view ? view->viewport()->width() - 24 : 360;
        return std::max(1, layOut(clip, option.font, width, [](int, const QTextLine &) {}));
    }
    static void drawText(QPainter *painter, const QRect &area, const Clip &clip, const QStyleOptionViewItem &option)
    {
        const int height = option.fontMetrics.height();
        layOut(clip, option.font, area.width(), [&](int number, const QTextLine &line) {
            if (number < 3)
                line.draw(painter, area.topLeft() + QPointF(0, number * height));
        });
    }

    History &m_history;
};

}

ClipboardPage::ClipboardPage(App &app, Popup &popup)
    : m_app(app), m_popup(popup)
{
    m_search = new QLineEdit;
    m_search->setPlaceholderText(tr("Search what you copied"));
    m_search->setClearButtonEnabled(true);
    m_search->installEventFilter(this);

    m_pinned = new QToolButton;
    m_pinned->setIcon(QIcon::fromTheme("window-pin"));
    m_pinned->setToolTip(tr("Show only pinned"));
    m_pinned->setCheckable(true);
    m_pinned->setFocusPolicy(Qt::NoFocus);
    auto *searchRow = new QHBoxLayout;
    searchRow->addWidget(m_search, 1);
    searchRow->addWidget(m_pinned);

    m_model = new ClipModel(app.history, this);
    m_list = new QListView;
    m_list->setModel(m_model);
    m_list->setItemDelegate(new ClipDelegate(app.history, m_list));
    m_list->setFrameShape(QFrame::NoFrame);
    m_list->viewport()->setAutoFillBackground(false);
    m_list->setMouseTracking(true);
    m_list->setFocusPolicy(Qt::NoFocus); // typing always goes to the search box
    m_list->setVerticalScrollMode(QListView::ScrollPerPixel);
    m_list->setHorizontalScrollBarPolicy(Qt::ScrollBarAlwaysOff);
    m_list->setResizeMode(QListView::Adjust);
    m_list->setContextMenuPolicy(Qt::CustomContextMenu);

    m_empty = new QLabel;
    m_empty->setAlignment(Qt::AlignCenter);
    m_empty->setWordWrap(true);

    auto *help = new QLabel(tr("Enter pastes · Shift+Enter without formatting"));
    help->setEnabled(false);
    auto *clear = new QPushButton(tr("Clear"));
    clear->setToolTip(tr("Delete everything that is not pinned"));
    clear->setFocusPolicy(Qt::NoFocus);
    auto *bottom = new QHBoxLayout;
    bottom->addWidget(help, 1);
    bottom->addWidget(clear);

    auto *layout = new QVBoxLayout(this);
    layout->setContentsMargins(0, 0, 0, 0);
    layout->addLayout(searchRow);
    layout->addWidget(m_list, 1);
    layout->addWidget(m_empty, 1);
    layout->addLayout(bottom);

    connect(m_search, &QLineEdit::textChanged, this, &ClipboardPage::refresh);
    connect(m_pinned, &QToolButton::toggled, this, &ClipboardPage::refresh);
    connect(&app.history, &History::changed, this, &ClipboardPage::refresh);
    connect(clear, &QPushButton::clicked, &app.history, &History::clearUnpinned);
    connect(m_list, &QListView::customContextMenuRequested, this, &ClipboardPage::menu);
    connect(m_list, &QListView::clicked, this, [this](const QModelIndex &index) {
        const auto at = m_list->viewport()->mapFromGlobal(QCursor::pos());
        if (!ClipDelegate::onButton(m_list->visualRect(index), at))
            pick(index, QGuiApplication::keyboardModifiers() & Qt::ShiftModifier);
    });
}

void ClipboardPage::opened()
{
    m_search->clear();
    m_pinned->setChecked(false);
    refresh();
    m_list->setCurrentIndex(m_model->index(0, 0));
    m_list->scrollToTop();
    m_search->setFocus();
}

void ClipboardPage::refresh()
{
    const int row = std::max(0, m_list->currentIndex().row());
    m_model->filter(m_search->text(), m_pinned->isChecked());
    const int count = m_model->rowCount();
    m_list->setCurrentIndex(m_model->index(std::min(row, count - 1), 0));
    m_list->setVisible(count > 0);
    m_empty->setVisible(count == 0);
    m_empty->setText(m_app.history.clips().isEmpty() ? tr("Nothing copied yet")
                     : m_pinned->isChecked()             ? tr("Nothing pinned")
                                                         : tr("Nothing matches"));
}

void ClipboardPage::pick(const QModelIndex &index, bool plainText)
{
    if (!index.isValid())
        return;
    m_popup.whenKeysReleased([this, id = index.data(ClipModel::IdRole).toString(), plainText] {
        m_app.pasteClip(id, plainText);
    });
}

bool ClipboardPage::eventFilter(QObject *object, QEvent *event)
{
    if (event->type() != QEvent::KeyPress)
        return Page::eventFilter(object, event);
    const auto *key = static_cast<QKeyEvent *>(event);
    const auto current = m_list->currentIndex();
    switch (key->key()) {
    case Qt::Key_Up:
    case Qt::Key_Down:
    case Qt::Key_PageUp:
    case Qt::Key_PageDown:
        QApplication::sendEvent(m_list, event);
        return true;
    case Qt::Key_Return:
    case Qt::Key_Enter:
        pick(current, key->modifiers() & Qt::ShiftModifier);
        return true;
    case Qt::Key_Delete:
        if (m_search->hasSelectedText() || m_search->cursorPosition() < m_search->text().size())
            return false;
        m_app.history.remove(current.data(ClipModel::IdRole).toString());
        return true;
    case Qt::Key_P:
        if (key->modifiers() != Qt::ControlModifier)
            return false;
        m_app.history.togglePin(current.data(ClipModel::IdRole).toString());
        return true;
    default:
        return false;
    }
}

void ClipboardPage::menu(const QPoint &at)
{
    const auto index = m_list->indexAt(at);
    const auto id = index.data(ClipModel::IdRole).toString();
    const auto *clip = m_app.history.find(id);
    if (!clip)
        return;
    QMenu menu(this);
    menu.addAction(QIcon::fromTheme("edit-paste"), tr("Paste"), this, [=, this] { m_app.pasteClip(id, false); });
    if (!clip->html.isEmpty() || !clip->urls.isEmpty())
        menu.addAction(tr("Paste without formatting"), this, [=, this] { m_app.pasteClip(id, true); });
    if (clip->isImage() || !clip->readableFiles().isEmpty()) {
        menu.addAction(QIcon::fromTheme("document-scan"), tr("Get the text"), this, [this, copy = *clip] {
            m_popup.open(Tab::Text);
            if (copy.isImage())
                m_popup.findChild<TextPage *>()->readImage(m_app.history.image(copy));
            else
                m_popup.readFiles(copy.readableFiles());
        });
    }
    menu.addSeparator();
    menu.addAction(clip->pinned ? tr("Unpin") : tr("Pin"), this, [=, this] { m_app.history.togglePin(id); });
    menu.addAction(QIcon::fromTheme("edit-delete"), tr("Delete"), this, [=, this] { m_app.history.remove(id); });
    menu.exec(m_list->viewport()->mapToGlobal(at));
}
