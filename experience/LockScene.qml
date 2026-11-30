import QtQuick

Item {
    id: scene
    required property string design
    required property color accent
    required property color secondary
    property real progress: 1
    property real originX: width * .76
    property real originY: height * .65
    property point previous: Qt.point(-1,-1)
    function stir(pos) {
        if (motion.running || !visible || width < 1) return
        originX = pos.x; originY = pos.y
        motion.restart()
    }
    HoverHandler {
        id: pointer
        blocking: false
        onPointChanged: {
            const p = point.position
            if (scene.previous.x >= 0 && Math.hypot(p.x-scene.previous.x,p.y-scene.previous.y) > 2)
                scene.stir(p)
            scene.previous = Qt.point(p.x,p.y)
        }
        onHoveredChanged: if (!hovered) scene.previous = Qt.point(-1,-1)
    }
    TapHandler {
        gesturePolicy: TapHandler.DragThreshold
        onPressedChanged: if (pressed) scene.stir(point.position)
    }
    NumberAnimation {
        id: motion
        target: scene; property: "progress"; from: 0; to: 1
        duration: scene.design === "yuno" ? 3200 : 2550
    }
    onProgressChanged: if (motion.running) art.requestPaint()
    Canvas {
        id: art
        objectName: "desk-lock-atmosphere"
        anchors.fill: parent
        visible: motion.running
        onVisibleChanged: if (visible) requestPaint()
        onPaint: {
            const c = getContext("2d"), t = scene.progress, w = width, h = height
            c.clearRect(0,0,w,h)
            c.globalAlpha = Math.sin(Math.PI*t)*.84
            c.strokeStyle = scene.accent.toString()
            c.fillStyle = scene.secondary.toString()
            c.lineWidth = 1.4
            const x = scene.originX, y = scene.originY
            function stroke(points) {
                c.beginPath(); c.moveTo(points[0],points[1])
                for (let j=2;j<points.length;j+=2) c.lineTo(points[j],points[j+1])
                c.stroke()
            }
            function oval(px,py,rx,ry) {
                c.save(); c.translate(px,py); c.scale(1,ry/rx); c.beginPath()
                c.arc(0,0,rx,0,2*Math.PI); c.stroke(); c.restore()
            }
            if (scene.design==="tide") {
                for(let i=1;i<5;i++) oval(x,y,12+t*134+i*19,6+t*46+i*7)
            } else if (scene.design==="fuji") {
                const cx=w*.73, cy=h*.29
                for(let i=0;i<3;i++){
                    const r=35+i*34, a=t*1.8+i*1.7
                    oval(cx,cy,r,r*.35)
                    c.beginPath();c.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.35,2+i,0,6.283);c.fill()
                }
            } else if (scene.design==="glass") {
                for(let i=0;i<6;i++){
                    const a=i*Math.PI/3+t*.55, r=30+t*55
                    stroke([x+Math.cos(a)*r,y+Math.sin(a)*r,
                            x+Math.cos(a+1.04)*r,y+Math.sin(a+1.04)*r,
                            x+Math.cos(a+1.42)*r*.55,y+Math.sin(a+1.42)*r*.55])
                }
            } else {
                const alpha=c.globalAlpha
                for(let i=0;i<42;i++){
                    const f=((i*317+23)%997)/997, g=((i*179+37)%991)/991
                    const px=f*w, py=g*h
                    // Keep the central login form legible on both monitors.
                    if (f>.35 && f<.65 && g>.26 && g<.77) continue
                    c.globalAlpha=alpha*(.4+.55*(i%5)/4)
                    if(scene.design==="forest"){
                        const xx=px+Math.sin(t*3+i)*14, yy=py+t*(30+i%40)
                        c.beginPath();c.arc(xx,yy,1+i%3,0,6.283);c.fill()
                        if(i%7===0){stroke([xx-4,yy,xx+4,yy]);stroke([xx,yy-4,xx,yy+4])}
                    } else if(scene.design==="oasis"){
                        const xx=Math.round((px+Math.sin(t*4+i)*22)/4)*4, yy=Math.round((py+t*46)/4)*4
                        c.fillRect(xx,yy,8,4);c.fillRect(xx+4,yy-4,4,4)
                    } else if(scene.design==="night"){
                        const xx=Math.round(px/20)*20, yy=h*.77+Math.floor(g*6)*12
                        c.globalAlpha*=Math.max(0,Math.sin(Math.PI*t+i*.11))
                        c.fillRect(xx,yy,6,8);if(i%2===0)c.fillRect(xx+9,yy,6,8)
                    } else if(scene.design==="ascii"){
                        c.font="14px monospace";c.fillText(i%2===0?"[·]":"◇",px,py-Math.floor(t*5)*5)
                    } else {
                        const xx=px+t*18, yy=py-t*8
                        stroke([xx,yy,xx+12+i%17,yy-5-i%7])
                    }
                }
            }
            c.globalAlpha=1
        }
    }
}
