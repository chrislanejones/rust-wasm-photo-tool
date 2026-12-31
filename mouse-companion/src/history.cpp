#include "history.h"

#include <QCryptographicHash>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QSaveFile>

namespace {
constexpr qsizetype MaxText = 5'000'000;
constexpr qsizetype MaxHtml = 2'000'000;

QImage imageFrom(const QMimeData *mime)
{
    // PNG first: a plain image() call can ask the other app for a slower format.
    if (mime->hasFormat("image/png")) {
        const auto image = QImage::fromData(mime->data("image/png"));
        if (!image.isNull())
            return image;
    }
    return mime->hasImage() ? qvariant_cast<QImage>(mime->imageData()) : QImage();
}
}

QStringList Clip::readableFiles() const
{
    static const QStringList known{"pdf", "png", "jpg", "jpeg", "tif", "tiff", "webp", "bmp"};
    QStringList files;
    for (const auto &url : urls) {
        if (url.isLocalFile() && known.contains(QFileInfo(url.toLocalFile()).suffix().toLower()))
            files << url.toLocalFile();
    }
    return files;
}

History::History(const QString &folder, QObject *parent)
    : QObject(parent), m_folder(folder)
{
    m_folder.mkpath(".");
    // Clipboards hold private things: only this user may look inside.
    QFile::setPermissions(folder, QFile::ReadOwner | QFile::WriteOwner | QFile::ExeOwner);
    m_saveTimer.setSingleShot(true);
    m_saveTimer.setInterval(1000);
    connect(&m_saveTimer, &QTimer::timeout, this, &History::save);
    load();
}

History::~History()
{
    if (m_saveTimer.isActive())
        save();
}

QString History::record(const QMimeData *mime)
{
    if (!mime || mime->hasFormat(OwnMark))
        return {};
    // Password managers mark what they copy; never keep those.
    if (mime->hasFormat("x-kde-passwordManagerHint"))
        return {};

    Clip clip;
    QImage image;
    QCryptographicHash hash(QCryptographicHash::Sha256);
    if (mime->hasUrls() && !mime->urls().isEmpty() && mime->urls().constFirst().isLocalFile()) {
        clip.urls = mime->urls();
        QStringList names;
        for (const auto &url : std::as_const(clip.urls))
            names << url.toLocalFile();
        clip.text = names.join('\n');
        hash.addData("files");
        hash.addData(clip.text.toUtf8());
    } else if (mime->hasText() && !mime->text().trimmed().isEmpty()) {
        clip.text = mime->text();
        if (clip.text.size() > MaxText)
            return {};
        if (mime->hasHtml())
            clip.html = mime->html();
        if (clip.html.size() > MaxHtml)
            clip.html.clear();
        hash.addData("text");
        hash.addData(clip.text.toUtf8());
    } else {
        image = imageFrom(mime).convertToFormat(QImage::Format_ARGB32);
        if (image.isNull())
            return {};
        hash.addData("image");
        hash.addData(QByteArrayView(image.constBits(), image.sizeInBytes()));
        clip.imageSize = image.size();
    }
    clip.id = QString::fromLatin1(hash.result().toHex().first(32));
    clip.time = QDateTime::currentDateTime();

    if (const int old = indexOf(clip.id); old >= 0) {
        clip.pinned = m_clips[old].pinned;
        clip.imageFile = m_clips[old].imageFile;
        m_clips.removeAt(old);
    } else if (!image.isNull()) {
        clip.imageFile = clip.id + ".png";
        QSaveFile file(m_folder.filePath(clip.imageFile));
        if (!file.open(QIODevice::WriteOnly) || !image.save(&file, "PNG", 80) || !file.commit())
            return {};
    }
    m_clips.prepend(clip);
    trim();
    changedNow();
    return clip.id;
}

QMimeData *History::mimeFor(const Clip &clip, bool plainText) const
{
    auto *mime = new QMimeData;
    if (clip.isImage()) {
        QFile file(m_folder.filePath(clip.imageFile));
        if (file.open(QIODevice::ReadOnly))
            mime->setData("image/png", file.readAll());
    } else {
        mime->setText(clip.text);
        if (!plainText && !clip.html.isEmpty())
            mime->setHtml(clip.html);
        if (!plainText && !clip.urls.isEmpty())
            mime->setUrls(clip.urls);
    }
    mime->setData(OwnMark, "1");
    return mime;
}

int History::indexOf(const QString &id) const
{
    for (int i = 0; i < m_clips.size(); ++i) {
        if (m_clips[i].id == id)
            return i;
    }
    return -1;
}

const Clip *History::find(const QString &id) const
{
    const int i = indexOf(id);
    return i < 0 ? nullptr : &m_clips[i];
}

QImage History::image(const Clip &clip) const
{
    return QImage(m_folder.filePath(clip.imageFile));
}

QImage History::thumbnail(const Clip &clip) const
{
    auto it = m_thumbnails.find(clip.id);
    if (it == m_thumbnails.end()) {
        auto small = image(clip);
        if (small.width() > 720 || small.height() > 240)
            small = small.scaled(720, 240, Qt::KeepAspectRatio, Qt::SmoothTransformation);
        it = m_thumbnails.insert(clip.id, small);
    }
    return *it;
}

void History::drop(int index)
{
    const auto clip = m_clips.takeAt(index);
    m_thumbnails.remove(clip.id);
    if (clip.isImage())
        QFile::remove(m_folder.filePath(clip.imageFile));
}

void History::remove(const QString &id)
{
    if (const int i = indexOf(id); i >= 0) {
        drop(i);
        changedNow();
    }
}

void History::togglePin(const QString &id)
{
    if (const int i = indexOf(id); i >= 0) {
        m_clips[i].pinned = !m_clips[i].pinned;
        changedNow();
    }
}

void History::touch(const QString &id)
{
    if (const int i = indexOf(id); i >= 0) {
        m_clips[i].time = QDateTime::currentDateTime();
        m_clips.move(i, 0);
        changedNow();
    }
}

void History::clearUnpinned()
{
    for (int i = m_clips.size() - 1; i >= 0; --i) {
        if (!m_clips[i].pinned)
            drop(i);
    }
    changedNow();
}

void History::setLimit(int limit)
{
    m_limit = limit;
    trim();
    changedNow();
}

void History::setKeepAfterRestart(bool keep)
{
    m_keep = keep;
    m_saveTimer.start();
}

void History::trim()
{
    int unpinned = std::count_if(m_clips.cbegin(), m_clips.cend(), [](auto &c) { return !c.pinned; });
    for (int i = m_clips.size() - 1; i >= 0 && unpinned > m_limit; --i) {
        if (!m_clips[i].pinned) {
            drop(i);
            --unpinned;
        }
    }
}

void History::changedNow()
{
    m_saveTimer.start();
    Q_EMIT changed();
}

void History::save()
{
    m_saveTimer.stop();
    QJsonArray list;
    for (const auto &clip : std::as_const(m_clips)) {
        if (!m_keep && !clip.pinned)
            continue;
        QJsonObject o{{"id", clip.id}, {"time", clip.time.toString(Qt::ISODate)}, {"pinned", clip.pinned}};
        if (clip.isImage()) {
            o["image"] = clip.imageFile;
            o["width"] = clip.imageSize.width();
            o["height"] = clip.imageSize.height();
        } else {
            o["text"] = clip.text;
            if (!clip.html.isEmpty())
                o["html"] = clip.html;
            if (!clip.urls.isEmpty())
                o["urls"] = QJsonArray::fromStringList(QUrl::toStringList(clip.urls));
        }
        list.append(o);
    }
    QSaveFile file(m_folder.filePath("history.json"));
    if (!file.open(QIODevice::WriteOnly)) {
        qWarning("Could not save the clipboard history: %s", qPrintable(file.errorString()));
        return;
    }
    file.setPermissions(QFile::ReadOwner | QFile::WriteOwner);
    file.write(QJsonDocument(list).toJson(QJsonDocument::Compact));
    file.commit();
}

void History::load()
{
    QFile file(m_folder.filePath("history.json"));
    if (file.open(QIODevice::ReadOnly)) {
        const auto list = QJsonDocument::fromJson(file.readAll()).array();
        for (const auto &value : list) {
            const auto o = value.toObject();
            Clip clip;
            clip.id = o["id"].toString();
            clip.time = QDateTime::fromString(o["time"].toString(), Qt::ISODate);
            clip.pinned = o["pinned"].toBool();
            clip.text = o["text"].toString();
            clip.html = o["html"].toString();
            clip.imageFile = o["image"].toString();
            clip.imageSize = {o["width"].toInt(), o["height"].toInt()};
            for (const auto &url : o["urls"].toArray())
                clip.urls << QUrl(url.toString());
            if (!clip.isImage() || m_folder.exists(clip.imageFile))
                m_clips << clip;
        }
    }
    // Pictures no saved clip points to, left by a crash or by "forget on restart".
    const auto pictures = m_folder.entryList({"*.png"}, QDir::Files);
    for (const auto &name : pictures) {
        const bool used = std::any_of(m_clips.cbegin(), m_clips.cend(), [&](auto &c) { return c.imageFile == name; });
        if (!used)
            m_folder.remove(name);
    }
}
