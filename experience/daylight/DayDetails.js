.pragma library

function fraction(value) {
    return value - Math.floor(value)
}

function sample(index, salt) {
    return fraction(Math.sin(index * 38.47 + salt * 29.33) * 43758.54)
}

function setStroke(ctx, color, opacity, width) {
    ctx.strokeStyle = color
    ctx.globalAlpha = opacity
    ctx.lineWidth = width
    ctx.lineCap = "round"
}

function line(ctx, x, y, x2, y2) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x2, y2)
    ctx.stroke()
}

function dot(ctx, x, y, size, color, opacity) {
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()
}

function drift(ctx, f, height, color, opacity, width) {
    const wave = Math.sin(f.seconds * .13) * f.height * .055
    const light = ctx.createLinearGradient(0, 0, f.width, 0)
    light.addColorStop(0, "transparent")
    light.addColorStop(.37, color)
    light.addColorStop(.70, color)
    light.addColorStop(1, "transparent")
    ctx.strokeStyle = light
    ctx.globalAlpha = opacity
    ctx.lineWidth = f.unit * width
    ctx.beginPath()
    ctx.moveTo(-2, height)
    ctx.bezierCurveTo(f.width * .32, height - wave, f.width * .62, height + wave + f.height * .04,
                    f.width + 2, height - f.height * .06)
    ctx.stroke()
}

function woods(ctx, f) {
    const evening = f.phase === 2
    const night = f.phase === 3
    if (evening || night || f.phase === 0)
        drift(ctx, f, f.height * .87, evening ? "#ead2b1" : "#b9d1da", .078, 12)
    for (let i = 0; i < (night ? 16 : 27); ++i) {
        const depth = sample(i, 2)
        const x = f.width * fraction(sample(i, 3) + f.seconds * (.013 + depth * .020))
        const y = f.height * fraction(sample(i, 4) + f.seconds * (.008 + depth * .015))
        const snow = evening ? "#f8e6d1" : "#e6f4f8"
        const size = f.unit * (1.0 + depth * 2.4)
        dot(ctx, x, y, size, snow, .28 + depth * .30)
        if (i % 7 === 0) {
            setStroke(ctx, snow, .32, f.unit)
            line(ctx, x - size * 2, y, x + size * 2, y)
            line(ctx, x, y - size * 2, x, y + size * 2)
        }
    }
}

function water(ctx, f) {
    const light = ["#b6dce9","#b8eff4","#d0caee","#86c2e0"][f.phase]
    for (let i = 0; i < 10; ++i) {
        const phase = fraction(sample(i, 10) + f.seconds * (.085 + i * .002))
        const x = f.width * sample(i, 12)
        const y = f.height * (.55 + sample(i, 13) * .43)
        const radius = f.unit * (5 + phase * (17 + i))
        setStroke(ctx, light, (.12 + (i % 4) * .065) * Math.sin(phase * Math.PI), f.unit * 1.65)
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(1, .32)
        ctx.beginPath()
        ctx.arc(0, 0, radius, .19 + i, 5.3 + i)
        ctx.stroke()
        ctx.restore()
    }
    for (let i = 0; i < (f.phase === 3 ? 9 : 16); ++i) {
        const x = f.width * (sample(i, 26) + Math.sin(i + f.seconds * .8) * .013)
        const y = f.height * fraction(sample(i, 28) - f.seconds * .026)
        dot(ctx, x, y, f.unit * (.9 + sample(i, 29) * 1.9), light, .24 + sample(i, 10) * .26)
    }
}

function petals(ctx, f) {
    const night = f.phase === 3
    const pink = f.phase === 1 ? "#edc2c8" : "#eba5b6"
    for (let i = 0; i < (night ? 15 : 29); ++i) {
        const depth = sample(i, 2)
        const x = f.width * fraction(sample(i, 3) + Math.sin(f.seconds * .5 + i) * .08)
        const y = f.height * fraction(sample(i, 5) + f.seconds * (night ? -.014 : .019 + depth * .021))
        const size = Math.max(1, Math.round(f.unit * (1.7 + depth * 2.4)))
        const glow = .52 + .26 * Math.sin(f.seconds * 1.4 + i * .65)
        ctx.globalAlpha = night ? glow * .54 : .37 + depth * .32
        ctx.fillStyle = night ? "#edce89" : i % 4 === 0 ? "#f4d5d9" : pink
        ctx.fillRect(x, y, size * 2, size)
        if (!night || i % 5 === 0)
            ctx.fillRect(x + size, y - size, size * 2, size)
    }
}

function shore(ctx, f) {
    const light = ["#e6c6b6","#d1e2eb","#d4aec3","#b2b4d9"][f.phase]
    for (let i = 0; i < 4; ++i)
        drift(ctx, f, f.height * (.67 + i * .071), light, .09 + (i % 2) * .031, 7 - i)
    for (let i = 0; i < (f.phase === 3 ? 2 : 5); ++i) {
        const t = fraction(i * .15 + f.seconds * (f.phase === 3 ? .010 : .027))
        const x = f.width * t
        const y = f.height * (.25 + i * .018 + Math.sin(t * 6 + i) * .035)
        const span = f.unit * (2.9 + (i % 3) * .9)
        const opacity = .46 * Math.sin(t * Math.PI)
        setStroke(ctx, light, opacity, f.unit * 1.15)
        if (f.phase === 3) {
            line(ctx, x, y, x - span * 4, y - span * .92)
        } else {
            ctx.beginPath()
            ctx.moveTo(x - span, y - span * .27)
            ctx.quadraticCurveTo(x - span * .3, y - span * .52, x, y)
            ctx.quadraticCurveTo(x + span * .4, y - span * .54, x + span, y - span * .27)
            ctx.stroke()
        }
    }
}

function courtyard(ctx, f) {
    const afternoon = f.phase === 1
    const rain = f.phase === 0 ? "#c4ccd7" : "#9caec9"
    for (let i = 0; i < (afternoon ? 11 : 28); ++i) {
        const depth = sample(i, 38)
        const x = f.width * fraction(sample(i, 39) + f.seconds * (.015 + depth * .014))
        const y = f.height * fraction(sample(i, 40) + f.seconds * (.18 + depth * .17))
        const length = f.unit * (4 + depth * 16)
        setStroke(ctx, rain, .15 + depth * .29, f.unit * (1 + depth * .5))
        line(ctx, x, y, x - length * .31, y - length)
    }
    if (f.phase < 2)
        return
    const path = fraction(.11 + f.seconds / 16)
    const x = f.width * (.12 + path * .85)
    const y = f.height * (.90 - path * .08)
    const intensity = Math.sin(path * Math.PI) * .42
    setStroke(ctx, "#d4a674", intensity * .7, f.unit * 1.7)
    line(ctx, x - f.unit * 9, y + f.unit * 3, x + f.unit * 15, y + f.unit * 4)
    dot(ctx, x, y, f.unit * 1.7, "#f7d8a1", intensity)
    dot(ctx, x + f.unit * 5, y, f.unit * 1.5, "#f7d8a1", intensity)
}

function glass(ctx, f) {
    drift(ctx, f, f.height * .69, "#ccd5de", f.phase === 3 ? .055 : .10, 10)
    const count = f.phase === 3 ? 25 : 11
    for (let i = 0; i < count; ++i) {
        const x = f.width * sample(i, 27)
        const y = f.height * (.07 + sample(i, 28) * .51)
        const pulse = .38 + .29 * Math.sin(f.seconds * .8 + i * .91)
        dot(ctx, x, y, f.unit * (i % 6 === 0 ? 1.8 : .9), "#dee7f2", pulse * .59)
    }
}

function symbols(ctx, f) {
    const characters = "·:<>/\\+=*"
    const colors = ["#a99cbf","#b1c6d9","#ccb0cb","#9c9bc8"]
    ctx.font = Math.max(8, Math.round(f.unit * 10)) + "px monospace"
    for (let i = 0; i < 44; ++i) {
        const x = f.width * sample(i, 14)
        const y = f.height * fraction(sample(i, 38) - f.seconds * (.008 + sample(i, 21) * .019))
        const glyph = (i + Math.floor(f.seconds * .8)) % characters.length
        ctx.globalAlpha = .21 + (i % 6) * .053
        ctx.fillStyle = colors[f.phase]
        ctx.fillText(characters[glyph], Math.round(x / 8) * 8, Math.round(y / 13) * 13)
    }
}

function windowRain(ctx, f) {
    const drop = ["#b7c8d4","#c7d7e2","#d1bfc9","#aabbd3"][f.phase]
    drift(ctx, f, f.height * .73, drop, .09, 9)
    for (let i = 0; i < 15; ++i) {
        const x = f.width * sample(i, 42)
        const t = fraction(sample(i, 45) + f.seconds * (.028 + sample(i, 48) * .051))
        const y = f.height * t
        const opacity = (.18 + sample(i, 47) * .29) * Math.sin(t * Math.PI)
        const trail = f.unit * (7 + sample(i, 46) * 18)
        setStroke(ctx, drop, opacity * .66, f.unit * 1.1)
        ctx.beginPath()
        ctx.moveTo(x + f.unit * 3, y - trail)
        ctx.quadraticCurveTo(x, y - trail * .53, x, y)
        ctx.stroke()
        dot(ctx, x, y, f.unit * .95, drop, opacity)
    }
}

const accents = {forest: woods, tide: water, oasis: petals, fuji: shore, night: courtyard,
                 glass, ascii: symbols, yuno: windowRain}

function paint(ctx, width, height, design, phase, seconds) {
    ctx.clearRect(0, 0, width, height)
    if (!(design in accents) || phase < 0 || width < 1 || height < 1)
        return
    ctx.save()
    accents[design](ctx, {width, height, phase, seconds, unit: Math.min(width, height) / 495})
    ctx.restore()
}
