.pragma library

const profiles = {
    ascii: {snow:"brackets", rain:"pixels", wind:"ticks", cloud:"scan",
            cold:"#e4defa", wet:"#a7bfd9", shade:"#22233b", glow:"#b9aeed", lean:.15, density:.84, side:.72},
    glass: {snow:"grain", rain:"glass", wind:"facet", cloud:"silver",
            cold:"#edf2f5", wet:"#b2bfcc", shade:"#20252e", glow:"#d1dce5", lean:.13, density:.76, side:.81},
    tide: {snow:"pearl", rain:"bead", wind:"ripple", cloud:"mist",
           cold:"#d6faff", wet:"#87ddf4", shade:"#19375a", glow:"#99e5f4", lean:.22, density:1, side:.25},
    oasis: {snow:"pixel", rain:"pixels", wind:"petal", cloud:"pixel",
            cold:"#ffe9f4", wet:"#a9d8c6", shade:"#44364b", glow:"#f3c9b8", lean:.18, density:1, side:.25},
    fuji: {snow:"petal", rain:"glass", wind:"petal", cloud:"silk",
           cold:"#ebdffc", wet:"#aabceb", shade:"#332849", glow:"#d9c0f6", lean:.25, density:.88, side:.77},
    night: {snow:"lantern", rain:"needle", wind:"ribbon", cloud:"horizon",
            cold:"#f5e1c4", wet:"#a7bdd3", shade:"#182435", glow:"#b9cff1", lean:.31, density:1.08, side:.23},
    forest: {snow:"flake", rain:"bead", wind:"needles", cloud:"mist",
             cold:"#ebf7ef", wet:"#b0c9bd", shade:"#152d2d", glow:"#d0e8e1", lean:.24, density:1.1, side:.68},
    yuno: {snow:"veil", rain:"drop", wind:"ribbon", cloud:"silver",
           cold:"#e8e9f4", wet:"#b4d2d4", shade:"#323e4c", glow:"#d3d8e9", lean:.12, density:.71, side:.27},
    drow: {snow:"crystal", rain:"shard", wind:"facet", cloud:"silk",
           cold:"#d6efff", wet:"#9bbcf2", shade:"#172644", glow:"#9dcbff", lean:.38, density:.98, side:.78},
    miku: {snow:"pixel", rain:"signal", wind:"ticks", cloud:"scan",
           cold:"#d8e8f0", wet:"#8ddcd8", shade:"#1a273b", glow:"#d5a4ce", lean:.16, density:.88, side:.26},
    frieren: {snow:"star", rain:"needle", wind:"curl", cloud:"silver",
              cold:"#e6f4ee", wet:"#b4c9ca", shade:"#26363c", glow:"#c5e1d4", lean:.21, density:.88, side:.75},
    darkfantasy: {snow:"lantern", rain:"shard", wind:"petal", cloud:"horizon",
                  cold:"#f4ddc3", wet:"#cdb098", shade:"#282528", glow:"#e0b995", lean:.28, density:.88, side:.24},
    win11: {snow:"veil", rain:"glass", wind:"ripple", cloud:"silk",
            cold:"#e5f0ff", wet:"#a6caf8", shade:"#283c62", glow:"#c3e3ff", lean:.16, density:.77, side:.74},
    xp: {snow:"pixel", rain:"pixels", wind:"needles", cloud:"pixel",
         cold:"#f1f8ff", wet:"#a7d2f3", shade:"#234872", glow:"#e3f2a0", lean:.19, density:.87, side:.23},
    mac: {snow:"pearl", rain:"needle", wind:"curl", cloud:"mist",
          cold:"#f1f4ff", wet:"#bccdea", shade:"#383346", glow:"#e2d7f0", lean:.15, density:.71, side:.8},
    plain: {snow:"grain", rain:"needle", wind:"ribbon", cloud:"silver",
            cold:"#ebeeec", wet:"#c0ccc9", shade:"#313b42", glow:"#d6e0de", lean:.15, density:.44, side:.73, quiet:true}
}

const clear = {event:"none", clouds:0, strength:0, wind:0, direction:1}

function look(id) {
    return profiles[id] || profiles.plain
}

function read(report, now) {
    if (!report || !report.weather || !Number.isFinite(report.observed))
        return clear
    // Keep an observation across a short connection failure, then clear the effect.
    const age = now / 1000 - report.observed
    if (age < -300 || age > 10800)
        return clear
    return report.weather
}

function fraction(value) {
    return value - Math.floor(value)
}

function sample(index, salt) {
    return fraction(Math.sin(index * 16.139 + salt * 73.124) * 31764.527)
}

function motes(style, weather) {
    const output = []
    function add(category, shape, color, count, size, aspect, speedX, speedY, opacity) {
        for (let i = 0; i < count; i++) {
            const index = output.length
            const depth = .68 + .64 * sample(index, 9)
            output.push({category, shape, color, size:size * depth, aspect, opacity:opacity * depth,
                         vx:speedX * depth, vy:speedY * depth,
                         x:sample(index, 4), y:sample(index, 7), phase:sample(index, 12)})
        }
    }

    const {event, strength, wind, direction, clouds} = weather
    if (clouds > 0 || event === "fog")
        add("cloud", style.cloud, style.cold, event === "fog" ? 4 : clouds, event === "fog" ? 510 : 420,
            event === "fog" ? .19 : .28, direction * (.007 + .004 * wind), 0,
            event === "fog" ? .16 : .045 + clouds * .014)

    const count = Math.round((12 + strength * 5) * style.density)
    if (event === "snow" || event === "sleet") {
        const flakes = event === "sleet" ? Math.ceil(count * .55) : count
        add("snow", style.snow, style.cold, flakes, 12 + strength * 2, .92,
            direction * (.021 + wind * .032), .058 + strength * .013, .63)
    }
    if (event === "rain" || event === "sleet" || event === "thunder") {
        const drops = event === "sleet" ? Math.floor(count * .55) : count
        add("rain", style.rain, style.wet, drops, 6 + strength * 1.5, 2.9,
            direction * (.035 + style.lean * .23 + wind * .048), .27 + strength * .085, .54)
    }
    if (wind > 0)
        add("wind", style.wind, style.glow, Math.round((wind + 2) * style.density), 78 + wind * 17, .27,
            direction * (.13 + wind * .047), -.019, .40)
    return output
}

function line(ctx, points) {
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2)
        ctx.lineTo(points[i], points[i+1])
    ctx.stroke()
}

function dot(ctx, x, y, radius, hollow = false) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    if (hollow)
        ctx.stroke()
    else
        ctx.fill()
}

function rgba(hex, alpha) {
    const color = parseInt(hex.slice(1), 16)
    return "rgba(" + ((color >> 16) & 255) + "," + ((color >> 8) & 255) + "," + (color & 255) + "," + alpha + ")"
}

function cloud(ctx, shape, color) {
    const light = ctx.createRadialGradient(16, 16, 0, 16, 16, 15.5)
    light.addColorStop(0, color)
    light.addColorStop(shape === "mist" ? .28 : .13, rgba(color, .66))
    light.addColorStop(1, rgba(color, 0))
    ctx.fillStyle = light
    if (shape === "pixel") {
        ctx.fillRect(1, 13, 30, 7)
        ctx.fillRect(5, 8, 23, 16)
        ctx.fillRect(11, 5, 11, 24)
    } else if (shape === "scan") {
        ctx.fillRect(0, 8, 32, 3)
        ctx.fillRect(0, 13, 32, 7)
        ctx.fillRect(0, 23, 32, 2)
    } else {
        ctx.fillRect(0, 0, 32, 32)
    }
}

function snow(ctx, shape, color) {
    switch (shape) {
    case "flake":
        ctx.save()
        ctx.translate(16,16)
        for (let i = 0; i < 6; i++) {
            line(ctx,[0,0,0,-13]); line(ctx,[-3,-7,0,-10,3,-7])
            ctx.rotate(Math.PI / 3)
        }
        ctx.restore()
        break
    case "brackets":
        line(ctx,[10,6,6,6,6,26,10,26]); line(ctx,[22,6,26,6,26,26,22,26])
        dot(ctx,16,16,2)
        break
    case "crystal":
        line(ctx,[16,3,24,16,16,29,8,16,16,3,16,29])
        line(ctx,[8,16,24,16]); dot(ctx,16,16,2)
        break
    case "star":
        ctx.beginPath(); ctx.moveTo(16,3); ctx.lineTo(19,13); ctx.lineTo(29,16); ctx.lineTo(19,19)
        ctx.lineTo(16,29); ctx.lineTo(13,19); ctx.lineTo(3,16); ctx.lineTo(13,13)
        ctx.closePath(); ctx.fill()
        break
    case "pixel":
        ctx.fillRect(12,5,8,22); ctx.fillRect(5,12,22,8)
        break
    case "pearl":
        dot(ctx,16,16,8,true); dot(ctx,13,12,2.4)
        break
    case "petal":
        ctx.beginPath(); ctx.moveTo(5,21)
        ctx.quadraticCurveTo(8,7,26,8); ctx.quadraticCurveTo(23,24,5,21); ctx.fill()
        break
    case "veil":
        cloud(ctx, "mist", color)
        break
    default:
        dot(ctx,16,16,shape === "lantern" ? 6 : 4)
        if (shape === "lantern")
            dot(ctx,19,12,2.2)
    }
}

function rain(ctx, shape) {
    switch (shape) {
    case "pixels":
        ctx.fillRect(14,3,5,11); ctx.fillRect(14,17,5,8); ctx.fillRect(14,27,5,3)
        break
    case "signal":
        line(ctx,[15,2,15,12,21,17,21,26]); dot(ctx,21,28,2)
        break
    case "bead":
    case "drop":
        ctx.beginPath(); ctx.moveTo(16,3); ctx.quadraticCurveTo(12,14,16,23); ctx.stroke()
        dot(ctx,16,25,shape === "bead" ? 4 : 2.8)
        break
    case "shard":
        ctx.beginPath(); ctx.moveTo(17,2); ctx.lineTo(21,8); ctx.lineTo(12,30); ctx.lineTo(14,10)
        ctx.closePath(); ctx.fill()
        break
    case "glass":
        line(ctx,[13,6,13,26]); line(ctx,[18,3,18,16]); dot(ctx,18,23,1.8)
        break
    default:
        line(ctx,[16,3,16,27])
    }
}

function wind(ctx, shape) {
    switch (shape) {
    case "ticks":
        ctx.fillRect(0,13,14,2); ctx.fillRect(17,13,6,2); ctx.fillRect(26,13,5,2)
        ctx.fillRect(8,20,20,1.3)
        break
    case "facet":
        line(ctx,[1,18,13,13,25,17,31,9]); line(ctx,[8,26,18,22,25,24])
        break
    case "needles":
        line(ctx,[2,22,29,17]); line(ctx,[12,21,16,11,22,19]); line(ctx,[21,19,24,10])
        break
    default:
        ctx.beginPath(); ctx.moveTo(0,20); ctx.bezierCurveTo(10,6,23,25,30,10); ctx.stroke()
        if (shape === "curl" || shape === "ripple") {
            ctx.beginPath(); ctx.moveTo(11,23); ctx.quadraticCurveTo(24,28,27,19); ctx.stroke()
        } else if (shape === "petal") {
            dot(ctx,17,15,2.4); dot(ctx,25,18,1.6)
        }
    }
}

function paintMote(ctx, mote) {
    ctx.clearRect(0, 0, 32, 32)
    ctx.strokeStyle = ctx.fillStyle = mote.color
    ctx.lineWidth = mote.category === "rain" ? 2.7 : 1.5
    ctx.lineCap = "round"
    if (mote.category === "cloud")
        cloud(ctx, mote.shape, mote.color)
    else if (mote.category === "snow")
        snow(ctx, mote.shape, mote.color)
    else if (mote.category === "rain")
        rain(ctx, mote.shape)
    else
        wind(ctx, mote.shape)
}

function paintSky(ctx, width, height, style, weather, period) {
    ctx.clearRect(0, 0, width, height)
    const fog = weather.event === "fog"
    const amount = [.0, .065, .13, .22][weather.clouds] * (period === 3 ? .65 : 1)
    if (amount > 0) {
        const shade = ctx.createLinearGradient(0, 0, 0, height * .77)
        shade.addColorStop(0, rgba(style.shade, amount))
        shade.addColorStop(.42, rgba(style.shade, amount * .57))
        shade.addColorStop(1, rgba(style.shade, 0))
        ctx.fillStyle = shade
        ctx.fillRect(0, 0, width, height * .77)
    }
    if (fog) {
        const veil = ctx.createLinearGradient(0, height * .4, 0, height)
        veil.addColorStop(0, rgba(style.cold, 0))
        veil.addColorStop(.61, rgba(style.cold, .14))
        veil.addColorStop(1, rgba(style.cold, .038))
        ctx.fillStyle = veil
        ctx.fillRect(0, height * .4, width, height * .6)
    }
}

function paintLightning(ctx, width, height, style) {
    ctx.clearRect(0, 0, width, height)
    const x = width * style.side, y = height * (style.cloud === "horizon" ? .28 : .16)
    const radius = Math.max(width * .29, height * .26)
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius)
    halo.addColorStop(0, rgba(style.glow, .63))
    halo.addColorStop(1, rgba(style.glow, 0))
    ctx.fillStyle = halo
    ctx.fillRect(x-radius, y-radius, radius*2, radius*2)
    ctx.strokeStyle = rgba(style.glow, .92)
    ctx.lineWidth = Math.max(1, width * .002)
    line(ctx, [x,0,x-width*.018,y*.48,x+width*.013,y*.69,x-width*.011,y*1.25])
    line(ctx, [x+width*.013,y*.69,x+width*.031,y*.99,x+width*.038,y*1.19])
}
