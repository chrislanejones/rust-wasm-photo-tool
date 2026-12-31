#pragma once
#include <QList>
#include <QString>
#include <QStringList>

struct Emoji {
    QString symbol;
    int group = 0;
    QString name;
    QStringList words; // lower case, for searching
    QStringList skins; // empty, or the five skin tones from light to dark

    QString toned(int tone) const { return tone > 0 && skins.size() == 5 ? skins[tone - 1] : symbol; }
};

const QList<Emoji> &allEmoji();
// Best match first. Every typed word has to match the start of one of the emoji's words.
QList<const Emoji *> searchEmoji(const QString &query);
