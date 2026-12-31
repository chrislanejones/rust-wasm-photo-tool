#include "textpage.h"

#include "ocr.h"

#include <QDragEnterEvent>
#include <QFileDialog>
#include <QFileInfo>
#include <QLabel>
#include <QMessageBox>
#include <QMimeData>
#include <QPlainTextEdit>
#include <QProgressBar>
#include <QPushButton>
#include <QSaveFile>
#include <QVBoxLayout>

TextPage::TextPage(App &app)
    : m_app(app)
{
    setAcceptDrops(true);
    auto *snip = new QPushButton(QIcon::fromTheme("transform-crop"), tr("Snip the screen"));
    snip->setToolTip(tr("Draw a box around some words to copy them (Win+Shift+T)"));
    auto *open = new QPushButton(QIcon::fromTheme("document-open"), tr("Open a PDF or picture…"));
    auto *top = new QHBoxLayout;
    top->addWidget(snip, 1);
    top->addWidget(open, 1);

    m_status = new QLabel;
    m_status->setWordWrap(true);
    m_progress = new QProgressBar;
    m_cancel = new QPushButton(tr("Stop"));
    auto *working = new QHBoxLayout;
    working->addWidget(m_progress, 1);
    working->addWidget(m_cancel);

    m_text = new QPlainTextEdit;
    m_text->setAcceptDrops(false); // so files land on the page
    m_text->setPlaceholderText(tr("Drop a scanned PDF or a picture here.\n\nEverything is read on this computer. "
                                  "Nothing is uploaded."));
    m_copy = new QPushButton(QIcon::fromTheme("edit-copy"), tr("Copy all"));
    m_saveText = new QPushButton(tr("Save text…"));
    m_savePdf = new QPushButton(tr("Save searchable PDF…"));
    m_savePdf->setToolTip(tr("The same pages, but you can select and search the words"));
    auto *bottom = new QHBoxLayout;
    bottom->addWidget(m_copy);
    bottom->addWidget(m_saveText);
    bottom->addWidget(m_savePdf);

    auto *layout = new QVBoxLayout(this);
    layout->setContentsMargins(0, 0, 0, 0);
    layout->addLayout(top);
    layout->addWidget(m_status);
    layout->addLayout(working);
    layout->addWidget(m_text, 1);
    layout->addLayout(bottom);

    connect(snip, &QPushButton::clicked, &app, &App::Snip);
    connect(open, &QPushButton::clicked, this, &TextPage::chooseFiles);
    connect(m_cancel, &QPushButton::clicked, this, [this] {
        stop();
        m_status->setText(tr("Stopped"));
    });
    connect(m_copy, &QPushButton::clicked, this, [this] {
        m_app.copyText(m_text->toPlainText());
        m_status->setText(tr("Copied"));
        m_status->show();
    });
    connect(m_saveText, &QPushButton::clicked, this, &TextPage::saveText);
    connect(m_savePdf, &QPushButton::clicked, this, &TextPage::savePdf);
    connect(m_text, &QPlainTextEdit::textChanged, this, [this] {
        const bool any = !m_text->document()->isEmpty();
        m_copy->setEnabled(any);
        m_saveText->setEnabled(any);
    });
    m_copy->setEnabled(false);
    m_saveText->setEnabled(false);
    m_savePdf->setEnabled(false);
    m_status->hide();
    stop();
}

void TextPage::stop()
{
    delete m_job;
    m_progress->hide();
    m_cancel->hide();
}

Ocr *TextPage::begin(const QString &name)
{
    stop();
    m_text->clear();
    m_pdf.clear();
    m_savePdf->setEnabled(false);
    m_status->setText(tr("Reading %1…").arg(name));
    m_status->show();
    m_progress->setRange(0, 0);
    m_progress->show();
    m_cancel->show();

    auto *job = new Ocr(this);
    m_job = job;
    connect(job, &Ocr::progress, this, [this](int done, int total) {
        if (total > 1) { // one page has no steps to show, so the bar just moves
            m_progress->setRange(0, total);
            m_progress->setValue(done);
            m_progress->setFormat(tr("%v of %m pages"));
        }
    });
    connect(job, &Ocr::finished, this, &TextPage::show);
    connect(job, &Ocr::failed, this, [this](const QString &why) {
        m_progress->hide();
        m_cancel->hide();
        m_status->setText(why);
        if (!isVisible())
            m_app.notify(tr("Could not read that"), why);
    });
    return job;
}

void TextPage::show(const QString &text, const QString &pdf)
{
    m_progress->hide();
    m_cancel->hide();
    m_text->setPlainText(text);
    m_status->setText(text.isEmpty() ? tr("No text found")
                                     : tr("Done. Check names and numbers: reading a picture is never perfect."));
    if (!pdf.isEmpty()) {
        const auto kept = m_folder.filePath("searchable.pdf");
        QFile::remove(kept);
        if (QFile::rename(pdf, kept) || QFile::copy(pdf, kept))
            m_pdf = kept;
    }
    m_savePdf->setEnabled(!m_pdf.isEmpty() && !text.isEmpty());
    if (!isVisible())
        m_app.notify(tr("Text is ready"), tr("Open the Text tab to see it."));
}

void TextPage::readFiles(const QStringList &files)
{
    if (files.isEmpty())
        return;
    m_source = files.first();
    begin(files.size() == 1 ? QFileInfo(m_source).fileName() : tr("%1 files").arg(files.size()))->readFiles(files);
}

void TextPage::readImage(const QImage &image)
{
    m_source.clear();
    begin(tr("the picture"))->readImage(image);
}

void TextPage::chooseFiles()
{
    readFiles(QFileDialog::getOpenFileNames(this, tr("Read text from"), {},
                                            tr("PDFs and pictures (*.pdf *.png *.jpg *.jpeg *.tif *.tiff *.webp *.bmp)")));
}

static QString suggestion(const QString &source, const QString &ending)
{
    if (source.isEmpty())
        return "text" + ending;
    const QFileInfo file(source);
    return file.path() + '/' + file.completeBaseName() + ending;
}

void TextPage::saveText()
{
    const auto name = QFileDialog::getSaveFileName(this, tr("Save text"), suggestion(m_source, ".txt"), tr("Text (*.txt)"));
    if (name.isEmpty())
        return;
    QSaveFile file(name);
    if (!file.open(QIODevice::WriteOnly) || file.write(m_text->toPlainText().toUtf8()) < 0 || !file.commit())
        m_status->setText(tr("Could not save: %1").arg(file.errorString()));
    else
        m_status->setText(tr("Saved %1").arg(QFileInfo(name).fileName()));
}

void TextPage::savePdf()
{
    const auto name = QFileDialog::getSaveFileName(this, tr("Save searchable PDF"),
                                                   suggestion(m_source, "-searchable.pdf"), tr("PDF (*.pdf)"));
    if (name.isEmpty())
        return;
    QFile from(m_pdf);
    QSaveFile to(name); // keeps an old file whole if this one cannot be written
    if (!from.open(QIODevice::ReadOnly) || !to.open(QIODevice::WriteOnly) || to.write(from.readAll()) < 0 || !to.commit())
        m_status->setText(tr("Could not save: %1").arg(to.errorString()));
    else
        m_status->setText(tr("Saved %1").arg(QFileInfo(name).fileName()));
}

static QStringList dropped(const QMimeData *mime)
{
    Clip clip;
    clip.urls = mime->urls();
    return clip.readableFiles();
}

void TextPage::dragEnterEvent(QDragEnterEvent *event)
{
    if (!dropped(event->mimeData()).isEmpty())
        event->acceptProposedAction();
}

void TextPage::dropEvent(QDropEvent *event)
{
    event->acceptProposedAction();
    readFiles(dropped(event->mimeData()));
}
