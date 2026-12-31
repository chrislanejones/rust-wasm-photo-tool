#include "emoji.h"
#include "history.h"
#include "keyboard.h"
#include "kwin.h"

#include <QTemporaryDir>
#include <QTest>

class Unit : public QObject
{
    Q_OBJECT

    static QString copy(History &history, const QString &text)
    {
        QMimeData mime;
        mime.setText(text);
        return history.record(&mime);
    }
    static QString copy(History &history, const QImage &image)
    {
        QMimeData mime;
        mime.setImageData(image);
        return history.record(&mime);
    }
    static QImage picture(QColor color)
    {
        QImage image(40, 20, QImage::Format_RGB32);
        image.fill(color);
        return image;
    }

private Q_SLOTS:
    void copyingAgainMovesItUp()
    {
        QTemporaryDir folder;
        History history(folder.path());
        const auto one = copy(history, "one");
        copy(history, "two");
        QCOMPARE(copy(history, "one"), one);
        QCOMPARE(history.clips().size(), 2);
        QCOMPARE(history.clips()[0].text, "one");
    }

    void secretsAndOurOwnPastesAreNotRecorded()
    {
        QTemporaryDir folder;
        History history(folder.path());
        QMimeData secret;
        secret.setText("hunter2");
        secret.setData("x-kde-passwordManagerHint", "secret");
        QVERIFY(history.record(&secret).isEmpty());
        QMimeData ours;
        ours.setText("x");
        ours.setData(History::OwnMark, "1");
        QVERIFY(history.record(&ours).isEmpty());
        QVERIFY(copy(history, "  \n ").isEmpty());
        QVERIFY(history.clips().isEmpty());
    }

    void pinnedOutliveTheLimitAndClear()
    {
        QTemporaryDir folder;
        History history(folder.path());
        history.setLimit(2);
        history.togglePin(copy(history, "keep me"));
        for (const auto *text : {"a", "b", "c"})
            copy(history, QString(text));
        QCOMPARE(history.clips().size(), 3);
        history.clearUnpinned();
        QCOMPARE(history.clips().size(), 1);
        QCOMPARE(history.clips()[0].text, "keep me");
    }

    void restartKeepsTextPicturesAndFiles()
    {
        QTemporaryDir folder;
        {
            History history(folder.path());
            copy(history, "héllo 👋");
            copy(history, picture(Qt::red));
            QMimeData files;
            files.setUrls({QUrl::fromLocalFile("/tmp/scan.PDF"), QUrl::fromLocalFile("/tmp/notes.odt")});
            history.record(&files);
        }
        History history(folder.path());
        QCOMPARE(history.clips().size(), 3);
        QCOMPARE(history.clips()[0].readableFiles(), QStringList{"/tmp/scan.PDF"});
        QCOMPARE(history.image(history.clips()[1]).pixelColor(3, 3), QColor(Qt::red));
        QCOMPARE(history.clips()[2].text, "héllo 👋");
        const auto open = QFile::permissions(folder.filePath("history.json"))
            & (QFile::ReadGroup | QFile::ReadOther | QFile::WriteGroup | QFile::WriteOther);
        QVERIFY(!open);
    }

    void forgettingOnRestartKeepsOnlyPinned()
    {
        QTemporaryDir folder;
        {
            History history(folder.path());
            history.setKeepAfterRestart(false);
            copy(history, picture(Qt::blue));
            history.togglePin(copy(history, picture(Qt::green)));
            copy(history, "gone");
        }
        History history(folder.path());
        QCOMPARE(history.clips().size(), 1);
        QCOMPARE(QDir(folder.path()).entryList({"*.png"}).size(), 1);
    }

    void deletingAPictureDeletesItsFile()
    {
        QTemporaryDir folder;
        History history(folder.path());
        history.remove(copy(history, picture(Qt::red)));
        QVERIFY(QDir(folder.path()).entryList({"*.png"}).isEmpty());
    }

    void plainTextPasteDropsFormatting()
    {
        QTemporaryDir folder;
        History history(folder.path());
        QMimeData mime;
        mime.setText("bold");
        mime.setHtml("<b>bold</b>");
        const auto *clip = history.find(history.record(&mime));
        QScopedPointer<QMimeData> full(history.mimeFor(*clip)), plain(history.mimeFor(*clip, true));
        QVERIFY(full->hasHtml());
        QVERIFY(!plain->hasHtml());
        QCOMPARE(plain->text(), "bold");
    }

    void emojiSearch_data()
    {
        QTest::addColumn<QString>("query");
        QTest::addColumn<QString>("first");
        QTest::newRow("name") << "thumbs up" << "👍";
        QTest::newRow("half typed") << "thumbs u" << "👍";
        QTest::newRow("animal") << "horse" << "🐎";
        QTest::newRow("food") << "pizza" << "🍕";
        QTest::newRow("fire") << "fire" << "🔥";
        QTest::newRow("short names first") << "hand" << "👋";
        QTest::newRow("capitals") << "Rocket" << "🚀";
    }
    void emojiSearch()
    {
        QFETCH(QString, query);
        QFETCH(QString, first);
        const auto found = searchEmoji(query);
        QVERIFY(!found.isEmpty());
        QCOMPARE(found[0]->symbol, first);
    }
    void emojiSearchFindsNothing()
    {
        QVERIFY(searchEmoji("zzzzqq").isEmpty());
        QVERIFY(searchEmoji("  ").isEmpty());
        QCOMPARE(allEmoji().size(), 1923);
    }

    void widths()
    {
        const auto thirds = KWin::parseWidths("1 1 1");
        QCOMPARE(thirds.size(), 3);
        QCOMPARE(thirds[0], 1 / 3.0);
        QCOMPARE(KWin::parseWidths("30, 40, 30%"), (QList<double>{0.3, 0.4, 0.3}));
        for (const auto *bad : {"", "100", "0 1", "1 99", "abc", "1 1 1 1 1 1 1 1 1"})
            QVERIFY2(KWin::parseWidths(bad).isEmpty(), bad);
    }

    void terminals()
    {
        QVERIFY(Keyboard::isTerminal("org.kde.konsole"));
        QVERIFY(Keyboard::isTerminal("Alacritty"));
        QVERIFY(!Keyboard::isTerminal("firefox"));
        QVERIFY(!Keyboard::isTerminal(""));
    }
};

QTEST_MAIN(Unit)
#include "unit.moc"
