import QtQuick

Canvas {
    id: strip
    property var days: []
    property string design
    property color ink
    onDaysChanged: requestPaint()
    onDesignChanged: requestPaint()
    onInkChanged: requestPaint()
    Accessible.name: days.map(d => d.date + ": " + d.day + "° / " + d.night + "°").join(", ")
    onPaint: {
        const c = getContext("2d")
        c.reset()
        if (!days || days.length === 0 || width < 30 || height < 22) return
        const temps = days.map(d => d.day)
        const hi = Math.max(...temps), lo = Math.min(...temps)
        const step = width / days.length
        const points = temps.map((t,i) => [(i+.5)*step,5+(hi-t)*(height-12)/Math.max(2,hi-lo)])
        c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 1.4
        if (design === "night" || design === "ascii" || design === "sakura") {
            for (let i=0;i<points.length;i++) {
                const x=points[i][0], y=points[i][1]
                const count = 1 + Math.round((height-y)/5)
                for (let j=0;j<count;j++) {
                    if (design === "ascii") {
                        c.fillRect(x-8,height-2-j*4,16,1.5)
                    } else if (design === "night") {
                        for(let k=0;k<3;k++) c.fillRect(x-7+k*5,height-4-j*4,3,2)
                    } else c.fillRect(x-6,height-4-j*5,12,4)
                }
            }
            return
        }
        c.beginPath(); c.moveTo(points[0][0],points[0][1])
        for(let i=1;i<points.length;i++) {
            const a=points[i-1], b=points[i]
            if (design === "yuno" || design === "furina") {
                const mid=(a[0]+b[0])/2
                c.bezierCurveTo(mid,a[1],mid,b[1],b[0],b[1])
            } else if (design === "miku") {
                const mid=(a[0]+b[0])/2
                c.lineTo(mid,a[1]);c.lineTo(mid,b[1]);c.lineTo(b[0],b[1])
            } else c.lineTo(b[0],b[1])
        }
        c.stroke()
        for(const point of points){
            const x=point[0],y=point[1]
            c.beginPath()
            if(design === "ruby" || design === "fuji" || design === "drow") {
                c.moveTo(x,y-4);c.lineTo(x+3,y);c.lineTo(x,y+4);c.lineTo(x-3,y);c.closePath()
            } else if(design === "winter"){
                c.moveTo(x,height);c.lineTo(x,y);c.lineTo(x-3,y+3);c.stroke()
                continue
            } else if (design === "miku") c.rect(x-1.6,y-1.6,3.2,3.2)
            else c.arc(x,y,2.1,0,Math.PI*2)
            c.fill()
        }
    }
}
