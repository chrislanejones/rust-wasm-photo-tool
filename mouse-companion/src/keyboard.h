#pragma once
#include <QString>

struct org_kde_kwin_fake_input;
struct wl_display;

// Presses the paste keys for you, through the input protocol KWin gives to apps
// whose launcher asks for it (see data/mouse-companion.desktop.in).
class Keyboard
{
public:
    Keyboard();
    ~Keyboard();
    bool available() const { return m_input; }
    void paste(const QString &windowClass);
    // Terminals use Ctrl+Shift+V.
    static bool isTerminal(const QString &windowClass);

private:
    void key(unsigned code, bool down);
    org_kde_kwin_fake_input *m_input = nullptr;
    wl_display *m_display = nullptr;
};
