pragma ValueTypeBehavior: Addressable

import QtQuick
import org.kde.plasma.workspace.dbus as DBus

Item {
    id: probe
    property var wallpaper: null
    property string pluginName
    property string outputName
    property string design
    property bool announced: false
    property int stableSamples: 0

    visible: false
    enabled: false

    function anyVisible(item, predicate) {
        if (!item || !item.visible || item.opacity < .15)
            return false
        if (predicate(item))
            return true
        for (const child of item.children ?? []) {
            if (anyVisible(child, predicate))
                return true
        }
        return false
    }

    function displayed() {
        if (!wallpaper || wallpaper.width < 1 || wallpaper.height < 1 || wallpaper.loading === true)
            return false
        if (pluginName === "luisbocanegra.smart.video.wallpaper.reborn") {
            return anyVisible(wallpaper, item => {
                if (item.videoSink === undefined)
                    return false
                if (item.sourceRect?.width > 0 && item.sourceRect?.height > 0)
                    return true
                // Smart Video can restore the position and pause before submitting
                // a frame when a maximized window covers this screen.
                return wallpaper.playing === false && item.parent?.firstFrame === false
            })
        }
        if (pluginName === "local.web.wallpaper") {
            // A covered screen intentionally keeps its web wallpaper frozen.
            return wallpaper.paused === true
                || anyVisible(wallpaper, item => item.loadProgress === 100 && item.loading === false)
        }
        if (pluginName === "org.kde.image" || pluginName === "org.kde.slideshow") {
            return anyVisible(wallpaper, item => item.currentItem?.status === Image.Ready
                              && item.busy === false)
        }
        return true
    }

    property DBus.dbusMessage message: ({
        service: "local.desk.ThemeTransition",
        path: "/Transition",
        iface: "local.desk.ThemeTransition",
        member: "wallpaperReady",
        arguments: [outputName, design],
        signature: "(ss)"
    })

    DBus.DBusServiceWatcher {
        id: watcher
        busType: DBus.BusType.Session
        watchedService: "local.desk.ThemeTransition"
        onRegisteredChanged: {
            probe.announced = false
            probe.stableSamples = 0
        }
    }

    Timer {
        interval: 65
        running: watcher.registered && !probe.announced && probe.outputName !== ""
        repeat: true
        onTriggered: {
            probe.stableSamples = probe.displayed() ? probe.stableSamples + 1 : 0
            // Give the loaded media time to submit a frame under the transition.
            if (probe.stableSamples < 3)
                return
            probe.announced = true
            const reply = DBus.SessionBus.asyncCall(probe.message)
            reply.finished.connect(() => reply.destroy())
        }
    }
}
