.pragma library

function stroke(c, pts, ink, width, fill) {
    c.beginPath()
    c.moveTo(pts[0][0],pts[0][1])
    for(let i=1;i<pts.length;i++) c.lineTo(pts[i][0],pts[i][1])
    if(fill) { c.closePath(); c.fillStyle=fill; c.fill() }
    if(ink) { c.strokeStyle=ink; c.lineWidth=width; c.stroke() }
}
function dot(c,x,y,r,color) {
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=color; c.fill()
}
function drawGlyph(c,index,color) {
    c.save(); c.translate(36,32); c.strokeStyle=color; c.lineWidth=2.5; c.lineCap="round"; c.lineJoin="round"
    c.beginPath()
    if(index===0) {
        c.arc(0,1,8.5,-Math.PI*.29,Math.PI*1.29)
        c.moveTo(0,-10); c.lineTo(0,0)
    } else if(index===1) {
        c.arc(0,-2,5,Math.PI,Math.PI*2)
        c.lineTo(5,0); c.moveTo(-5,-2); c.lineTo(-5,0)
        c.rect(-7,0,14,10); c.moveTo(0,4); c.lineTo(0,6)
    } else {
        c.arc(0,0,8.5,-.74,4.95)
        c.moveTo(2,-11.8); c.lineTo(4,-8.2); c.lineTo(.2,-6.5)
    }
    c.stroke(); c.restore()
}
function key(c,id,index,lit) {
    let ink
    if(id==="frieren") {
        const stone=[[13,32],[25,12],[47,12],[59,32],[47,52],[25,52]]
        const sheen=c.createLinearGradient(12,12,56,52)
        sheen.addColorStop(0,lit?"#54736f":"#3b5055");sheen.addColorStop(1,"#1f2c31")
        stroke(c,stone,lit?"#cbe4d9":"#829c9c",1.15,sheen)
        stroke(c,[[16,32],[27,15],[44,15]],"#dce9e3",.9)
        dot(c,36,49,1.35,"#a9c5b8");ink="#e6eeeb"
    } else if(id==="darkfantasy") {
        const shield=[[14,13],[58,13],[56,41],[48,50],[36,56],[24,50],[16,41]]
        const bronze=c.createLinearGradient(15,13,53,52)
        bronze.addColorStop(0,lit?"#725541":"#4f3c30");bronze.addColorStop(1,"#211c19")
        stroke(c,shield,lit?"#e2b787":"#a3805f",1.2,bronze)
        stroke(c,[[17,16],[55,16]],"#bd9b73",.8)
        dot(c,20,20,1.3,"#c39d72");dot(c,52,20,1.3,"#c39d72");ink="#ead3b3"
    } else if(id==="furina") {
        const water=c.createLinearGradient(0,6,0,59)
        water.addColorStop(0,"#98dfec"); water.addColorStop(.48,lit?"#377fa3":"#2a597d"); water.addColorStop(1,"#122e54")
        c.beginPath(); c.moveTo(36,3); c.bezierCurveTo(36,13,13,24,13,39)
        c.bezierCurveTo(13,63,58,63,58,38); c.bezierCurveTo(58,24,40,12,36,3)
        c.fillStyle=water; c.fill(); c.strokeStyle="#bceffa"; c.lineWidth=1.2; c.stroke()
        c.beginPath(); c.moveTo(19,39); c.quadraticCurveTo(20,29,27,23); c.stroke()
        dot(c,49,45,2,"#91d9ec"); ink="#e8fbff"
    } else if(id==="ascii") {
        c.fillStyle=lit?"#33364a":"#1a1c2a"; c.fillRect(9,12,54,40)
        const color=lit?"#e3def7":"#9d9ebc"
        stroke(c,[[18,13],[10,13],[10,51],[18,51]],color,2)
        stroke(c,[[54,13],[62,13],[62,51],[54,51]],color,2)
        for(let i=0;i<=index;i++){c.fillStyle="#91899f";c.fillRect(32+i*4,46,2,2)}
        ink="#d0d1e6"
    } else if(id==="fuji") {
        dot(c,36,32,21,lit?"#51416e":"#2b233e")
        c.save(); c.translate(36,32); c.rotate(-.35); c.scale(1,.38)
        c.beginPath(); c.arc(0,0,30,0,2*Math.PI); c.strokeStyle="#aaa0dc"; c.lineWidth=1.9; c.stroke(); c.restore()
        dot(c,59,22,3,"#ffc8db")
        dot(c,15,13,1.2,"#eadcff"); ink="#f1e7ff"
    } else if(id==="night") {
        stroke(c,[[11,12],[61,12],[61,54],[11,54]],"#658099",1.2,lit?"#34475e":"#172534")
        stroke(c,[[8,12],[8,8],[64,8],[64,12]],null,0,"#394b61")
        for(let i=0;i<5;i++){c.fillStyle=(i+index)%3?"#374452":"#d9ac69";c.fillRect(16+i*9,46,5,3)}
        stroke(c,[[15,17],[57,17]],"#44586d",1); ink="#ffda95"
    } else if(id==="sakura") {
        const frame=[[15,10],[56,10],[56,15],[62,15],[62,49],[56,49],[56,55],[15,55],[15,50],[10,50],[10,16],[15,16]]
        stroke(c,frame,"#44323d",3,lit?"#866773":"#604953")
        stroke(c,[[14,46],[14,17],[19,17],[19,13],[54,13]],"#e6b9ab",3)
        stroke(c,[[18,51],[55,51],[55,47],[59,47],[59,18]],"#372c35",3)
        c.fillStyle="#efb1bf";c.fillRect(19,20,4,4); ink="#fff1d8"
    } else if(id==="miku") {
        const frame=[[9,17],[16,10],[63,10],[63,47],[56,54],[9,54],[9,17]]
        const tint=c.createLinearGradient(10,10,63,54)
        tint.addColorStop(0,lit?"#3b555e":"#203145");tint.addColorStop(1,"#161825")
        stroke(c,frame,lit?"#a7dfe4":"#5c7e92",1.15,tint)
        stroke(c,[[9,20],[9,17],[16,10],[30,10]],"#8cdae3",1.5)
        stroke(c,[[50,54],[56,54],[63,47]],"#c186b2",1.2)
        dot(c,55,18,1.5,index===0?"#d99ac8":"#83c0ce")
        ink="#def0f5"
    } else if(id==="drow") {
        const rim=[[9,22],[22,9],[58,9],[64,17],[61,43],[46,55],[14,55],[8,43]]
        const steel=c.createLinearGradient(8,9,65,56)
        steel.addColorStop(0,lit?"#426b9b":"#294463")
        steel.addColorStop(.52,"#182e49");steel.addColorStop(1,"#122137")
        stroke(c,rim,"#77adc9",1.15,steel)
        stroke(c,[[9,22],[22,9],[41,9]],"#c1e6fa",1.25)
        stroke(c,[[15,49],[33,49],[39,55]],"#5177a4",.9)
        for(let i=0;i<=index;i++)dot(c,47+i*4,17,1.15,lit?"#d1e8ff":"#80acdb")
        ink="#cdeaff"
    } else if(id==="winter") {
        stroke(c,[[14,9],[58,9],[64,15],[61,52],[11,55],[9,16]],"#5c726e",1.2,lit?"#374d4a":"#192c2c")
        dot(c,16,17,1.4,"#82938e");dot(c,55,47,1.4,"#82938e")
        stroke(c,[[17,46],[21,41],[25,45]],"#748f82",1.2); ink="#d3e1d9"
    } else {
        const glass=c.createLinearGradient(6,5,58,59)
        glass.addColorStop(0,lit?"#839da7":"#667d89");glass.addColorStop(.55,"#465a68");glass.addColorStop(1,"#344350")
        c.beginPath();c.moveTo(13,20);c.bezierCurveTo(22,5,49,10,58,18);c.bezierCurveTo(70,31,54,54,40,56)
        c.bezierCurveTo(23,59,7,48,9,35);c.quadraticCurveTo(9,26,13,20);c.fillStyle=glass;c.fill()
        c.strokeStyle="#aec8cb";c.lineWidth=.9;c.stroke()
        c.beginPath();c.moveTo(18,19);c.quadraticCurveTo(26,12,36,14);c.stroke();ink="#edf5ef"
    }
    drawGlyph(c,index,lit?"#ffffff":ink)
}
