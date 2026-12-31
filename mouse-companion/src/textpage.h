#pragma once
#include "popup.h"

#include <QPointer>
#include <QTemporaryDir>

class QLabel;
class QPlainTextEdit;
class QProgressBar;
class QPushButton;

class TextPage : public Page
{
    Q_OBJECT
public:
    explicit TextPage(App &app);
    void readFiles(const QStringList &files);
    void readImage(const QImage &image);

protected:
    void dragEnterEvent(QDragEnterEvent *event) override;
    void dropEvent(QDropEvent *event) override;

private:
    Ocr *begin(const QString &name);
    void stop();
    void show(const QString &text, const QString &pdf);
    void chooseFiles();
    void savePdf();
    void saveText();

    App &m_app;
    QPointer<Ocr> m_job;
    QTemporaryDir m_folder;
    QString m_pdf;
    QString m_source; // the first file, to suggest a name and folder from
    QLabel *m_status;
    QProgressBar *m_progress;
    QPushButton *m_cancel;
    QPlainTextEdit *m_text;
    QPushButton *m_copy;
    QPushButton *m_saveText;
    QPushButton *m_savePdf;
};
