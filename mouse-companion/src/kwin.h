#pragma once
#include <QList>
#include <QObject>
#include <QStringList>

class QScreen;

// Talks to KWin, KDE's window manager, by handing it small scripts.
class KWin : public QObject
{
    Q_OBJECT
public:
    explicit KWin(QObject *parent = nullptr);
    ~KWin() override;

    bool start(); // loads data/companion.js; false when KWin is not running
    void applyLayout(const QString &screenName, const QString &screenKey, const QList<double> &widths,
                     const QStringList &doneDesktops);
    void moveToZone(int step, const QStringList &zonedScreens);
    void focusPrevious();
    void editZones(); // KDE's own full-screen editor (Win+T)

    // Names a monitor by make, model and serial, so it is known on any port.
    static QString screenKey(const QScreen *screen);
    // "30 40 30" -> 0.3, 0.4, 0.3. Empty when it is not 2 to 8 usable widths.
    static QList<double> parseWidths(const QString &text);

private:
    int load(const QString &code, const QString &name);
    void runOnce(const QString &call);
    int m_count = 0;
};
