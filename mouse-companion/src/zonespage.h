#pragma once
#include "popup.h"

class QVBoxLayout;

class ZonesPage : public Page
{
    Q_OBJECT
public:
    explicit ZonesPage(App &app);
    void opened() override;

private:
    QWidget *cardFor(QScreen *screen);

    App &m_app;
    QWidget *m_cards = nullptr;
    QVBoxLayout *m_layout;
};
