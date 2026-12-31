#pragma once
#include <QDateTime>
#include <QDir>
#include <QHash>
#include <QImage>
#include <QList>
#include <QMimeData>
#include <QObject>
#include <QTimer>
#include <QUrl>

struct Clip {
    QString id; // hash of the contents, so copying the same thing twice moves it up
    QString text;
    QString html;
    QList<QUrl> urls;
    QString imageFile; // file name inside the store folder
    QSize imageSize;
    QDateTime time;
    bool pinned = false;

    bool isImage() const { return !imageFile.isEmpty(); }
    // Copied files that text can be read from (images and PDFs).
    QStringList readableFiles() const;
};

class History : public QObject
{
    Q_OBJECT
public:
    explicit History(const QString &folder, QObject *parent = nullptr);
    ~History() override;

    // Our own clipboard writes carry this type so they are never recorded.
    static constexpr auto OwnMark = "application/x-mouse-companion";

    // Returns the clip's id, or an empty string when it was not recorded.
    QString record(const QMimeData *mime);
    QMimeData *mimeFor(const Clip &clip, bool plainText = false) const;

    const QList<Clip> &clips() const { return m_clips; }
    const Clip *find(const QString &id) const;
    QImage image(const Clip &clip) const;
    QImage thumbnail(const Clip &clip) const;

    void remove(const QString &id);
    void togglePin(const QString &id);
    void touch(const QString &id);
    void clearUnpinned();
    void setLimit(int limit);
    void setKeepAfterRestart(bool keep);
    void save();

Q_SIGNALS:
    void changed();

private:
    void load();
    void trim();
    void drop(int index);
    void changedNow();
    int indexOf(const QString &id) const;

    QDir m_folder;
    QList<Clip> m_clips;
    mutable QHash<QString, QImage> m_thumbnails;
    QTimer m_saveTimer;
    int m_limit = 200;
    bool m_keep = true;
};
