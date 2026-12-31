#include "emoji.h"

#include <QFile>
#include <QRegularExpression>

static QStringList wordsIn(const QString &text)
{
    static const QRegularExpression gaps("[\\s,:_-]+");
    return text.toLower().split(gaps, Qt::SkipEmptyParts);
}

const QList<Emoji> &allEmoji()
{
    static const QList<Emoji> list = [] {
        QList<Emoji> emoji;
        QFile file(":/emoji.tsv");
        if (!file.open(QIODevice::ReadOnly))
            return emoji;
        const auto lines = QString::fromUtf8(file.readAll()).split('\n', Qt::SkipEmptyParts);
        for (const auto &line : lines) {
            const auto columns = line.split('\t');
            if (columns.size() < 5)
                continue;
            Emoji e{columns[0], columns[1].toInt(), columns[2], wordsIn(columns[2] + ' ' + columns[3]),
                    columns[4].split(' ', Qt::SkipEmptyParts)};
            e.words.removeDuplicates();
            emoji << e;
        }
        return emoji;
    }();
    return list;
}

QList<const Emoji *> searchEmoji(const QString &query)
{
    const auto typed = wordsIn(query);
    if (typed.isEmpty())
        return {};
    const auto phrase = typed.join(' ');

    struct Match { int score; qsizetype nameWords; const Emoji *emoji; };
    QList<Match> found;
    for (const auto &emoji : allEmoji()) {
        int score = 0;
        const auto name = wordsIn(emoji.name);
        for (const auto &word : typed) {
            int best = 0;
            for (const auto &candidate : emoji.words) {
                if (candidate.startsWith(word)) {
                    best = std::max(best, (candidate.size() == word.size() ? 4 : 2) + (name.contains(candidate) ? 1 : 0));
                }
            }
            if (best == 0) {
                score = 0;
                break;
            }
            score += best;
        }
        if (score == 0)
            continue;
        if (name.join(' ') == phrase)
            score += 20;
        found.append({score, name.size(), &emoji});
    }
    // "raised hand" before "face with hand over mouth"
    std::stable_sort(found.begin(), found.end(), [](auto &a, auto &b) {
        return a.score != b.score ? a.score > b.score : a.nameWords < b.nameWords;
    });

    QList<const Emoji *> result;
    for (const auto &match : std::as_const(found))
        result << match.emoji;
    return result;
}
