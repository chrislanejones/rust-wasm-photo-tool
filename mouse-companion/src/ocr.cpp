#include "ocr.h"

#include <QFileInfo>
#include <QImageReader>
#include <QProcess>
#include <QRegularExpression>
#include <QSettings>
#include <QThread>

constexpr int PdfDpi = 300;

Ocr::Ocr(QObject *parent) : QObject(parent) {}

Ocr::~Ocr()
{
    cancel();
}

QStringList Ocr::languages()
{
    static const QStringList found = [] {
        QProcess process;
        process.start("tesseract", {"--list-langs"});
        process.waitForFinished(5000);
        auto lines = QString::fromUtf8(process.readAllStandardOutput()).split('\n', Qt::SkipEmptyParts);
        if (!lines.isEmpty())
            lines.removeFirst(); // "List of available languages in ..."
        return lines;
    }();
    return found;
}

QString Ocr::path(int index, const QString &ending) const
{
    return m_folder.filePath(QStringLiteral("%1%2").arg(index, 5, 10, QChar('0')).arg(ending));
}

QProcess *Ocr::run(const QString &program, const QStringList &arguments, std::function<void(QProcess *)> done)
{
    auto *process = new QProcess(this);
    auto environment = QProcessEnvironment::systemEnvironment();
    environment.insert("OMP_THREAD_LIMIT", "1"); // pages already run side by side
    process->setProcessEnvironment(environment);
    connect(process, &QProcess::errorOccurred, this, [this, program](QProcess::ProcessError error) {
        if (error == QProcess::FailedToStart)
            fail(tr("%1 is not installed").arg(program));
    });
    connect(process, &QProcess::finished, this, [this, process, done] {
        process->deleteLater();
        if (!m_stopped)
            done(process);
    });
    process->start(program, arguments);
    return process;
}

void Ocr::cancel()
{
    m_stopped = true;
    for (auto *process : findChildren<QProcess *>()) {
        process->disconnect(this);
        process->kill();
        process->waitForFinished(1000);
    }
}

void Ocr::fail(const QString &why)
{
    if (m_stopped)
        return;
    m_stopped = true;
    Q_EMIT failed(why);
    deleteLater();
}

void Ocr::readImage(const QImage &image)
{
    // Screen text is about 96 dpi and Tesseract is trained on 300, so enlarge it.
    auto big = image.convertToFormat(QImage::Format_RGB32);
    const double scale = std::min(3.0, 6000.0 / std::max(1, std::max(big.width(), big.height())));
    if (scale > 1)
        big = big.scaled(big.size() * scale, Qt::KeepAspectRatio, Qt::SmoothTransformation);
    const auto file = path(0, ".png");
    if (!big.save(file, "PNG", 90)) {
        // Queued, so the caller has connected its signals by then.
        QMetaObject::invokeMethod(this, [this] { fail(tr("Could not read that picture")); }, Qt::QueuedConnection);
        return;
    }
    m_pages = {Page{file, 0, {}}};
    m_mode = "6"; // one block of text: a snip has no page layout
    m_started = 1;
    read(0, file, 300);
}

void Ocr::readFiles(const QStringList &files)
{
    m_wantPdf = true;
    // 1 also turns sideways scans upright, but needs Tesseract's "osd" data.
    m_mode = languages().contains("osd") ? "1" : "3";
    countPages(files);
}

void Ocr::countPages(const QStringList &files)
{
    if (files.isEmpty()) {
        next();
        return;
    }
    const auto file = files.first();
    const auto rest = files.mid(1);
    if (QFileInfo(file).suffix().compare("pdf", Qt::CaseInsensitive) != 0) {
        m_pages << Page{file, 0, {}};
        countPages(rest);
        return;
    }
    run("pdfinfo", {file}, [this, file, rest](QProcess *process) {
        static const QRegularExpression pages("^Pages:\\s+(\\d+)", QRegularExpression::MultilineOption);
        const auto match = pages.match(QString::fromUtf8(process->readAllStandardOutput()));
        if (!match.hasMatch()) {
            const bool locked = process->readAllStandardError().contains("password");
            const auto name = QFileInfo(file).fileName();
            fail(locked ? tr("%1 needs a password to open").arg(name) : tr("%1 is not a readable PDF").arg(name));
            return;
        }
        for (int number = 1; number <= match.captured(1).toInt(); ++number)
            m_pages << Page{file, number, {}};
        countPages(rest);
    });
}

void Ocr::next()
{
    if (m_pages.isEmpty()) {
        fail(tr("There is nothing to read"));
        return;
    }
    Q_EMIT progress(m_done, m_pages.size());
    const int together = std::clamp(QThread::idealThreadCount() - 1, 1, 8);
    while (!m_stopped && m_started < m_pages.size() && m_started - m_done < together)
        draw(m_started++);
}

void Ocr::draw(int index)
{
    const auto &page = m_pages[index];
    if (page.number == 0) {
        QImageReader reader(page.source);
        // Photos have no useful dpi; assume the picture is a letter page across.
        const int width = reader.size().width();
        read(index, page.source, std::clamp(int(width / 8.5), 70, 600));
        return;
    }
    const auto number = QString::number(page.number);
    run("pdftoppm",
        {"-r", QString::number(PdfDpi), "-f", number, "-l", number, "-singlefile", "-jpeg", "-jpegopt", "quality=85",
         page.source, path(index, "")},
        [this, index](QProcess *) { read(index, path(index, ".jpg"), PdfDpi); });
}

void Ocr::read(int index, const QString &picture, int dpi)
{
    const auto known = languages();
    auto language = QSettings().value("ocr/language", "eng").toString();
    if (!known.contains(language) && !known.isEmpty())
        language = known.first();

    QStringList arguments{picture, path(index, "-out"), "-l", language, "--psm", m_mode, "--dpi", QString::number(dpi)};
    arguments << "txt";
    if (m_wantPdf)
        arguments << "pdf";
    run("tesseract", arguments, [this, index](QProcess *process) {
        QFile text(path(index, "-out.txt"));
        if (process->exitCode() != 0 || !text.open(QIODevice::ReadOnly)) {
            const auto &page = m_pages[index];
            const auto name = QFileInfo(page.source).fileName();
            const auto detail = QString::fromUtf8(process->readAllStandardError()).trimmed().section('\n', -1);
            fail(page.number ? tr("Could not read page %1 of %2: %3").arg(page.number).arg(name, detail)
                             : tr("Could not read the picture: %1").arg(detail));
            return;
        }
        m_pages[index].text = QString::fromUtf8(text.readAll()).remove('\f').trimmed();
        pageDone(index);
    });
}

void Ocr::pageDone(int index)
{
    QFile::remove(path(index, ".jpg"));
    ++m_done;
    if (m_done == m_pages.size()) {
        Q_EMIT progress(m_done, m_done);
        join();
    } else {
        next();
    }
}

void Ocr::join()
{
    QStringList texts;
    for (const auto &page : std::as_const(m_pages))
        texts << page.text;
    const auto text = texts.join("\n\n").trimmed();
    if (!m_wantPdf) {
        Q_EMIT finished(text, {});
        deleteLater();
        return;
    }
    if (m_pages.size() == 1) {
        Q_EMIT finished(text, path(0, "-out.pdf"));
        deleteLater();
        return;
    }
    QStringList arguments;
    for (int i = 0; i < m_pages.size(); ++i)
        arguments << path(i, "-out.pdf");
    const auto joined = m_folder.filePath("joined.pdf");
    arguments << joined;
    run("pdfunite", arguments, [this, text, joined](QProcess *) {
        // The text is what matters most, so a failed join still hands that over.
        Q_EMIT finished(text, QFile::exists(joined) ? joined : QString());
        deleteLater();
    });
}
