.pragma library

// The greeter and its preview both use this renderer. Time is normalized to 0–1.
const width = 960
const height = 540
const tau = Math.PI * 2

function smooth(p, start, end) {
    const x = Math.max(0, Math.min(1, (p - start) / (end - start)))
    return x * x * (3 - 2 * x)
}

function rand(i, seed) {
    const v = Math.sin(i * 83.19 + seed * 22.67) * 43758.54
    return v - Math.floor(v)
}

function poly(ctx, points, fill, stroke) {
    ctx.beginPath()
    ctx.moveTo(points[0][0], points[0][1])
    for (let i = 1; i < points.length; i++)
        ctx.lineTo(points[i][0], points[i][1])
    if (fill) {
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
    }
    if (stroke) {
        ctx.strokeStyle = stroke
        ctx.stroke()
    }
}

function disk(ctx, x, y, rx, ry, color, stroke = false) {
    if (rx <= 0 || ry <= 0)
        return
    // The browser and Qt implement ellipse() with different arguments.
    const dx = rx * .552285
    const dy = ry * .552285
    ctx.beginPath()
    ctx.moveTo(x + rx, y)
    ctx.bezierCurveTo(x + rx, y + dy, x + dx, y + ry, x, y + ry)
    ctx.bezierCurveTo(x - dx, y + ry, x - rx, y + dy, x - rx, y)
    ctx.bezierCurveTo(x - rx, y - dy, x - dx, y - ry, x, y - ry)
    ctx.bezierCurveTo(x + dx, y - ry, x + rx, y - dy, x + rx, y)
    if (stroke) {
        ctx.strokeStyle = color
        ctx.stroke()
    } else {
        ctx.fillStyle = color
        ctx.fill()
    }
}

function glow(ctx, x, y, r, color, alpha) {
    const beam = ctx.createRadialGradient(x, y, 0, x, y, r)
    beam.addColorStop(0, color)
    beam.addColorStop(1, "transparent")
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = beam
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
    ctx.restore()
}

function glass(ctx, p, colors) {
    const c = smooth(p, .06, .82)
    glow(ctx, 480, 270, 245, colors.second, .36 * (1 - c))
    ctx.save()
    ctx.translate(480, 270)
    ctx.rotate(.42 * c)
    for (let i = 0; i < 7; i++) {
        ctx.rotate(tau / 7)
        const edge = 148 * (1 - c) + 2
        const pane = ctx.createLinearGradient(-360, 0, edge, 0)
        pane.addColorStop(0, colors.ground)
        pane.addColorStop(.82, colors.panel)
        pane.addColorStop(1, colors.ground)
        poly(ctx, [[edge, -edge * .41], [edge + 86, 495], [-480, 422], [-320, -470]], pane)
        ctx.globalAlpha = (.18 + .4 * Math.sin(c * Math.PI)) * (1 - c)
        poly(ctx, [[edge + 86, 495], [edge, -edge * .41], [-320, -470]], null, colors.light)
        ctx.globalAlpha = 1
    }
    ctx.globalAlpha = Math.sin(Math.PI * smooth(p, .25, .92))
    poly(ctx, [[0, -18 * (1 - c)], [8 * (1 - c), 0], [0, 18 * (1 - c)], [-8 * (1 - c), 0]], colors.light)
    ctx.restore()
}

function tide(ctx, p, colors) {
    const close = smooth(p, .04, .75)
    const surface = ctx.createLinearGradient(0, 55, 0, 465)
    surface.addColorStop(0, "transparent")
    surface.addColorStop(.61, colors.panel)
    surface.addColorStop(1, "transparent")
    ctx.fillStyle = surface
    ctx.fillRect(0, 55, width, 410)
    glow(ctx, 480, 295, 250, colors.light, .21 * (1 - close))
    for (let i = 0; i < 16; i++) {
        ctx.beginPath()
        const y = 172 + i * 19
        ctx.moveTo(0, y)
        for (let x = 0; x <= width; x += 16) {
            const wave = Math.sin(x / 113 + i * .38 - p * 3.8) * (8 + 18 * close)
                       + Math.sin(x / 262 - p * 5 + i) * 15
            ctx.lineTo(x, 281 + (y + wave - 281) * (1 - close))
        }
        ctx.globalAlpha = (.24 + (i % 3) * .10) * (1 - close)
        ctx.strokeStyle = i % 4 === 0 ? colors.second : colors.light
        ctx.stroke()
    }
    for (let i = 0; i < 34; i++) {
        const f = rand(i, 11)
        const x = 480 + (rand(i, 12) - .5) * 945 * (1 - close)
        const y = 285 + (f - .28) * 270 * (1 - close) - p * 15
        ctx.globalAlpha = (.15 + f * .55) * (1 - close)
        disk(ctx, x, y, 1 + f * 4, 1 + f * 4, colors.light, true)
    }
    ctx.globalAlpha = 1
    const scale = 1 - close
    ctx.save()
    ctx.translate(480, 280)
    ctx.scale(scale, scale)
    ctx.beginPath()
    ctx.moveTo(0, -72)
    ctx.bezierCurveTo(-10, -33, -50, -3, -50, 26)
    ctx.bezierCurveTo(-50, 92, 50, 92, 50, 26)
    ctx.bezierCurveTo(50, -3, 10, -33, 0, -72)
    ctx.fillStyle = colors.panel
    ctx.strokeStyle = colors.light
    ctx.lineWidth = 2
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    const ring = smooth(p, .56, .93)
    ctx.globalAlpha = Math.sin(Math.PI * ring) * .63
    disk(ctx, 480, 289, 2 + ring * 219, 2 + ring * 57, colors.light, true)
}

function oasis(ctx, p, colors) {
    const close = smooth(p, .13, .80)
    glow(ctx, 480, 270, 270, colors.light, .28 * (1 - close))
    const cell = 12
    for (let row = -13; row <= 13; row++) {
        for (let col = -23; col <= 23; col++) {
            const d = Math.max(Math.abs(col) / 22, Math.abs(row) / 12)
            if (d > 1 || rand(row * 61 + col, 17) < .24)
                continue
            const edge = Math.abs(d - (.86 - .84 * close))
            const lit = 1 - smooth(edge, .01, .13)
            ctx.globalAlpha = lit * (1 - close) * (.22 + .7 * rand(row + col * 51, 9))
            ctx.fillStyle = (row + col) % 7 === 0 ? colors.second : colors.light
            ctx.fillRect(480 + col * cell - 5, 270 + row * cell - 5, 10, 10)
        }
    }
    for (let i = 0; i < 55; i++) {
        const spin = rand(i, 15) * tau - close * .7
        const r = (65 + rand(i, 3) * 285) * (1 - close)
        ctx.globalAlpha = (1 - close) * (.2 + rand(i, 7) * .65)
        ctx.fillStyle = i % 5 === 0 ? colors.second : colors.light
        const size = i % 3 === 0 ? 6 : 3
        ctx.fillRect(Math.round((480 + Math.cos(spin) * r) / 4) * 4,
                     Math.round((270 + Math.sin(spin) * r * .64) / 4) * 4, size, size)
    }
    ctx.globalAlpha = Math.sin(Math.PI * smooth(p, .48, .95))
    ctx.fillStyle = colors.light
    ctx.fillRect(475, 265, 10, 10)
}

function fuji(ctx, p, colors) {
    const fall = smooth(p, .04, .85)
    const horizon = ctx.createLinearGradient(0, 95, 0, 510)
    horizon.addColorStop(0, "transparent")
    horizon.addColorStop(.72, colors.panel)
    horizon.addColorStop(1, colors.ground)
    ctx.fillStyle = horizon
    ctx.fillRect(0, 95, width, 415)
    for (let i = 0; i < 36; i++) {
        ctx.globalAlpha = .5 * rand(i, 8) * (1 - fall)
        disk(ctx, rand(i, 6) * width, 28 + rand(i, 9) * 275 + fall * 34, 1.25, 1.25, colors.light)
    }
    const ny = 155 + 256 * fall
    glow(ctx, 532, ny, 138, colors.second, .56 * (1 - fall))
    ctx.globalAlpha = 1
    disk(ctx, 532, ny, 62, 62, colors.second)
    poly(ctx, [[0, 456], [139, 395], [203, 380], [296, 345], [385, 274], [455, 205],
               [498, 209], [556, 281], [664, 369], [803, 411], [960, 453], [960, 540], [0, 540]],
         colors.ground)
    ctx.globalAlpha = .84 * (1 - fall * .85)
    poly(ctx, [[377, 280], [455, 205], [498, 209], [574, 295], [523, 267], [505, 275],
               [482, 254], [465, 269], [448, 247], [417, 278], [417, 259]], colors.light)
    ctx.globalAlpha = .72
    poly(ctx, [[0, 473], [119, 459], [238, 489], [405, 463], [626, 504], [799, 479], [960, 472], [960, 540], [0, 540]], colors.panel)
}

function night(ctx, p, colors) {
    const close = smooth(p, .07, .88)
    glow(ctx, 495, 351, 330, colors.second, .26 * (1 - close * .79))
    for (let n = 0; n < 9; n++) {
        const x = -26 + n * 117, top = 215 + 119 * rand(n, 2)
        ctx.globalAlpha = .92
        ctx.fillStyle = n % 3 === 0 ? colors.ground : colors.panel
        ctx.fillRect(x, top, 105, 459 - top)
        for (let row = 0; row * 22 + top < 427; row++) {
            for (let col = 0; col < 4; col++) {
                const f = rand(n * 58 + row * 4 + col, 12)
                if (f < .34)
                    continue
                const last = .21 + (x + 25) / width * .47 + f * .11
                ctx.globalAlpha = f * (1 - smooth(p, last - .09, last))
                ctx.fillStyle = n % 4 === 0 && f < .7 ? colors.second : colors.light
                ctx.fillRect(x + 13 + col * 22, top + 13 + row * 22, 10, 8)
                ctx.globalAlpha *= .23
                ctx.fillRect(x + 15 + col * 22, 474 + row * 4, 5, 16)
            }
        }
    }
    for (let i = 0; i < 66; i++) {
        const y = ((rand(i, 2) + p * (1 + rand(i, 3))) % 1) * 560
        const x = rand(i, 4) * 1040 - y * .11
        ctx.globalAlpha = (.12 + rand(i, 5) * .34) * (1 - close)
        poly(ctx, [[x, y], [x - 3, y + 20]], null, colors.second)
    }
}

function forest(ctx, p, colors) {
    const breeze = smooth(p, .08, .74)
    glow(ctx, 480, 350, 370, colors.second, .27)
    for (let i = 0; i < 26; i++) {
        const x = i * 42 - 31 + rand(i, 4) * 32
        const span = 15 + rand(i, 3) * 44
        const base = 452 + 30 * rand(i, 3)
        const peak = base - 72 - rand(i, 2) * 202
        ctx.globalAlpha = .65 + rand(i, 8) * .35
        poly(ctx, [[x, peak], [x + span * .58, peak + (base - peak) * .52], [x + span * .28, peak + (base - peak) * .52],
                   [x + span, base], [x - span, base], [x - span * .28, peak + (base - peak) * .52],
                   [x - span * .58, peak + (base - peak) * .52]], i % 3 === 2 ? colors.panel : colors.ground,
             i % 6 === 0 ? colors.second : null)
    }
    const activity = .42 + Math.sin(Math.PI * breeze) * .58
    for (let i = 0; i < 154; i++) {
        const depth = rand(i, 9)
        const x = (rand(i, 5) * 1020 + breeze * (270 + 310 * depth)) % 1020 - 20
        const y = (rand(i, 7) * 565 + p * (38 + depth * 190)) % 565 - 12
        ctx.globalAlpha = (.13 + depth * depth * .77) * activity
        disk(ctx, x, y, .7 + depth * 2.5, .65 + depth * 1.8, i % 5 === 0 ? colors.second : colors.light)
    }
}

function ascii(ctx, p, colors) {
    const fold = smooth(p, .13, .88)
    glow(ctx, 480, 270, 260, colors.second, .30 * (1 - fold))
    const marks = "░▒·<>/\\+*={}"
    ctx.font = "14px monospace"
    ctx.textAlign = "center"
    for (let r = -11; r <= 11; r++) {
        const rowWidth = Math.floor(19 * (1 - Math.abs(r) / 13))
        for (let c = -rowWidth; c <= rowWidth; c++) {
            const a = rand(r * 53 + c, 8)
            if (a < .18)
                continue
            ctx.globalAlpha = (a * .62 + .18) * (1 - fold)
            ctx.fillStyle = a > .56 ? colors.light : colors.second
            const shift = Math.sin(r * 1.4) * fold * 21
            const x = 480 + c * 15 * (1 - fold * .83) + shift
            const y = 274 + r * 15 * (1 - fold)
            ctx.fillText(marks[Math.floor(a * marks.length)], x, y)
        }
    }
    ctx.globalAlpha = Math.sin(Math.PI * smooth(p, .40, .96)) * .7
    poly(ctx, [[480 - 261 * (1 - fold), 273], [480 + 261 * (1 - fold), 273]], null, colors.light)
}

function yuno(ctx, p, colors) {
    const ebb = smooth(p, .06, .89)
    const sea = ctx.createLinearGradient(0, 258, 0, 540)
    sea.addColorStop(0, colors.second)
    sea.addColorStop(.04, colors.panel)
    sea.addColorStop(1, colors.ground)
    ctx.globalAlpha = .52 * (1 - ebb * .88)
    ctx.fillStyle = sea
    ctx.fillRect(0, 258, width, 282)
    ctx.globalAlpha = 1
    glow(ctx, 487, 245, 242, colors.light, .2 * (1 - ebb))
    for (let i = 0; i < 13; i++) {
        const y = 269 + 16 * i
        ctx.beginPath()
        const end = width * (1 - ebb)
        ctx.moveTo(0, y)
        for (let x = 0; x < end; x += 12)
            ctx.lineTo(x, 258 + (y - 258) * (1 - ebb) + Math.sin(x / 134 - p * 7 + i) * (i * .68 + 1))
        ctx.globalAlpha = (.19 + (i % 4) * .10) * (1 - ebb)
        ctx.strokeStyle = i % 3 === 2 ? colors.second : colors.light
        ctx.stroke()
    }
    for (let i = 0; i < 22; i++) {
        ctx.globalAlpha = rand(i, 6) * .51 * (1 - ebb)
        disk(ctx, 482 + (rand(i, 1) - .5) * 730 * (1 - ebb),
             245 + (rand(i, 3) - .5) * 85 + p * 18, 1.5, .85, colors.light)
    }
    ctx.globalAlpha = Math.sin(Math.PI * smooth(p, .45, .96))
    disk(ctx, 482, 258, 2.4, 1.4, colors.light)
}

function drow(ctx, p, colors) {
    const frost = smooth(p, .06, .83)
    glow(ctx, 474, 277, 300, colors.second, .38 * (1 - frost))
    for (let bank = 0; bank < 2; bank++) {
        ctx.save()
        if (bank) {
            ctx.translate(width, height)
            ctx.rotate(Math.PI)
        }
        for (let i = 0; i < 13; i++) {
            const x = rand(i, bank + 36) * width
            const depth = rand(i, bank + 53)
            const peak = 30 + (90 + depth * 190) * frost
            const lean = 22 + depth * 87
            const span = 15 + depth * 74
            const ice = ctx.createLinearGradient(x, 0, x + lean, peak)
            ice.addColorStop(0, colors.ground)
            ice.addColorStop(.79, colors.panel)
            ice.addColorStop(1, colors.second)
            ctx.globalAlpha = .52 + depth * .44
            poly(ctx, [[x-span,-1],[x+span,-1],[x+lean,peak],[x+.32*lean,peak*.36]], ice)
            ctx.globalAlpha = (.18 + .44 * depth) * (1 - frost * .66)
            poly(ctx, [[x+span,-1],[x+lean,peak],[x+.32*lean,peak*.36]], null, colors.light)
        }
        ctx.restore()
    }
    for (let i = 0; i < 63; i++) {
        const depth = rand(i, 57)
        const x = (rand(i, 58) * 1120 + p * (80 + depth * 440)) % 1120 - 80
        const y = rand(i, 60) * 520 - p * depth * 54
        ctx.globalAlpha = (.11 + depth * .41) * (1 - frost)
        poly(ctx, [[x,y],[x+6+depth*27,y-4-depth*9]], null, colors.light)
    }
    const spark = Math.sin(Math.PI * smooth(p, .51, .94))
    ctx.globalAlpha = spark * .72
    poly(ctx, [[450 + 27*frost,276],[474,274-9*spark],[501-24*frost,273],[474,275+8*spark]], colors.light)
}

function miku(ctx, p, colors) {
    const aperture = smooth(.19, .78, p)
    glow(ctx, 480, 270, 317, colors.light, .29 * (1 - aperture))
    for (let i = 0; i < 18; i++) {
        const y = rand(i, 51) * height
        const x = rand(i, 52) * width
        ctx.globalAlpha = .26 * (1 - aperture) * (1 - Math.abs(y / height - .5))
        ctx.fillStyle = i % 4 ? colors.light : colors.second
        ctx.fillRect(x, y, 10 + 64 * rand(i, 53), 1.4)
    }
    ctx.globalAlpha = 1
    for (const lower of [false, true]) {
        ctx.save()
        if (lower) {
            ctx.translate(0, height)
            ctx.scale(1, -1)
        }
        const edge = 270 * aperture
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0, edge)
        ctx.quadraticCurveTo(480, edge - 84 * Math.sin(Math.PI * aperture), width, edge)
        ctx.lineTo(width, 0)
        ctx.closePath()
        ctx.fillStyle = "#0a0c15"
        ctx.fill()
        ctx.restore()
    }
    const signal = Math.sin(Math.PI * smooth(p, .64, .93))
    ctx.globalAlpha = .71 * signal
    ctx.fillStyle = colors.second
    ctx.fillRect(480 - signal * 86, 269, signal * 172, 2)
}

function frieren(ctx, p, colors) {
    const rise = smooth(p, 0, .22)
    const fall = smooth(p, .42, .94)
    const radius = 68 + rise * 31 + 68 * fall
    glow(ctx, 480, 266, 175 + fall * 60, colors.second, .19 * rise * (1 - fall))
    ctx.save(); ctx.translate(480, 266); ctx.rotate(-.43 + p * .55)
    ctx.globalAlpha = rise * (1 - fall); ctx.lineWidth = 1.3
    disk(ctx, 0, 0, radius, radius * .53, colors.light, true)
    disk(ctx, 0, 0, radius * 1.17, radius * .70, colors.second, true)
    poly(ctx, [[0,-26],[4,-5],[26,0],[4,5],[0,26],[-4,5],[-26,0],[-4,-5]], colors.light)
    ctx.restore()
    ctx.fillStyle = colors.light
    for (let i = 0; i < 34; i++) {
        const angle = tau * rand(i, 2)
        const spread = 24 + rand(i, 3) * radius * (1.45 + fall * 2.9)
        ctx.globalAlpha = (.18 + .62 * rand(i, 5)) * rise * (1 - fall)
        const size = i % 5 === 0 ? 2 : 1
        ctx.fillRect(480 + spread * Math.cos(angle), 266 + spread * .68 * Math.sin(angle), size, size)
    }
    ctx.globalAlpha = 1
}

function darkfantasy(ctx, p, colors) {
    const strike = smooth(p, .08, .74)
    const dim = smooth(p, .60, .98)
    const center = 480
    glow(ctx, center, 268, 220, colors.light, .20 * (1 - dim))
    for (const sign of [-1, 1]) {
        ctx.save(); ctx.translate(center, 0); ctx.scale(sign, 1)
        const edge = 560 - 555 * strike
        const bevel = 61
        const metal = ctx.createLinearGradient(edge, 0, edge + 250, 360)
        metal.addColorStop(0, "#483427"); metal.addColorStop(.24, "#281f1b"); metal.addColorStop(1, "#171618")
        poly(ctx, [[edge+bevel,0],[560,0],[560,540],[edge+bevel,540],[edge,419],[edge,134]], metal)
        ctx.lineWidth = 2
        poly(ctx, [[edge+bevel,0],[edge,134],[edge,419],[edge+bevel,540]], null, colors.second)
        for (const y of [146,174,382,410]) disk(ctx, edge+12, y, 2, 2, colors.light)
        ctx.restore()
    }
    if (p > .51) {
        const glowup = Math.sin(Math.PI * smooth(p, .51, .93))
        ctx.globalAlpha = .63 * glowup
        poly(ctx, [[center-23,239],[center+23,239],[center+20,275],[center,297],[center-20,275],[center-23,239]],
             "#211b18", colors.light)
        poly(ctx, [[center,251],[center,279]], null, colors.light)
        poly(ctx, [[center-9,261],[center+9,261]], null, colors.light)
        ctx.globalAlpha = 1
    }
}

const scenes = {glass, tide, oasis, fuji, night, forest, ascii, yuno, drow, miku, frieren, darkfantasy}

function paint(ctx, w, h, style, progress) {
    ctx.save()
    ctx.scale(w / width, h / height)
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = style.ground
    ctx.fillRect(0, 0, width, height)
    const scene = scenes[style.design]
    if (scene)
        scene(ctx, progress, style)
    ctx.globalAlpha = smooth(progress, .69, .97)
    ctx.fillStyle = "black"
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
}
