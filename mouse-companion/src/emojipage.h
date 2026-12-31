#pragma once
#include "popup.h"

class EmojiModel;
class QButtonGroup;
class QLabel;
class QLineEdit;
class QListView;
class QModelIndex;
class QPushButton;

class EmojiPage : public Page
{
    Q_OBJECT
public:
    EmojiPage(App &app, Popup &popup);
    void opened() override;

protected:
    bool eventFilter(QObject *object, QEvent *event) override;

private:
    void refresh();
    void pick(const QModelIndex &index);
    void setTone(int tone);

    App &m_app;
    Popup &m_popup;
    QLineEdit *m_search;
    QButtonGroup *m_groups;
    QListView *m_grid;
    QLabel *m_name;
    QPushButton *m_tone;
    EmojiModel *m_model;
};
