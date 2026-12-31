#include "awake.h"

#include <QDBusInterface>
#include <QDBusReply>
#include <QLocale>
#include <QSettings>

static const auto Sleep = QStringLiteral("org.freedesktop.PowerManagement.Inhibit");
static const auto SleepPath = QStringLiteral("/org/freedesktop/PowerManagement/Inhibit");
static const auto Screen = QStringLiteral("org.freedesktop.ScreenSaver");
static const auto ScreenPath = QStringLiteral("/org/freedesktop/ScreenSaver");

Awake::Awake(QObject *parent) : QObject(parent)
{
    QSettings settings;
    m_screen = settings.value("awake/screen", true).toBool();
    m_timer.setSingleShot(true);
    connect(&m_timer, &QTimer::timeout, this, [this] { set(0); });
    if (settings.value("awake/forever", false).toBool())
        restore(12);
}

// At login this can start before KDE's power service does, so keep trying for a minute.
void Awake::restore(int tries)
{
    set(Forever);
    if (active() || tries == 0)
        return;
    QSettings().setValue("awake/forever", true); // set() saw it fail and saved "off"
    QTimer::singleShot(5000, this, [this, tries] {
        if (!active() && QSettings().value("awake/forever").toBool())
            restore(tries - 1);
    });
}

Awake::~Awake()
{
    release();
}

uint Awake::inhibit(const QString &service, const QString &path)
{
    QDBusInterface power(service, path, service);
    const QDBusReply<uint> cookie = power.call("Inhibit", "Mouse Companion", "Keep awake is on");
    if (!cookie.isValid())
        qWarning("Keep awake: %s", qPrintable(cookie.error().message()));
    return cookie.isValid() ? cookie.value() : 0;
}

void Awake::hold()
{
    m_sleepCookie = inhibit(Sleep, SleepPath);
    if (m_screen)
        m_screenCookie = inhibit(Screen, ScreenPath);
}

void Awake::release()
{
    if (m_sleepCookie)
        QDBusInterface(Sleep, SleepPath, Sleep).call("UnInhibit", m_sleepCookie);
    if (m_screenCookie)
        QDBusInterface(Screen, ScreenPath, Screen).call("UnInhibit", m_screenCookie);
    m_sleepCookie = m_screenCookie = 0;
}

void Awake::set(int minutes)
{
    release();
    m_timer.stop();
    m_minutes = minutes;
    if (minutes != 0) {
        hold();
        if (!m_sleepCookie) // the power service did not answer, so do not claim it is on
            m_minutes = 0;
    }
    if (m_minutes > 0) {
        m_until = QDateTime::currentDateTime().addSecs(minutes * 60);
        m_timer.start(minutes * 60 * 1000);
    }
    QSettings().setValue("awake/forever", m_minutes == Forever);
    Q_EMIT changed();
}

void Awake::setKeepScreenOn(bool on)
{
    if (m_screen == on)
        return;
    m_screen = on;
    QSettings().setValue("awake/screen", on);
    if (active()) {
        release();
        hold();
    }
    Q_EMIT changed();
}

QString Awake::summary() const
{
    if (!active())
        return tr("Normal sleep settings apply");
    if (m_minutes == Forever)
        return tr("Awake until you turn it off");
    return tr("Awake until %1").arg(QLocale().toString(m_until.time(), QLocale::ShortFormat));
}
