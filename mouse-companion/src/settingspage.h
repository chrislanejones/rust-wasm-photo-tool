#pragma once
#include "popup.h"

class QCheckBox;
class QComboBox;
class QGridLayout;
class QLabel;
class QPushButton;

class SettingsPage : public Page
{
    Q_OBJECT
public:
    explicit SettingsPage(App &app);
    void opened() override;

private:
    App &m_app;
    QComboBox *m_awake;
    QLabel *m_awakeNote;
    QList<QLabel *> m_keys;
    QPushButton *m_take;
    QCheckBox *m_login;
};
