#include "app.h"

#include <QApplication>
#include <QCommandLineParser>
#include <QDBusConnection>
#include <QDBusMessage>
#include <QFileInfo>
#include <QIcon>

#include <QSocketNotifier>

#include <csignal>
#include <sys/socket.h>
#include <unistd.h>

// Logging out ends the app with a signal. Quit normally instead, so the last copy
// is saved and temporary scans are deleted. A signal handler may only do very
// little, so it writes a byte that the event loop then sees.
static int signalPipe[2];

static void quitOnSignals()
{
    if (socketpair(AF_UNIX, SOCK_STREAM | SOCK_CLOEXEC, 0, signalPipe) != 0)
        return;
    auto *notifier = new QSocketNotifier(signalPipe[1], QSocketNotifier::Read, qApp);
    QObject::connect(notifier, &QSocketNotifier::activated, qApp, &QCoreApplication::quit);
    for (int number : {SIGTERM, SIGINT, SIGHUP}) {
        std::signal(number, [](int) {
            const char byte = 1;
            [[maybe_unused]] const auto sent = write(signalPipe[0], &byte, 1);
        });
    }
}

static const auto Name = QStringLiteral("org.mousecompanion");

int main(int argc, char *argv[])
{
    QApplication qt(argc, argv);
    QApplication::setApplicationName("mouse-companion");
    QApplication::setOrganizationName("mouse-companion");
    QApplication::setApplicationDisplayName("Mouse Companion");
    QApplication::setApplicationVersion("0.1.0");
    QApplication::setDesktopFileName("mouse-companion"); // KWin's scripts know the app by this
    QApplication::setQuitOnLastWindowClosed(false);
    QApplication::setWindowIcon(QIcon::fromTheme("mouse-companion", QIcon(":/mouse-companion.svg")));

    QCommandLineParser parser;
    parser.setApplicationDescription("Clipboard history, emoji, screen zones, text from images, and keep awake.");
    parser.addHelpOption();
    parser.addVersionOption();
    const QStringList tabs{"clipboard", "emoji", "zones", "text", "settings"};
    for (const auto &tab : tabs)
        parser.addOption({tab, "Open the " + tab + " tab."});
    parser.addOption({"snip", "Copy text from a part of the screen."});
    parser.addOption({"ocr", "Read the text in these PDFs or pictures."});
    parser.addOption({"hidden", "Start in the background."});
    parser.addPositionalArgument("files", "Files for --ocr.", "[files...]");
    parser.process(qt);

    QString method = "Show";
    QVariantList arguments{0};
    for (int i = 0; i < tabs.size(); ++i) {
        if (parser.isSet(tabs[i]))
            arguments = {i};
    }
    if (parser.isSet("snip")) {
        method = "Snip";
        arguments = {};
    } else if (parser.isSet("ocr")) {
        QStringList files;
        for (const auto &file : parser.positionalArguments())
            files << QFileInfo(file).absoluteFilePath();
        method = "ReadFiles";
        arguments = {files};
    }

    auto bus = QDBusConnection::sessionBus();
    const bool first = bus.registerService(Name);
    if (first) {
        quitOnSignals();
        App app;
        bus.registerObject("/Companion", &app, QDBusConnection::ExportScriptableSlots);
        // Runs once the event loop is going, the same way as for a second command.
        if (!parser.isSet("hidden"))
            QMetaObject::invokeMethod(&app, [&app, method, arguments] {
                if (method == "Snip")
                    app.Snip();
                else if (method == "ReadFiles")
                    app.ReadFiles(arguments[0].toStringList());
                else
                    app.Show(arguments[0].toInt());
            }, Qt::QueuedConnection);
        return qt.exec();
    }
    if (parser.isSet("hidden"))
        return 0;
    auto call = QDBusMessage::createMethodCall(Name, "/Companion", "org.mousecompanion.Companion", method);
    call.setArguments(arguments);
    const auto reply = bus.call(call);
    if (reply.type() == QDBusMessage::ErrorMessage) {
        qWarning("%s", qPrintable(reply.errorMessage()));
        return 1;
    }
    return 0;
}
