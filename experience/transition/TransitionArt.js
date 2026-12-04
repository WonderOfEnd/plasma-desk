.pragma library

function tint(color, opacity) {
    return "rgba(" + Math.round(color.r * 255) + "," + Math.round(color.g * 255)
        + "," + Math.round(color.b * 255) + "," + opacity + ")"
}

function veil(ctx, width, height, ink, panel, light) {
    const shade = ctx.createLinearGradient(0, height, width, 0)
    shade.addColorStop(0, ink)
    shade.addColorStop(.65, Qt.rgba(panel.r * .76 + light.r * .24,
                                   panel.g * .76 + light.g * .24,
                                   panel.b * .76 + light.b * .24, 1))
    shade.addColorStop(1, ink)
    return shade
}

function tide(ctx, f) {
    const height = f.height * (1 - f.progress)
    const swell = Math.sin(Math.PI * f.progress)
    ctx.beginPath()
    ctx.moveTo(0, f.height + 5)
    for (let i = 0; i <= 42; ++i) {
        const x = f.width * i / 42
        const wave = Math.sin(i * .36 + f.progress * 3.8) * f.height * .075 * swell
        ctx.lineTo(x, height + wave)
    }
    ctx.lineTo(f.width, f.height + 5)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = tint(f.light, .72 * swell)
    ctx.lineWidth = Math.max(2, f.height * .007)
    ctx.stroke()
}

function forest(ctx, f) {
    const extent = f.width * f.progress * .53
    const gust = Math.sin(Math.PI * f.progress)
    for (const right of [false, true]) {
        ctx.save()
        if (right) {
            ctx.translate(f.width, 0)
            ctx.scale(-1, 1)
        }
        ctx.beginPath()
        ctx.moveTo(-2, 0)
        for (let i = 0; i <= 32; ++i) {
            const cut = Math.sin(i * .51 + f.progress * 5 + (right ? .7 : 0)) * f.width * .037 * gust
            ctx.lineTo(extent + cut + (i % 3) * f.width * .01 * gust, f.height * i / 32)
        }
        ctx.lineTo(-2, f.height)
        ctx.closePath()
        ctx.fill()
        ctx.clip()
        for (let i = 0; i < 48; ++i) {
            const x = extent * (((i * 181 + 19) % 521) / 521)
            const y = f.height * ((((i * 213) % 619) / 619 + f.progress * .27) % 1)
            ctx.fillStyle = tint(f.light, gust * (.27 + (i % 5) * .10))
            ctx.beginPath()
            ctx.arc(x, y, f.height * (.0013 + (i % 4) * .0012), 0, Math.PI * 2)
            ctx.fill()
        }
        ctx.restore()
    }
}

function fuji(ctx, f) {
    const horizon = f.height * (1 - f.progress)
    const dawn = Math.sin(Math.PI * f.progress)
    ctx.beginPath()
    ctx.moveTo(0, horizon + f.height * .07 * dawn)
    ctx.lineTo(f.width * .27, horizon + f.height * .018 * dawn)
    ctx.lineTo(f.width * .48, horizon - f.height * .125 * dawn)
    ctx.lineTo(f.width * .64, horizon - f.height * .021 * dawn)
    ctx.lineTo(f.width, horizon + f.height * .065 * dawn)
    ctx.lineTo(f.width, f.height)
    ctx.lineTo(0, f.height)
    ctx.closePath()
    ctx.fill()
    const glow = ctx.createLinearGradient(0, horizon - f.height * .15, 0, horizon + f.height * .18)
    glow.addColorStop(0, tint(f.secondary, 0))
    glow.addColorStop(.52, tint(f.secondary, dawn * .39))
    glow.addColorStop(1, tint(f.secondary, 0))
    ctx.fillStyle = glow
    ctx.fillRect(0, horizon - f.height * .15, f.width, f.height * .33)
}

function oasis(ctx, f) {
    const columns = 22, rows = 13
    const cellWidth = f.width / columns, cellHeight = f.height / rows
    for (let row = 0; row < rows; ++row) {
        for (let column = 0; column < columns; ++column) {
            const run = (row / rows * .48 + column / columns * .39 + ((row * 17 + column * 55) % 19) * .008)
            if (f.progress <= run)
                continue
            ctx.fillStyle = f.shade
            ctx.fillRect(Math.floor(column * cellWidth), Math.floor(row * cellHeight),
                         Math.ceil(cellWidth) + 1, Math.ceil(cellHeight) + 1)
            const edge = Math.max(0, 1 - (f.progress - run) * 12)
            if (edge > 0) {
                ctx.fillStyle = tint((row + column) % 3 ? f.light : f.secondary, .60 * edge)
                ctx.fillRect(Math.floor(column * cellWidth), Math.floor(row * cellHeight),
                             Math.ceil(cellWidth), Math.max(2, cellHeight * .11))
            }
        }
    }
}

function night(ctx, f) {
    const pulse = Math.sin(Math.PI * f.progress)
    const columnWidth = f.width / 7
    for (let i = 0; i < 7; ++i) {
        const height = f.height * Math.max(0, Math.min(1, f.progress * 1.23 - (i % 4) * .067))
        const x = columnWidth * i
        ctx.fillStyle = f.shade
        ctx.fillRect(x, f.height - height, columnWidth + 1, height)
        ctx.fillStyle = tint(f.light, pulse * .63)
        for (let j = 0; j < 5; ++j) {
            const y = f.height - height + f.height * (.043 + j * .108)
            if ((i + j) % 3 !== 2)
                ctx.fillRect(x + columnWidth * (.14 + (j % 2) * .30), y, columnWidth * .25, f.height * .017)
        }
    }
}

function glass(ctx, f) {
    const x = f.width * .50, y = f.height * .5
    const radius = Math.hypot(x, y) * (1 - f.progress) * 1.19
    ctx.beginPath()
    ctx.rect(0,0,f.width,f.height)
    for (let i = 0; i <= 8; ++i) {
        const angle = -Math.PI * i / 4 + f.progress * .83
        const px = x + Math.cos(angle) * radius
        const py = y + Math.sin(angle) * radius
        if (i === 0)
            ctx.moveTo(px,py)
        else
            ctx.lineTo(px,py)
    }
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = tint(f.light, .68 * Math.sin(Math.PI * f.progress))
    ctx.lineWidth = Math.max(1.7,f.height * .004)
    ctx.stroke()
}

function ascii(ctx, f) {
    const rowHeight = Math.max(6, Math.floor(f.height / 35))
    ctx.font = Math.floor(rowHeight * .8) + "px monospace"
    for (let y = 0; y < f.height; y += rowHeight) {
        const row = Math.round(y / rowHeight)
        const delay = ((5 * row) % 12) / 100
        const x = f.width * Math.max(0, Math.min(1,f.progress * 1.15 - delay))
        ctx.fillStyle = f.shade
        ctx.fillRect(0,y,x,rowHeight)
        if (x > 12 && x < f.width) {
            ctx.fillStyle = tint(row % 3 ? f.light : f.secondary, .63)
            ctx.fillText(row % 2 ? "///" : "[·]", Math.max(2, x - rowHeight * 1.8), y + rowHeight * .78)
        }
    }
}

function yuno(ctx, f) {
    const swept = f.width * (1.24 * f.progress - .12)
    const broad = f.width * .18
    const ribbon = ctx.createLinearGradient(swept - broad, 0, swept + broad, 0)
    ribbon.addColorStop(0, tint(f.panel, 1))
    ribbon.addColorStop(.34, tint(f.panel, .88))
    ribbon.addColorStop(.62, tint(f.secondary, .36))
    ribbon.addColorStop(1, tint(f.light, 0))
    ctx.save()
    ctx.translate(f.width / 2, f.height / 2)
    ctx.rotate(.17)
    ctx.translate(-f.width / 2, -f.height / 2)
    ctx.fillStyle = f.shade
    ctx.fillRect(-f.width, -f.height, f.width + swept - broad + .5, f.height * 3)
    ctx.fillStyle = ribbon
    ctx.fillRect(swept - broad, -f.height, broad * 2, f.height * 3)
    ctx.restore()
}

function plain(ctx, frame) {
    ctx.globalAlpha = frame.progress
    ctx.fillRect(0, 0, frame.width, frame.height)
}

function drow(ctx, f) {
    const edge = f.width * (1.33 * f.progress - .18)
    const glow = Math.sin(Math.PI * f.progress)
    const ledges = [[.02, .10], [.23, -.10], [.38, .05], [.62, -.08], [.80, .02], [1, -.02]]
    const point = ([y, dx]) => [edge + f.width * (dx - y * .11) * glow, y * f.height]
    const rim = ledges.map(point)
    ctx.beginPath()
    ctx.moveTo(-2, -1)
    ctx.lineTo(rim[0][0], -1)
    for (const [x, y] of rim)
        ctx.lineTo(x, y)
    ctx.lineTo(-2, f.height + 2)
    ctx.closePath()
    ctx.fillStyle = f.shade
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(rim[0][0], -1)
    for (const [x, y] of rim)
        ctx.lineTo(x, y)
    ctx.strokeStyle = tint(f.light, .55 * glow)
    ctx.lineWidth = Math.max(1, f.height * .004)
    ctx.stroke()
    for (let i = 0; i < 28; i++) {
        const d = ((i * 193 + 9) % 521) / 521
        const x = edge - f.width * d * .24
        const y = f.height * ((i * 57 % 193) / 193)
        ctx.fillStyle = tint(i % 3 === 0 ? f.light : f.secondary, glow * (.16 + .34 * d))
        ctx.fillRect(x, y, (1 + d * 5) * f.height / 540, (1 + d) * f.height / 540)
    }
}

function miku(ctx, f) {
    const depth = f.height * f.progress * .56
    const curve = f.height * .18 * Math.sin(Math.PI * f.progress)
    for (const lower of [false, true]) {
        ctx.save()
        if (lower) {
            ctx.translate(0, f.height)
            ctx.scale(1, -1)
        }
        ctx.beginPath()
        ctx.moveTo(-2, -2)
        ctx.lineTo(-2, depth)
        ctx.quadraticCurveTo(f.width * .5, depth - curve, f.width + 2, depth)
        ctx.lineTo(f.width + 2, -2)
        ctx.closePath()
        ctx.fillStyle = f.shade
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(0, depth)
        ctx.quadraticCurveTo(f.width * .5, depth - curve, f.width, depth)
        ctx.lineWidth = Math.max(1, f.height * .003)
        ctx.strokeStyle = tint(lower ? f.secondary : f.light, .48 * Math.sin(Math.PI * f.progress))
        ctx.stroke()
        ctx.restore()
    }
}

function frieren(ctx, f) {
    const {width, height, progress} = f
    const edge = width * (progress * 1.4 - .2)
    const alpha = Math.sin(progress * Math.PI)
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(edge + width * .18, 0)
    ctx.bezierCurveTo(edge + width * .11, height * .38, edge - width * .19, height * .58, edge - width * .17, height)
    ctx.lineTo(0, height); ctx.closePath(); ctx.fillStyle = f.shade; ctx.fill()
    ctx.beginPath(); ctx.moveTo(edge + width * .18, 0)
    ctx.bezierCurveTo(edge + width * .11, height * .38, edge - width * .19, height * .58, edge - width * .17, height)
    ctx.lineWidth = Math.max(1, width * .0011); ctx.strokeStyle = tint(f.light, .48 * alpha); ctx.stroke()
    ctx.fillStyle = tint(f.secondary, .76 * alpha)
    for (let i = 0; i < 13; i++) {
        const x = edge + width * (.16 - i * .027 + .018 * Math.sin(i * 9))
        const y = height * ((i + .4) / 13)
        const r = i % 4 === 0 ? 2.4 : 1.35
        ctx.fillRect(x - r, y - .5, r * 2, 1)
        if (i % 4 === 0) ctx.fillRect(x - .5, y - r, 1, r * 2)
    }
}

function darkfantasy(ctx, f) {
    const {width, height, progress} = f
    const reach = width * (.62 * progress - .034)
    const bevel = width * (.08 + .02 * progress)
    for (const right of [false, true]) {
        ctx.save()
        if (right) { ctx.translate(width, 0); ctx.scale(-1, 1) }
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(reach - bevel, 0)
        ctx.lineTo(reach, height * .21); ctx.lineTo(reach, height * .78)
        ctx.lineTo(reach - bevel, height); ctx.lineTo(0, height); ctx.closePath()
        ctx.fillStyle = veil(ctx, width, height, f.panel, f.panel, f.secondary); ctx.fill()
        ctx.beginPath(); ctx.moveTo(reach - bevel, 0); ctx.lineTo(reach, height * .21)
        ctx.lineTo(reach, height * .78); ctx.lineTo(reach - bevel, height)
        ctx.lineWidth = Math.max(2, width * .0018); ctx.strokeStyle = tint(f.light, .52); ctx.stroke()
        ctx.fillStyle = tint(f.secondary, .73)
        for (const at of [.27, .38, .63, .74]) {
            ctx.beginPath(); ctx.arc(reach - width * .014, height * at, 2.6, 0, Math.PI * 2); ctx.fill()
        }
        ctx.restore()
    }
}

const curtains = {forest, tide, oasis, fuji, night, glass, ascii, yuno, drow, miku, frieren, darkfantasy, plain}

function paint(ctx, width, height, view) {
    ctx.clearRect(0,0,width,height)
    if (view.amount <= 0)
        return
    const shade = veil(ctx, width, height, view.ground, view.panel, view.light)
    ctx.fillStyle = shade
    if (view.amount >= 1) {
        ctx.fillRect(0,0,width,height)
        return
    }
    const f = {width, height, progress: view.amount, shade, panel: view.panel,
               light: view.light, secondary: view.secondary}
    ctx.save()
    ctx.globalAlpha = Math.min(1, view.amount * 8)
    curtains[view.design](ctx, f)
    ctx.restore()
}
