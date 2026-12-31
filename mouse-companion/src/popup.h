#pragma once
#include "app.h"

#include <QWidget>
#include <functional>

class QButtonGroup;
class QFrame;
class QStackedWidget;
class QToolButton;
class TextPage;

// One tab. opened() runs each time the tab comes into view.
class Page : public QWidget
{
    Q_OBJECT
public:
    using QWidget::QWidget;
    virtual void opened() {}
};

// The window that opens at the pointer.
class Popup : public QWidget
{
    Q_OBJECT
public:
    explicit Popup(App &app);

    void open(Tab tab);
    Tab tab() const;
    bool pinned() const;
    void readFiles(const QStringList &files);

    // Runs when no Shift, Ctrl, Alt or Win is held. Pasting while Shift is still
    // down would arrive as Ctrl+Shift+V.
    void whenKeysReleased(std::function<void()> run);

protected:
    void paintEvent(QPaintEvent *event) override;
    void changeEvent(QEvent *event) override;
    void hideEvent(QHideEvent *event) override;
    bool eventFilter(QObject *object, QEvent *event) override;

private:
    void addTab(Page *page, const QString &icon, const QString &name);
    void closeIfLeft();

    App &m_app;
    QStackedWidget *m_pages;
    QButtonGroup *m_tabs;
    QLayout *m_tabRow;
    QToolButton *m_pin;
    QFrame *m_banner;
    TextPage *m_text;
    std::function<void()> m_waiting;
};
