#pragma once
#include "popup.h"

class QLabel;
class QLineEdit;
class QListView;
class QToolButton;
class ClipModel;

class ClipboardPage : public Page
{
    Q_OBJECT
public:
    ClipboardPage(App &app, Popup &popup);
    void opened() override;

protected:
    bool eventFilter(QObject *object, QEvent *event) override;

private:
    void refresh();
    void pick(const QModelIndex &index, bool plainText);
    void menu(const QPoint &at);

    App &m_app;
    Popup &m_popup;
    QLineEdit *m_search;
    QToolButton *m_pinned;
    QListView *m_list;
    QLabel *m_empty;
    ClipModel *m_model;
};
