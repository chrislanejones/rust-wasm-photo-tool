#include "keyboard.h"

#include "fake-input-client.h"
#include <QGuiApplication>
#include <QStringList>
#include <linux/input-event-codes.h>
#include <wayland-client.h>

Keyboard::Keyboard()
{
    auto *wayland = qGuiApp->nativeInterface<QNativeInterface::QWaylandApplication>();
    if (!wayland)
        return;
    m_display = wayland->display();

    // A queue of our own, so waiting for the answer does not run Qt's events.
    auto *queue = wl_display_create_queue(m_display);
    auto *wrapped = static_cast<wl_display *>(wl_proxy_create_wrapper(m_display));
    wl_proxy_set_queue(reinterpret_cast<wl_proxy *>(wrapped), queue);
    auto *registry = wl_display_get_registry(wrapped);
    wl_proxy_wrapper_destroy(wrapped);

    static const wl_registry_listener listener{
        [](void *data, wl_registry *registry, uint32_t name, const char *interface, uint32_t version) {
            if (qstrcmp(interface, org_kde_kwin_fake_input_interface.name) == 0) {
                static_cast<Keyboard *>(data)->m_input = static_cast<org_kde_kwin_fake_input *>(
                    wl_registry_bind(registry, name, &org_kde_kwin_fake_input_interface, std::min(version, 4u)));
            }
        },
        [](void *, wl_registry *, uint32_t) {}};
    wl_registry_add_listener(registry, &listener, this);
    wl_display_roundtrip_queue(m_display, queue);
    wl_registry_destroy(registry);

    if (m_input) {
        wl_proxy_set_queue(reinterpret_cast<wl_proxy *>(m_input), nullptr);
        if (org_kde_kwin_fake_input_get_version(m_input) < ORG_KDE_KWIN_FAKE_INPUT_KEYBOARD_KEY_SINCE_VERSION) {
            org_kde_kwin_fake_input_destroy(m_input);
            m_input = nullptr;
        } else {
            org_kde_kwin_fake_input_authenticate(m_input, "Mouse Companion", "Paste the item you picked");
        }
    }
    wl_event_queue_destroy(queue);
}

Keyboard::~Keyboard()
{
    if (m_input)
        org_kde_kwin_fake_input_destroy(m_input);
}

void Keyboard::key(unsigned code, bool down)
{
    org_kde_kwin_fake_input_keyboard_key(
        m_input, code, down ? WL_KEYBOARD_KEY_STATE_PRESSED : WL_KEYBOARD_KEY_STATE_RELEASED);
}

bool Keyboard::isTerminal(const QString &windowClass)
{
    static const QStringList terminals{"konsole", "yakuake", "alacritty", "kitty", "ghostty", "foot", "wezterm",
                                       "xterm", "terminator", "tilix", "ptyxis", "gnome-terminal", "kgx", "warp",
                                       "rio", "contour", "xfce4-terminal"};
    const auto name = windowClass.toLower();
    // Matches both "konsole" and reverse-domain names such as "org.kde.konsole".
    return std::any_of(terminals.cbegin(), terminals.cend(), [&](auto &terminal) {
        return name == terminal || name.endsWith('.' + terminal);
    });
}

void Keyboard::paste(const QString &windowClass)
{
    if (!m_input)
        return;
    const bool shift = isTerminal(windowClass);
    key(KEY_LEFTCTRL, true);
    if (shift)
        key(KEY_LEFTSHIFT, true);
    key(KEY_V, true);
    key(KEY_V, false);
    if (shift)
        key(KEY_LEFTSHIFT, false);
    key(KEY_LEFTCTRL, false);
    wl_display_flush(m_display);
}
