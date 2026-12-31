#include "kwin.h"

#include <QDBusConnection>
#include <QDBusInterface>
#include <QDBusPendingCallWatcher>
#include <QDBusReply>
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QRegularExpression>
#include <QScreen>
#include <QStandardPaths>

static const auto Service = QStringLiteral("org.kde.KWin");
static const auto Helper = QStringLiteral("mouse-companion");

static QDBusMessage scripting(const QString &method, const QVariantList &arguments)
{
    auto message = QDBusMessage::createMethodCall(Service, "/Scripting", "org.kde.kwin.Scripting", method);
    message.setArguments(arguments);
    return message;
}

static QString resource(const QString &name)
{
    QFile file(":/" + name);
    return file.open(QIODevice::ReadOnly) ? QString::fromUtf8(file.readAll()) : QString();
}

static QString quoted(const QJsonArray &value)
{
    // JSON is valid JavaScript, so names from a monitor cannot break out of the script.
    return QString::fromUtf8(QJsonDocument(value).toJson(QJsonDocument::Compact));
}

static QString scriptFile(const QString &name)
{
    return QStandardPaths::writableLocation(QStandardPaths::RuntimeLocation) + '/' + name + ".js";
}

KWin::KWin(QObject *parent) : QObject(parent) {}

KWin::~KWin()
{
    QDBusConnection::sessionBus().call(scripting("unloadScript", {Helper}), QDBus::Block, 1000);
    QFile::remove(scriptFile(Helper));
}

int KWin::load(const QString &code, const QString &name)
{
    QFile file(scriptFile(name));
    if (!file.open(QIODevice::WriteOnly) || file.write(code.toUtf8()) < 0)
        return -1;
    file.setPermissions(QFile::ReadOwner | QFile::WriteOwner);
    file.close();
    const QDBusReply<int> id = QDBusConnection::sessionBus().call(scripting("loadScript", {file.fileName(), name}));
    return id.isValid() ? id.value() : -1;
}

static QDBusPendingCall runScript(int id)
{
    return QDBusConnection::sessionBus().asyncCall(QDBusMessage::createMethodCall(
        Service, QStringLiteral("/Scripting/Script%1").arg(id), "org.kde.kwin.Script", "run"));
}

bool KWin::start()
{
    // A copy can be left behind if the app was killed.
    QDBusConnection::sessionBus().call(scripting("unloadScript", {Helper}));
    const int id = load(resource("companion.js"), Helper);
    if (id < 0)
        return false;
    runScript(id).waitForFinished();
    return true;
}

void KWin::runOnce(const QString &call)
{
    const auto name = QStringLiteral("mouse-companion-%1").arg(++m_count);
    const int id = load(resource("zones.js") + '\n' + call + '\n', name);
    if (id < 0) {
        qWarning("KWin did not take the script: %s", qPrintable(call));
        return;
    }
    auto *watcher = new QDBusPendingCallWatcher(runScript(id), this);
    connect(watcher, &QDBusPendingCallWatcher::finished, this, [name, watcher] {
        watcher->deleteLater();
        QDBusConnection::sessionBus().asyncCall(scripting("unloadScript", {name}));
        QFile::remove(scriptFile(name));
    });
}

void KWin::applyLayout(const QString &screenName, const QString &screenKey, const QList<double> &widths,
                       const QStringList &doneDesktops)
{
    QJsonArray numbers;
    for (double width : widths)
        numbers << width;
    runOnce(QStringLiteral("applyLayout(...%1);")
                .arg(quoted({screenName, screenKey, numbers, QJsonArray::fromStringList(doneDesktops)})));
}

void KWin::moveToZone(int step, const QStringList &zonedScreens)
{
    runOnce(QStringLiteral("moveToZone(...%1);").arg(quoted({step, QJsonArray::fromStringList(zonedScreens)})));
}

void KWin::focusPrevious()
{
    runOnce("focusPrevious();");
}

void KWin::editZones()
{
    auto message = QDBusMessage::createMethodCall("org.kde.kglobalaccel", "/component/kwin",
                                                  "org.kde.kglobalaccel.Component", "invokeShortcut");
    message.setArguments({"Edit Tiles"});
    QDBusConnection::sessionBus().asyncCall(message);
}

QString KWin::screenKey(const QScreen *screen)
{
    auto key = QStringList{screen->manufacturer(), screen->model(), screen->serialNumber()}.join(' ').simplified();
    if (key.isEmpty())
        key = screen->name();
    // It is used as a settings key, where a slash starts a sub-group.
    return key.replace('/', '-').replace('\\', '-');
}

QList<double> KWin::parseWidths(const QString &text)
{
    static const QRegularExpression gaps("[^0-9.]+");
    QList<double> widths;
    double total = 0;
    for (const auto &part : text.split(gaps, Qt::SkipEmptyParts)) {
        bool ok = false;
        const double width = part.toDouble(&ok);
        if (!ok || width <= 0)
            return {};
        widths << width;
        total += width;
    }
    if (widths.size() < 2 || widths.size() > 8)
        return {};
    for (auto &width : widths) {
        width /= total;
        if (width < 0.1) // KWin refuses tiles much narrower than this
            return {};
    }
    return widths;
}
