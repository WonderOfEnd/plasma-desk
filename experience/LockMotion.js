.pragma library

const turn = Math.PI * 2

function smooth(start, end, value) {
    const x = Math.max(0, Math.min(1, (value - start) / (end - start)))
    return x * x * (3 - 2 * x)
}

function wrap(value) {
    return value - Math.floor(value)
}

function sample(index, salt) {
    return wrap(Math.sin(index * 17.371 + salt * 91.119) * 43758.5453)
}

function rgb(color) {
    return [color.r, color.g, color.b].map(channel => Math.round(channel * 255)).join(",")
}

function tint(color, opacity) {
    return "rgba(" + color + "," + Math.max(0, Math.min(1, opacity)) + ")"
}

function glow(ctx, x, y, rx, ry, color, strength) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    light.addColorStop(0, tint(color, strength))
    light.addColorStop(.38, tint(color, strength * .43))
    light.addColorStop(1, tint(color, 0))
    ctx.fillStyle = light
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
}

function dot(ctx, x, y, size, color, opacity) {
    ctx.fillStyle = tint(color, opacity)
    ctx.beginPath()
    ctx.arc(x, y, size, 0, turn)
    ctx.fill()
}

function streak(ctx, x, y, dx, dy, width, color, opacity) {
    ctx.strokeStyle = tint(color, opacity)
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.stroke()
}

function wash(ctx, frame, height, slant, breadth, color, opacity) {
    ctx.save()
    ctx.translate(frame.width / 2, height)
    ctx.rotate(slant)
    const light = ctx.createLinearGradient(0, -breadth, 0, breadth)
    light.addColorStop(0, tint(color, 0))
    light.addColorStop(.5, tint(color, opacity))
    light.addColorStop(1, tint(color, 0))
    ctx.fillStyle = light
    ctx.fillRect(-frame.width, -breadth, frame.width * 2, breadth * 2)
    ctx.restore()
}

function forest(ctx, frame) {
    const gust = smooth(.04, .85, frame.phase)
    glow(ctx, frame.width * (.13 + .59 * gust), frame.height * .87, frame.width * .49, frame.height * .31, frame.accent, .46)
    glow(ctx, frame.width * (.53 + .24 * gust), frame.height * .71, frame.width * .35, frame.height * .23, frame.secondary, .36)
    wash(ctx, frame, frame.height * (.93 - .19 * gust), -.14, frame.height * .105, frame.secondary, .24)

    for (let i = 0; i < 145; ++i) {
        const depth = sample(i, 2)
        const x = frame.width * (wrap(sample(i, 3) + frame.phase * (.12 + depth * .49)) * 1.18 - .09)
        const y = frame.height * (wrap(sample(i, 4) + frame.phase * (.08 + depth * .25)) * 1.14 - .07)
        const r = frame.unit * (.8 + depth * depth * 4.3)
        const shine = .24 + depth * .72
        const color = depth > .56 ? "231,249,250" : frame.accent
        if (depth > .93 && i % 2 === 0) {
            glow(ctx, x, y, r * 2.8, r * 2.8, color, .30)
            const a = i + frame.phase * 2.2
            for (let k = 0; k < 6; ++k) {
                const b = a + k * Math.PI / 3
                streak(ctx, x, y, r * Math.cos(b) * 1.9, r * Math.sin(b) * 1.9, frame.unit * .9, color, .90)
            }
        } else {
            if (depth > .60)
                streak(ctx, x, y, -r * (2.1 + gust), -r * .94, r * .8, color, shine * .40)
            dot(ctx, x, y, r, color, shine)
        }
    }
}

function tide(ctx, frame) {
    const radius = Math.max(frame.width, frame.height)
    glow(ctx, frame.x, frame.y, radius * (.26 + .31 * frame.phase), frame.height * .68, frame.secondary, .36)
    wash(ctx, frame, frame.height * (.90 - frame.phase * .31), -.09, frame.height * .17, frame.accent, .32)
    for (let i = 0; i < 5; ++i) {
        const time = frame.phase * 1.45 - i * .155
        if (time <= 0 || time >= 1.25)
            continue
        const reach = radius * (.040 + time * .67)
        const fade = smooth(0, .13, time) * (1 - smooth(.76, 1.25, time))
        ctx.save()
        ctx.translate(frame.x, frame.y)
        ctx.scale(1, .53 + i * .031)
        ctx.beginPath()
        ctx.arc(0, 0, reach, 0, turn)
        ctx.strokeStyle = tint(frame.secondary, fade * .24)
        ctx.lineWidth = frame.unit * (20 - i * 2.6)
        ctx.stroke()
        ctx.strokeStyle = tint(frame.accent, fade * .77)
        ctx.lineWidth = frame.unit * (2.9 - i * .27)
        ctx.stroke()
        ctx.restore()
    }
    for (let i = 0; i < 54; ++i) {
        const x = frame.width * sample(i, 3)
        const y = frame.height * wrap(sample(i, 7) - frame.phase * (.11 + sample(i, 11) * .24))
        const size = frame.unit * (.7 + sample(i, 6) * 4.2)
        const opacity = .28 + .36 * sample(i, 5)
        dot(ctx, x, y, size, frame.accent, opacity)
        if (i % 5 === 0)
            glow(ctx, x, y, size * 4.3, size * 4.3, frame.secondary, .25)
    }
}

function fuji(ctx, frame) {
    const x = frame.width * .72
    const y = frame.height * (.25 - frame.phase * .075)
    const orbit = frame.height * .37
    glow(ctx, x, y, orbit * 1.34, orbit * .86, frame.secondary, .33)
    wash(ctx, frame, frame.height * .72, 0, frame.height * .098, frame.accent, .22)
    for (let i = 0; i < 67; ++i) {
        const x = frame.width * sample(i, 12)
        const y = frame.height * sample(i, 14) * .58
        const pulse = .29 + Math.pow(.5 + .5 * Math.sin(frame.phase * 12 + i * .61), 3) * .65
        dot(ctx, x, y, frame.unit * (.65 + sample(i, 9) * 1.9), frame.accent, pulse)
        if (i % 13 === 0)
            streak(ctx, x, y, 7 * frame.unit, -4 * frame.unit, frame.unit, frame.secondary, pulse)
    }

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-.29 + frame.phase * .16)
    for (let ring = 0; ring < 3; ++ring) {
        const r = orbit * (.51 + ring * .235)
        ctx.save()
        ctx.scale(1, .36)
        ctx.strokeStyle = tint(frame.accent, .43 + ring * .09)
        ctx.lineWidth = frame.unit * 2.1
        ctx.beginPath()
        ctx.arc(0, 0, r, .23 + ring * .55, 5.85 + ring * .43)
        ctx.stroke()
        ctx.restore()
        const a = frame.phase * (3.15 + ring * .96) + ring * 2.32 - 2.30
        for (let tick = 12; tick > 0; --tick) {
            const b = a - tick * .032
            dot(ctx, Math.cos(b) * r, Math.sin(b) * r * .36,
                frame.unit * (3.4 - tick * .17), frame.secondary, (13 - tick) / 20)
        }
        const px = Math.cos(a) * r
        const py = Math.sin(a) * r * .36
        glow(ctx, px, py, frame.unit * 22, frame.unit * 22, frame.secondary, .50)
        dot(ctx, px, py, frame.unit * (3.8 + ring * .9), "247,228,251", .95)
    }
    ctx.restore()
    dot(ctx, x, y, frame.unit * 13, frame.secondary, .95)
    glow(ctx, x, y, frame.unit * 34, frame.unit * 34, "248,230,251", .73)
    for (let i = 0; i < 18; ++i) {
        const x = frame.width * sample(i, 16)
        const y = frame.height * (.74 + .26 * sample(i, 17))
        const width = frame.unit * (10 + 37 * sample(i, 19))
        const shimmer = .22 + .29 * Math.sin(frame.phase * 16 + i)
        glow(ctx, x + frame.unit * frame.phase * 40, y, width, frame.unit * 3.8, frame.secondary, shimmer)
    }
}

function oasis(ctx, frame) {
    glow(ctx, frame.width * .22, frame.height * .17, frame.width * .34, frame.height * .36, "255,121,174", .32)
    glow(ctx, frame.width * (.84 - frame.phase * .17), frame.height * .35, frame.width * .27, frame.height * .39, "255,230,156", .44)
    const grid = Math.max(2, Math.round(frame.unit * 3))
    for (let i = 0; i < 88; ++i) {
        const depth = sample(i, 23)
        const swing = Math.sin(i + frame.phase * (3 + depth * 3))
        const x = Math.round(frame.width * wrap(sample(i, 24) + swing * (.008 + depth * .071)) / grid) * grid
        const y = Math.round(frame.height * wrap(sample(i, 26) + frame.phase * (.13 + depth * .58)) / grid) * grid
        const cell = grid * (depth > .94 ? 3 : depth > .76 ? 2 : 1)
        const tilt = swing > 0 ? 1 : -1
        const color = i % 7 === 0 ? "255,223,140" : i % 3 === 0 ? "255,149,186" : frame.accent
        ctx.fillStyle = tint(color, .50 + depth * .44)
        ctx.fillRect(x, y, cell * 2, cell)
        ctx.fillRect(x + cell * tilt, y - cell, cell * 2, cell)
        ctx.fillStyle = tint("255,241,222", .53)
        ctx.fillRect(x + cell * tilt, y - cell, cell, cell)
        if (depth > .82) {
            ctx.fillStyle = tint(color, .25)
            ctx.fillRect(x - cell * tilt, y + cell, cell, cell)
        }
    }
    // Warm pinpoints flare through the canopy as the petals fall past.
    for (let i = 0; i < 7; ++i) {
        const x = frame.width * (.23 + i * .093 + .008 * Math.sin(frame.phase * 6 + i))
        const y = frame.height * (.17 + .25 * sample(i, 38))
        const spark = Math.pow(.5 + .5 * Math.sin(frame.phase * 10 - i * .9), 2)
        glow(ctx, x, y, frame.unit * 39, frame.unit * 35, "255,211,140", spark * .69)
        ctx.fillStyle = tint("255,233,163", spark * .89)
        ctx.fillRect(x - grid, y - grid / 2, grid * 2, grid)
        ctx.fillRect(x - grid / 2, y - grid, grid, grid * 2)
    }
}

function night(ctx, frame) {
    const sweep = frame.width * (.02 + frame.phase * .95)
    glow(ctx, sweep, frame.height * .87, frame.width * .32, frame.height * .25, "255,158,73", .37)
    wash(ctx, frame, frame.height * .89, -.072, frame.height * .085, frame.secondary, .26)
    for (let i = 0; i < 107; ++i) {
        const depth = sample(i, 27)
        const x = frame.width * wrap(sample(i, 28) + frame.phase * (.10 + depth * .17))
        const y = frame.height * wrap(sample(i, 29) + frame.phase * (1.42 + depth * 1.3))
        const length = frame.unit * (7 + depth * depth * 32)
        streak(ctx, x, y, length * .35, length, frame.unit * (1 + depth), frame.secondary, .24 + depth * .53)
    }

    for (let i = 0; i < 36; ++i) {
        const column = i % 6
        const row = Math.floor(i / 6)
        const x = frame.width * (.585 + column * .060)
        const y = frame.height * (.34 + row * .087 - column * .018)
        const delay = sample(i, 20) * .52
        const lamp = smooth(delay, delay + .075, frame.phase) * (1 - smooth(.65 + delay * .43, .95, frame.phase))
        if (lamp <= 0 || sample(i, 21) < .55)
            continue
        const width = frame.width * (.010 + sample(i, 30) * .011)
        const height = frame.height * .0095
        glow(ctx, x + width / 2, y + height / 2, width * 2.4, height * 3.9, "248,166,68", .63 * lamp)
        ctx.fillStyle = tint("255,210,127", .92 * lamp)
        ctx.fillRect(x, y, width, height)
        ctx.fillStyle = tint("151,91,40", lamp)
        ctx.fillRect(x + width * .54, y, frame.unit, height)
    }
}

function glass(ctx, frame) {
    const center = frame.width * .23
    const y = frame.height * .42
    const size = frame.height * (.22 + .067 * smooth(0, .60, frame.phase))
    const angle = frame.phase * 1.37
    glow(ctx, center, y, size * 1.55, size * 1.40, frame.accent, .31)
    wash(ctx, frame, frame.height * (-.16 + frame.phase * 1.34), -.32, frame.height * .115, "208,219,232", .31)
    ctx.save()
    ctx.translate(center, y)
    for (let i = 0; i < 7; ++i) {
        ctx.rotate(turn / 7)
        ctx.save()
        ctx.rotate(angle)
        const sheen = ctx.createLinearGradient(0, -size, size * .72, size * .52)
        sheen.addColorStop(0, tint("230,235,244", .39))
        sheen.addColorStop(.46, tint(frame.secondary, .14))
        sheen.addColorStop(1, tint(frame.accent, .045))
        ctx.beginPath()
        ctx.moveTo(size * .89, 0)
        ctx.arc(0, 0, size * .89, 0, turn / 7 + .039)
        ctx.lineTo(size * .21, size * .29)
        ctx.lineTo(size * .36, -size * .14)
        ctx.closePath()
        ctx.fillStyle = sheen
        ctx.fill()
        ctx.strokeStyle = tint(frame.accent, .60)
        ctx.lineWidth = frame.unit * 1.22
        ctx.stroke()
        ctx.restore()
    }
    ctx.strokeStyle = tint(frame.accent, .77)
    ctx.lineWidth = frame.unit * 1.5
    for (const r of [.96, 1.04]) {
        ctx.beginPath()
        ctx.arc(0, 0, size * r, angle, angle + turn * .76)
        ctx.stroke()
    }
    ctx.restore()
}

function ascii(ctx, frame) {
    const baseline = frame.height * (.16 + frame.phase * .72)
    wash(ctx, frame, baseline, -.05, frame.height * .060, frame.secondary, .27)
    ctx.font = Math.round(frame.unit * 12) + "px monospace"
    const glyphs = "··∙:<>/\\+=*"
    for (let i = 0; i < 141; ++i) {
        const x = frame.width * sample(i, 32)
        const y = frame.height * wrap(sample(i, 33) - frame.phase * (.11 + sample(i, 35) * .28))
        const shine = Math.max(0, 1 - Math.abs(y - baseline) / (frame.height * .21))
        ctx.fillStyle = tint(i % 5 === 0 ? frame.secondary : frame.accent, .16 + shine * .74)
        const glyph = (i + Math.floor(frame.phase * 13 * (1 + i % 4))) % glyphs.length
        ctx.fillText(glyphs[glyph], Math.round(x / 8) * 8, Math.round(y / 16) * 16)
    }
    crystal(ctx, frame, frame.width * .23, frame.height * .49, frame.height * .24, 0)
    crystal(ctx, frame, frame.width * .80, frame.height * .56, frame.height * .17, 1.5)
}

function crystal(ctx, frame, x, y, height, phase) {
    glow(ctx, x, y, height * .9, height * 1.4, frame.accent, .26)
    const angle = frame.phase * 3.8 + phase
    const tips = [[x, y - height], [x, y + height * .77]]
    for (let i = 0; i < 5; ++i) {
        const a = angle + turn * i / 5
        tips.push([x + Math.sin(a) * height * .59, y + Math.cos(a) * height * .20])
    }
    for (let i = 0; i < 5; ++i) {
        const a = tips[2 + i]
        const b = tips[2 + (i + 1) % 5]
        for (const tip of tips.slice(0, 2)) {
            ctx.beginPath()
            ctx.moveTo(tip[0], tip[1])
            ctx.lineTo(a[0], a[1])
            ctx.lineTo(b[0], b[1])
            ctx.closePath()
            ctx.fillStyle = tint(i % 2 ? frame.secondary : frame.accent, .10)
            ctx.fill()
            ctx.strokeStyle = tint(i % 2 ? frame.secondary : frame.accent, .68)
            ctx.lineWidth = frame.unit * 1.5
            ctx.stroke()
        }
        ctx.fillStyle = tint("236,239,250", .89)
        ctx.fillText("+", a[0] - 3, a[1] + 4)
    }
}

function yuno(ctx, frame) {
    const sweep = smooth(.03, .86, frame.phase)
    glow(ctx, frame.width * (.16 + sweep * .68), frame.height * .53, frame.width * .49, frame.height * .33, frame.secondary, .31)
    wash(ctx, frame, frame.height * (.76 - .28 * sweep), -.14, frame.height * .125, frame.accent, .31)
    wash(ctx, frame, frame.height * (.90 - .19 * sweep), -.18, frame.height * .065, frame.secondary, .27)
    ctx.save()
    const veil = ctx.createLinearGradient(0, 0, frame.width, 0)
    veil.addColorStop(0, tint(frame.accent, .02))
    veil.addColorStop(.21, tint(frame.accent, .31))
    veil.addColorStop(.76, tint(frame.secondary, .22))
    veil.addColorStop(1, tint(frame.secondary, 0))
    ctx.strokeStyle = veil
    ctx.lineWidth = frame.unit * 1.8
    for (let i = 0; i < 4; ++i) {
        const y = frame.height * (.76 + i * .024 - sweep * .22)
        const drift = Math.sin(frame.phase * 3.2 + i * .39) * frame.height * .079
        ctx.beginPath()
        ctx.moveTo(-12, y)
        ctx.bezierCurveTo(frame.width * .26, y + drift, frame.width * .47, y - drift - frame.height * .10, frame.width + 12, y - frame.height * .15)
        ctx.stroke()
    }
    ctx.restore()
    for (let i = 0; i < 57; ++i) {
        const depth = sample(i, 41)
        const x = frame.width * wrap(sample(i, 43) + frame.phase * (.04 + depth * .16))
        const y = frame.height * (sample(i, 45) - frame.phase * depth * .10)
        const length = frame.unit * (8 + 22 * depth)
        streak(ctx, x, y, length, -length * .24, frame.unit * (.8 + depth * 1.25), i % 2 ? frame.accent : frame.secondary, .18 + depth * .42)
        if (i % 9 === 0)
            glow(ctx, x, y, frame.unit * (14 + depth * 12), frame.unit * (14 + depth * 12), frame.secondary, .24)
    }
}

function drow(ctx, frame) {
    const flare = smooth(.03, .86, frame.phase)
    glow(ctx, frame.width * (.14 + .66 * flare), frame.height * .55,
         frame.width * .42, frame.height * .27, frame.secondary, .28)
    const horizon = frame.height * (.80 - .25 * flare)
    wash(ctx, frame, horizon, -.18, frame.height * .064, frame.accent, .30)
    for (let i = 0; i < 90; i++) {
        const depth = sample(i, 61)
        const x = frame.width * wrap(sample(i, 62) + frame.phase * (.20 + depth * .44))
        const y = frame.height * wrap(sample(i, 63) - frame.phase * (.04 + depth * .19))
        const reach = frame.unit * (5 + depth * 64)
        streak(ctx, x, y, reach, -reach * (.25 + i % 4 * .04), frame.unit * (depth + .5),
               i % 4 ? frame.accent : frame.secondary, .14 + depth * .37)
        if (i % 6 === 0)
            dot(ctx, x, y, frame.unit * (1.4 + depth * 1.7), frame.accent, .68)
    }
}

function miku(ctx, frame) {
    const sweep = smooth(.02, .87, frame.phase)
    const y = frame.height * (.10 + .77 * sweep)
    wash(ctx, frame, y, 0, frame.height * .032, frame.accent, .33)
    wash(ctx, frame, y + frame.unit * 20, 0, frame.height * .008, frame.secondary, .29)
    for (let i = 0; i < 16; i++) {
        const x = frame.width * (i % 2 ? .83 + .16 * sample(i, 17) : .03 + .13 * sample(i, 21))
        const offset = frame.unit * (sample(i, 29) - .5) * 260
        streak(ctx, x, y + offset, frame.unit * (8 + 34 * sample(i, 31)), 0, frame.unit * 1.8,
               i % 4 ? frame.accent : frame.secondary, .18 + .21 * sample(i, 47))
    }
    glow(ctx, frame.width * .66, y, frame.width * .27, frame.height * .20, frame.accent, .19)
}

function frieren(ctx, frame) {
    const {width, height, unit, phase} = frame
    const reach = smooth(.02, .87, phase)
    wash(ctx, frame, height * (.72 - .15 * reach), -.13, height * .11, frame.accent, .20)
    glow(ctx, frame.x, frame.y, width * .24, height * .19, frame.secondary, .28)
    for (let i = 0; i < 29; i++) {
        const x = width * wrap(sample(i, 2) + .080 * phase)
        const y = height * (.08 + .81 * wrap(sample(i, 3) - .042 * phase))
        const glint = .24 + .59 * Math.abs(Math.sin(phase * 5 + i * .73))
        dot(ctx, x, y, (1.3 + sample(i, 5) * 1.5) * unit, frame.accent, glint)
        if (i % 7 === 0) {
            streak(ctx, x - 5 * unit, y, 10 * unit, 0, unit, frame.accent, glint)
            streak(ctx, x, y - 5 * unit, 0, 10 * unit, unit, frame.accent, glint)
        }
    }
}

function darkfantasy(ctx, frame) {
    const {width, height, unit, phase} = frame
    const swell = smooth(.02, .78, phase)
    glow(ctx, width * .29, height * (.24 + .22 * swell), width * .52, height * .62, frame.accent, .34)
    wash(ctx, frame, height * .57, .41, height * .115, frame.accent, .14 + .08 * swell)
    for (let i = 0; i < 37; i++) {
        const x = width * wrap(sample(i, 11) + .019 * phase)
        const y = height * wrap(sample(i, 4) + phase * (.23 + .20 * sample(i, 3)))
        streak(ctx, x, y, -9 * unit, 24 * unit, .9 * unit, frame.accent, .16 + .31 * sample(i, 6))
    }
}

const designs = {forest, tide, fuji, oasis, night, glass, ascii, yuno, drow, miku, frieren, darkfantasy}

function paint(ctx, scene, width, height) {
    ctx.clearRect(0, 0, width, height)
    if (scene.lift <= 0 || !(scene.design in designs))
        return
    const frame = {
        width, height, unit: Math.min(width, height) / 670,
        x: scene.originX * scene.renderScale, y: scene.originY * scene.renderScale,
        phase: scene.progress, accent: rgb(scene.accent), secondary: rgb(scene.secondary)
    }
    ctx.save()
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.globalAlpha = scene.lift
    designs[scene.design](ctx, frame)
    // Keep contrast high around the login form without putting artwork above it.
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = "destination-out"
    glow(ctx, width / 2, height * .51, width * .37, height * .42, "0,0,0", .94)
    ctx.restore()
}
