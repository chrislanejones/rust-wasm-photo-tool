#pragma once
#include <QDateTime>
#include <QObject>
#include <QTimer>

// Stops the computer going to sleep, like Awake in PowerToys.
class Awake : public QObject
{
    Q_OBJECT
public:
    explicit Awake(QObject *parent = nullptr);
    ~Awake() override;

    static constexpr int Forever = -1;
    void set(int minutes); // 0 turns it off
    void setKeepScreenOn(bool on);

    bool active() const { return m_minutes != 0; }
    int minutes() const { return m_minutes; }
    bool keepScreenOn() const { return m_screen; }
    QString summary() const;

Q_SIGNALS:
    void changed();

private:
    void restore(int tries);
    void hold();
    void release();
    uint inhibit(const QString &service, const QString &path);

    int m_minutes = 0;
    bool m_screen = true;
    uint m_sleepCookie = 0;
    uint m_screenCookie = 0;
    QTimer m_timer;
    QDateTime m_until;
};
