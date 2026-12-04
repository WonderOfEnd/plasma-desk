.pragma library

const tau = Math.PI * 2
const digits = ["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001001001001","111101111101111","111101111001111"]
const palettes = {
    furina: ["#123651","#8edce9","#c8f3fc","#f1fdff"],
    sakura: ["#493747","#a3cf79","#ffacbc","#fff0d4"],
    fuji: ["#251b42","#b09bff","#ffaaca","#f4e6ff"],
    night: ["#0d1c34","#719bc7","#ffc568","#ffe9b2"],
    winter: ["#1c292c","#92a8a5","#b2cdcf","#d6e3dd"],
    yuno: ["#374959","#b5d6d8","#eebac3","#eff5ed"],
    ruby: ["#28101e","#d93c56","#ffa496","#fff0df"],
    ascii: ["#191a26","#aaa8c0","#cdc9df","#dedde8"],
    drow: ["#0f2036","#719acc","#a9ddff","#e2efff"],
    miku: ["#111724","#586d84","#9cdee8","#deeff5"],
    frieren: ["#283336","#829695","#b8d3c3","#f0f3f1"],
    darkfantasy: ["#231e1a","#8b6b51","#d5a779","#f1e0c9"]
}
function rect(c,x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h) }
function path(c,points,color,weight,fill) {
    c.beginPath(); c.moveTo(points[0][0],points[0][1])
    for (let i=1;i<points.length;i++) c.lineTo(points[i][0],points[i][1])
    if (fill) { c.closePath(); c.fillStyle=color; c.fill() }
    else { c.strokeStyle=color; c.lineWidth=weight || 1; c.stroke() }
}
function circle(c,x,y,r,color,fill,weight) {
    c.beginPath(); c.arc(x,y,r,0,tau,false)
    if (fill) { c.fillStyle=color; c.fill() }
    else { c.lineWidth=weight || 1; c.strokeStyle=color; c.stroke() }
}
function label(c,value,x,y,size,color,family,align) {
    c.fillStyle=color; c.font=size+"px "+(family || "sans-serif")
    c.textAlign=align || "center"; c.textBaseline="middle"; c.fillText(value,x,y)
}
function polar(x,y,r,t) { return [x+Math.sin(t*tau)*r,y-Math.cos(t*tau)*r] }
function ticks(c,r,count,color) {
    for (let n=0;n<count;n++) path(c,[polar(120,120,r,n/count),polar(120,120,r-(n%5===0?9:3),n/count)],color,n%5===0?2:1)
}
function hands(c,date,p) {
    const h=(date.getHours()+date.getMinutes()/60)/12, m=date.getMinutes()/60
    path(c,[polar(120,120,12,h+.5),polar(120,120,46,h)],p[3],4)
    path(c,[polar(120,120,13,m+.5),polar(120,120,72,m)],p[2],2)
    circle(c,120,120,4,p[2],true)
}
function star(c,x,y,r,color) {
    path(c,[[x,y-r],[x+r*.23,y-r*.23],[x+r,y],[x+r*.23,y+r*.23],[x,y+r],[x-r*.23,y+r*.23],[x-r,y],[x-r*.23,y-r*.23]],color,0,true)
}
function matrix(c,text,x,y,step,on,off) {
    for (const ch of text) {
        if (ch === ":") {
            for (const row of [1,3]) rect(c,x,y+row*step,step*.65,step*.68,on)
            x+=step*2; continue
        }
        const shape=digits[Number(ch)]
        for (let row=0;row<5;row++) for (let col=0;col<3;col++) {
            rect(c,x+col*step,y+row*step,step*.68,step*.73,shape[row*3+col]==="1"?on:off)
        }
        x+=4*step
    }
}
function pines(c,x,y,s,col) {
    for (let i=0;i<3;i++) {
        const a=s*(.45+i*.22), b=y+i*s*.34
        path(c,[[x,b-a],[x+a*.64,b+a*.4],[x-a*.64,b+a*.4]],col,0,true)
    }
}
function waves(c,x,y,w,p,phase) {
    for(let j=0;j<4;j++){
        const pts=[]
        for(let i=0;i<=40;i++) pts.push([x+w*i/40,y+j*4+Math.sin(i*.21+phase+j*.29)*(4+j)])
        path(c,pts,j===2?p[2]:p[1],j===2?1.6:.7)
    }
}
function dial(c,id,d,p) {
    if(id==="frieren") {
        circle(c,120,120,93,"rgba(34,49,56,.88)",true)
        circle(c,120,120,93,p[1],false,1)
        const orbit=c.createLinearGradient(51,39,193,194)
        orbit.addColorStop(0,p[3]); orbit.addColorStop(.63,p[2]); orbit.addColorStop(1,"#3e5457")
        c.beginPath(); c.arc(120,120,101,-2.62,1.8); c.lineWidth=1.6; c.strokeStyle=orbit; c.stroke()
        for(let i=0;i<12;i++){
            const q=polar(120,120,80,i/12)
            if(i%3) circle(c,q[0],q[1],1.6,p[1],true)
            else star(c,q[0],q[1],4,p[3])
        }
        hands(c,d,p); return
    }
    if(id==="darkfantasy") {
        const outline=[[120,13],[192,38],[215,75],[208,162],[186,194],[120,223],[54,194],[32,162],[25,75],[48,38],[120,13]]
        const metal=c.createLinearGradient(39,30,179,211)
        metal.addColorStop(0,"#665642");metal.addColorStop(.42,p[0]);metal.addColorStop(1,"#161516")
        path(c,outline,metal,0,true);path(c,outline,p[1],1.5)
        circle(c,120,120,78,"#211d1a",true);circle(c,120,120,80,p[2],false,1)
        for(let i=0;i<12;i++) path(c,[polar(120,120,73,i/12),polar(120,120,i%3?68:62,i/12)],i%3?p[1]:p[2],i%3?1:2)
        for(const [x,y] of outline.slice(0,-1).filter((_,i)=>i%2===0)) circle(c,x+(120-x)*.12,y+(120-y)*.12,2,p[2],true)
        hands(c,d,p); return
    }
    const minute=d.getMinutes()/60, hour=(d.getHours()%12+minute)/12
    if(id==="miku"){
        const lens=c.createRadialGradient(99,96,12,120,120,103)
        lens.addColorStop(0,"#324456");lens.addColorStop(.71,"#1b2435");lens.addColorStop(1,p[0])
        circle(c,120,120,104,lens,true)
        circle(c,120,120,104,p[1],false,1.3)
        circle(c,120,120,93,"#2a394f",false,2)
        for(let i=0;i<60;i++){
            const outer=polar(120,120,94,i/60),inner=polar(120,120,i%5?89:83,i/60)
            path(c,[outer,inner],i%5?p[1]:p[2],i%5?.7:1.55)
        }
        c.beginPath();c.arc(120,120,99,-2.62,-1.47);c.strokeStyle=p[2];c.lineWidth=2;c.stroke()
        c.beginPath();c.arc(120,120,99,.31,.76);c.strokeStyle="#d99ac8";c.stroke()
        for(const [text,x,y] of [["12",120,62],["3",177,121],["6",120,179],["9",63,121]])
            label(c,text,x,y,15,p[3],"monospace")
        hands(c,d,p);circle(c,120,120,3.8,"#d99ac8",true)
        return
    }
    if(id==="drow"){
        const rim=[[120,18],[181,40],[211,89],[209,158],[170,205],[120,222],
                   [66,204],[28,158],[28,90],[59,40],[120,18]]
        const ice=c.createLinearGradient(31,35,221,210)
        ice.addColorStop(0,"#223b57");ice.addColorStop(.48,p[0]);ice.addColorStop(1,"#12253f")
        path(c,rim,ice,0,true);path(c,rim,p[1],1.3)
        path(c,[[28,90],[59,40],[120,18],[181,40]],p[2],1.4)
        for(let i=0;i<60;i++){
            const a=polar(120,120,80,i/60),b=polar(120,120,i%5?77:71,i/60)
            path(c,[a,b],i%5?p[1]:p[2],i%5?.7:1.55)
        }
        for(const [text,x,y] of [["12",120,55],["3",178,120],["6",120,183],["9",62,120]])
            label(c,text,x,y,15,p[3],"serif")
        hands(c,d,p);star(c,120,120,7,p[2]);return
    }
    if(id==="night") {
        // Each numeral occupies a separate set of lit windows in the two towers.
        rect(c,16,66,98,147,p[0]); rect(c,118,42,107,171,"#15273f")
        rect(c,22,60,85,6,p[1]); rect(c,132,36,80,6,p[1])
        path(c,[[193,35],[193,19],[201,14]],p[1],2); circle(c,201,14,2,p[2],true)
        for(let i=0;i<10;i++) for(let j=0;j<6;j++) {
            const x=24+i*20, y=147+j*10
            rect(c,x,y,8,5,(i*13+j*7)%9<2?"#c99961":"#34475d")
        }
        matrix(c,Qt.formatTime(d,"HH"),25,88,10,p[2],"#2c4057")
        matrix(c,Qt.formatTime(d,"mm"),132,88,10,p[3],"#32475a")
        rect(c,12,213,217,2,p[1]); return
    }
    if(id==="sakura") {
        // A pixel-art pocket watch with a day/night landscape and a moving sun or moon.
        const shell=[[68,18],[172,18],[172,28],[194,28],[194,48],[211,48],[211,76],[223,76],[223,165],[209,165],[209,188],[186,188],[186,207],[161,207],[161,218],[76,218],[76,208],[51,208],[51,190],[31,190],[31,164],[18,164],[18,76],[30,76],[30,48],[49,48],[49,29],[68,29]]
        path(c,shell,p[0],0,true);rect(c,46,73,148,90,"#445a6e")
        const phase=(d.getHours()%12+minute)/12
        rect(c,53+126*phase,112-34*Math.sin(phase*Math.PI),15,15,d.getHours()>=6&&d.getHours()<18?"#ffdb83":"#e1e5fc")
        for(let i=0;i<10;i++) rect(c,46+i*15,143-((i*7)%4)*5,15,22+((i*7)%4)*5,i%3?"#779164":"#98ad70")
        for(let i=0;i<5;i++) rect(c,52+i*13,66+(i%3)*5,14,9,i%2?p[2]:"#f7d0d5")
        matrix(c,Qt.formatTime(d,"HH:mm"),58,173,7,p[3],"#5f5059")
        rect(c,81,25,78,4,"#e8ab93"); return
    }
    if(id==="ascii") {
        rect(c,14,17,212,206,p[0])
        label(c,"[ HH : MM ]",120,42,17,p[1],"monospace")
        const bits=[d.getHours(),d.getMinutes()]
        for(let row=0;row<2;row++) {
            for(let j=0;j<6;j++){
                const on=bits[row] & (1<<(5-j))
                label(c,on?"#":"·",43+j*30,82+row*44,30,on?p[2]:"#646579","monospace")
            }
        }
        path(c,[[30,151],[210,151]],p[1])
        label(c,Qt.formatTime(d,"HH:mm"),120,185,34,p[3],"monospace");return
    }
    if(id==="ruby"){
        const rim=[[120,12],[204,58],[223,139],[120,223],[17,139],[36,58]]
        path(c,rim,p[0],0,true)
        const gem=[[120,36],[182,70],[200,132],[120,196],[40,132],[58,70]]
        path(c,gem,"#7d233b",0,true)
        for(let i=0;i<gem.length;i++){
            path(c,[gem[i],gem[(i+1)%6],[120,117]],["#702136","#af3e55","#68253c","#8d263c","#421824","#ce5466"][i],0,true)
            path(c,[rim[i],gem[i]],p[2],1)
        }
        path(c,rim.concat([rim[0]]),p[2],1.5);hands(c,d,p);return
    }
    if(id==="winter"){
        circle(c,120,120,103,"#485956",true);circle(c,120,120,98,p[0],true)
        ticks(c,93,60,p[1])
        for(let i=0;i<3;i++) pines(c,101+i*19,152-(i%2)*6,13,"#70847a")
        ;["N","E","S","W"].forEach((s,i)=>{const q=polar(120,120,72,i/4);label(c,s,q[0],q[1],14,i?p[3]:p[2],"serif")})
        hands(c,d,p);return
    }
    if(id==="yuno"){
        c.save();circle(c,120,120,90,"rgba(51,69,81,.62)",true)
        c.beginPath();c.arc(120,120,89,0,tau);c.clip()
        for(let j=0;j<3;j++) waves(c,16,133+j*13,205,p,minute*tau+j*.6)
        c.restore()
        c.beginPath();c.arc(120,120,91,-2.65,-.36);c.strokeStyle=p[3];c.lineWidth=1;c.stroke()
        for(let i=0;i<12;i++){const q=polar(120,120,81,i/12);circle(c,q[0],q[1],i%3?1:2,p[1],true)}
        hands(c,d,p);return
    }
    if(id==="fuji"){
        circle(c,120,120,59,"rgba(38,25,62,.68)",true)
        for (const r of [35,62,91]) circle(c,120,120,r,p[1],false,.85)
        for(let i=0;i<12;i++){const q=polar(120,120,94,i/12);star(c,q[0],q[1],i%3?2:4,p[3])}
        const a=polar(120,120,62,hour), b=polar(120,120,91,minute)
        path(c,[[120,120],a],p[2],1.5);path(c,[[120,120],b],p[1],1)
        circle(c,a[0],a[1],8,p[2],true);circle(c,b[0],b[1],4,p[3],true)
        star(c,120,120,11,p[3]);return
    }
    // Fontaine: a translucent blue meniscus beneath pearl hour markers.
    const edge=[]
    for(let i=0;i<=240;i++)edge.push(polar(120,120,94+6*Math.cos(i/240*tau*12),i/240))
    const enamel=c.createLinearGradient(70,29,162,206)
    enamel.addColorStop(0,"#407a96");enamel.addColorStop(.45,"#193c5a");enamel.addColorStop(1,"#215471")
    path(c,edge,enamel,0,true);path(c,edge,p[2],1.25)
    c.save(); c.beginPath(); c.arc(120,120,75,0,tau); c.clip()
    c.globalAlpha=.42; waves(c,42,150,156,p,minute*tau); c.restore()
    circle(c,120,120,84,p[1],false,2);circle(c,120,120,78,p[2],false,.7)
    for(let i=0;i<12;i++){const q=polar(120,120,69,i/12);circle(c,q[0],q[1],i%3?2:4,p[3],true)}
    label(c,"XII",120,68,14,p[2],"serif");hands(c,d,p)
}
function plate(c,id,date,p,isDate,locale) {
    const weekday=locale.toString(date,"dddd"), day=locale.toString(date,"d MMMM")
    const time=Qt.formatTime(date,"HH:mm")
    let x=180, y=53, color=p[3], font="sans-serif", align="center"
    if(id==="frieren"){
        const shade=c.createLinearGradient(20,35,349,87)
        shade.addColorStop(0,"rgba(30,42,47,.95)")
        shade.addColorStop(.75,"rgba(42,55,59,.84)")
        shade.addColorStop(1,"rgba(41,55,58,.68)")
        const outline=[[10,30],[28,14],[346,14],[346,74],[329,89],[10,89],[10,30]]
        path(c,outline,shade,0,true);path(c,outline,p[1],.85)
        path(c,[[11,30],[29,14],[159,14]],p[3],1.2)
        path(c,[[246,67],[281,63],[317,39]],p[1],.8)
        star(c,281,63,2.1,p[2]);star(c,317,39,5,p[3])
        x=34;align="left";font="sans-serif"
    }else if(id==="darkfantasy"){
        const panel=c.createLinearGradient(12,13,340,88)
        panel.addColorStop(0,"#46382b");panel.addColorStop(.43,"#27211b");panel.addColorStop(1,"#1a1817")
        const outline=[[11,24],[24,12],[335,12],[349,24],[349,76],[336,88],[24,88],[11,77],[11,24]]
        path(c,outline,panel,0,true);path(c,outline,p[1],1.3)
        path(c,[[25,16],[335,16]],p[2],.8);path(c,[[26,84],[334,84]],p[1],.8)
        for(const pos of [32,328])for(const yy of [26,74])circle(c,pos,yy,2.1,p[1],true)
        star(c,68,51,3,p[2]);star(c,292,51,3,p[2]);font="serif"
    }else if(id==="night"){
        rect(c,12,12,336,80,"#16283c");rect(c,12,13,336,2,p[1])
        for(let i=0;i<9;i++) rect(c,24+i*6,31,3,40,i%3===0?p[2]:"#496079")
        if(!isDate){matrix(c,time,104,26,10,p[2],"#2e4151");return}
        x=202;font="monospace"
    } else if(id==="sakura"){
        const shape=[[13,23],[23,23],[23,13],[337,13],[337,23],[347,23],[347,81],[337,81],[337,91],[23,91],[23,81],[13,81]]
        path(c,shape,p[0],0,true);rect(c,24,18,311,4,"#bc93a0")
        for(let i=0;i<4;i++)rect(c,34+(i%2)*10,37+Math.floor(i/2)*10,9,9,i%3?p[2]:p[1])
        if(!isDate){matrix(c,time,97,30,9,p[3],"#5f5059");return}
        x=199;font="monospace"
    } else if(id==="ruby"){
        path(c,[[10,76],[37,19],[349,19],[322,81]],"rgba(44,11,28,.88)",0,true)
        path(c,[[26,79],[52,25],[140,25]],p[1],2)
        path(c,[[270,75],[315,75],[339,24]],p[2],1);font="serif"
    } else if(id==="miku"){
        const shade=c.createLinearGradient(13,10,346,90)
        shade.addColorStop(0,"#263549");shade.addColorStop(.46,p[0]);shade.addColorStop(1,"#211b2c")
        const frame=[[11,23],[23,11],[349,11],[349,77],[337,89],[11,89],[11,23]]
        path(c,frame,shade,0,true);path(c,frame,p[1],1)
        path(c,[[11,29],[11,23],[23,11],[89,11]],p[2],1.6)
        path(c,[[296,89],[337,89],[349,77]],"#bc87b0",1)
        circle(c,315,49,10,p[1],false,1)
        circle(c,315,49,2.4,"#d99ac8",true)
        for(let i=0;i<3;i++)rect(c,279+i*6,67,3,1.5,p[1])
        x=34;align="left";font="monospace"
    } else if(id==="drow"){
        const fill=c.createLinearGradient(10,18,350,84)
        fill.addColorStop(0,"#233b57");fill.addColorStop(.45,p[0]);fill.addColorStop(1,"#14283e")
        const plate=[[10,56],[39,16],[346,16],[350,49],[321,88],[14,88],[10,56]]
        path(c,plate,fill,0,true);path(c,plate,p[1],1)
        path(c,[[10,56],[39,16],[120,16]],p[2],1.5)
        path(c,[[262,88],[321,88],[350,49]],p[2],1.2)
        star(c,69,52,7,p[2]);star(c,292,52,5,p[1]);font="serif"
    } else if(id==="ascii"){
        rect(c,10,13,340,78,p[0]);label(c,">_",30,54,17,p[1],"monospace")
        path(c,[[14,33],[14,17],[36,17]],p[1],2);path(c,[[346,70],[346,87],[325,87]],p[1],2)
        x=190;font="monospace"
    } else if(id==="winter"){
        path(c,[[12,15],[340,15],[347,25],[345,88],[18,91]],p[0],0,true)
        for(let i=0;i<11;i++)circle(c,25,23+i*6,1.5,p[1],true)
        rect(c,43,27,2,49,p[2]);pines(c,314,48,16,p[1])
        x=164;font="serif"
    } else if(id==="furina"){
        path(c,[[8,53],[43,21],[317,21],[352,53],[317,84],[43,84]],p[0],0,true)
        path(c,[[14,53],[44,25],[316,25],[346,53],[316,80],[44,80],[14,53]],p[2],1)
        c.save();c.globalAlpha=.58;waves(c,50,58,45,p,date.getMinutes()/12);waves(c,265,58,45,p,date.getMinutes()/12);c.restore()
        star(c,40,49,4,p[1]);star(c,320,49,4,p[1]);font="serif"
    } else if(id==="yuno"){
        const g=c.createLinearGradient(16,8,340,91)
        g.addColorStop(0,"rgba(45,62,75,.83)");g.addColorStop(.8,"rgba(68,89,104,.46)");g.addColorStop(1,"rgba(90,111,125,0)")
        rect(c,15,12,330,79,g);path(c,[[16,13],[289,13]],p[1],.7)
        waves(c,225,60,100,p,date.getMinutes()/10);x=34;align="left";font="sans-serif"
    } else {
        const g=c.createLinearGradient(28,0,330,0)
        g.addColorStop(0,"rgba(36,22,59,0)");g.addColorStop(.5,"rgba(36,22,59,.85)");g.addColorStop(1,"rgba(36,22,59,0)")
        rect(c,10,10,340,82,g)
        path(c,[[29,64],[46,41],[70,49]],p[1],.8)
        star(c,29,64,3,p[3]);star(c,46,41,6,p[2]);star(c,70,49,3,p[3])
        path(c,[[276,55],[302,39],[320,60]],p[1],.8);star(c,302,39,4,p[2]);font="serif"
    }
    if(isDate){
        label(c,weekday.toUpperCase(),x,y-13,14,id==="winter"?p[1]:p[2],font,align)
        label(c,day,x,y+12,24,color,font,align)
    }else label(c,time,x,y,43,color,font,align)
}
function draw(c,id,display,date,locale) {
    const p=palettes[id] || palettes.fuji
    if(display==="dial") dial(c,id,date,p)
    else plate(c,id,date,p,display==="date",locale)
}
