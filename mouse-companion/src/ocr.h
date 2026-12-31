#pragma once
#include <QImage>
#include <QObject>
#include <QStringList>
#include <QTemporaryDir>
#include <memory>

class QProcess;

// Reads the text in pictures and scanned PDFs on this computer, with Tesseract.
// One Ocr does one job and deletes itself after finished().
class Ocr : public QObject
{
    Q_OBJECT
public:
    explicit Ocr(QObject *parent = nullptr);
    ~Ocr() override;

    void readFiles(const QStringList &files);
    void readImage(const QImage &image); // a snip or a copied picture
    void cancel();

    static QStringList languages();

Q_SIGNALS:
    void progress(int done, int total);
    // searchablePdf is the same pages with the text laid under them. It is deleted
    // with the job, so copy it out before then. Empty for a readImage() job.
    void finished(const QString &text, const QString &searchablePdf);
    void failed(const QString &why);

private:
    struct Page {
        QString source;
        int number = 0; // page of a PDF, 0 for a picture
        QString text;
    };
    void countPages(const QStringList &files);
    void next();
    void draw(int index);
    void read(int index, const QString &picture, int dpi);
    void pageDone(int index);
    void join();
    void fail(const QString &why);
    QProcess *run(const QString &program, const QStringList &arguments, std::function<void(QProcess *)> done);
    QString path(int index, const QString &ending) const;

    QTemporaryDir m_folder;
    QList<Page> m_pages;
    int m_started = 0;
    int m_done = 0;
    bool m_stopped = false;
    bool m_wantPdf = false;
    QString m_mode;
};
