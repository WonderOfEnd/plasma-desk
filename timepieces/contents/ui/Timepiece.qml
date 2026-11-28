import QtQuick
import "Drawing.js" as Art

Canvas {
    id: face
    property string design: "fuji"
    property string display: "dial"
    property date now: new Date()
    property var locale: Qt.locale()
    onDesignChanged: requestPaint()
    onDisplayChanged: requestPaint()
    onNowChanged: requestPaint()
    onLocaleChanged: requestPaint()
    onPaint: {
        const c = getContext("2d")
        c.reset()
        const dial = display === "dial"
        const w = dial ? 240 : 360
        const h = dial ? 240 : 104
        const scale = Math.min(width / w, height / h)
        c.translate((width - w * scale) / 2, (height - h * scale) / 2)
        c.scale(scale, scale)
        Art.draw(c, design, display, now, locale)
    }
}
