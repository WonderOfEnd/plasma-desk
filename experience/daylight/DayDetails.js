.pragma library

function fraction(value) {
    return value - Math.floor(value)
}

function sample(index, salt) {
    return fraction(Math.sin(index * 38.47 + salt * 29.33) * 43758.54)
}

const colors = {
    forest: ["#ebedf2", "#e7f2f4", "#f0dbc4", "#c5e0ec"],
    tide: ["#b6dce9", "#b8eff4", "#d0caee", "#86c2e0"],
    oasis: ["#efb8c5", "#f2c8ce", "#eaa5b7", "#ebd18b"],
    fuji: ["#e6c6b6", "#d1e2eb", "#d4aec3", "#b2b4d9"],
    night: ["#c4ccd7", "#a9bdcf", "#a3b6d0", "#9aacc8"],
    glass: ["#ded4d9", "#e4edf3", "#d6c5bd", "#c9dbec"],
    ascii: ["#a99cbf", "#b1c6d9", "#ccb0cb", "#9c9bc8"],
    yuno: ["#b7c8d4", "#c7d7e2", "#d1bfc9", "#aabbd3"],
    drow: ["#aec7e6", "#c8e7ff", "#ababed", "#82c5fc"],
    miku: ["#b1d5e0", "#9ad8d7", "#d6a0cd", "#81b5cf"],
    frieren: ["#e2dfd3", "#c4d9d2", "#c9babd", "#bfd1de"],
    darkfantasy: ["#b7b295", "#d5bb92", "#d0a478", "#aeb4b6"]
}

function scatter(to, kind, color, count, motion) {
    for (let i = 0; i < count; ++i) {
        const depth = sample(i, to.length + 3)
        to.push({
            kind: typeof kind === "string" ? kind : kind(i),
            color, x: sample(i, 11), y: motion.top + sample(i, 12) * motion.range,
            dx: motion.dx * (.55 + depth), dy: motion.dy * (.58 + depth),
            drift: motion.drift, size: motion.size * (.64 + depth * .62),
            alpha: motion.alpha * (.68 + depth * .32),
            seed: sample(i, 6), pulse: motion.pulse, aspect: motion.aspect,
            glyph: "·:<>/\\+=*"[i % 9]
        })
    }
}

function elements(design, phase) {
    const color = colors[design]?.[phase]
    if (!color)
        return []
    const output = []
    const dark = phase === 3
    function add(kind, count, dx, dy, size, alpha, options = {}) {
        scatter(output, kind, options.color || color, count, {
            dx, dy, size, alpha, top: options.top ?? 0, range: options.range ?? 1,
            drift: options.drift ?? .013, pulse: options.pulse ?? 0, aspect: options.aspect ?? 1
        })
    }
    function mist(opacity) {
        add("mist", 4, .006, .001, 310, opacity, {top: .69, range: .17, aspect: .13})
    }

    switch (design) {
    case "forest":
        if (phase !== 1)
            mist(.12)
        add(i => i % 7 === 0 ? "spark" : "snow", dark ? 19 : 29, .022, .017, 8, .57)
        break
    case "tide":
        add("ring", 10, .003, 0, 38, .36, {top: .57, range: .42, pulse: .095, aspect: .33})
        add("snow", dark ? 10 : 16, .002, -.027, 6, .44, {drift: .027})
        break
    case "oasis":
        add(dark ? "pixelLight" : "petal", dark ? 15 : 30, .024, dark ? -.013 : .038,
            dark ? 8 : 10, .59, {drift: .061, pulse: dark ? .3 : 0})
        break
    case "fuji":
        mist(.14)
        add(dark ? "starTrail" : "bird", dark ? 3 : 5, dark ? .011 : .027, 0, 16, .50,
            {top: .11, range: .35, pulse: .035})
        break
    case "night":
        add("rain", phase === 1 ? 14 : 32, -.047, .29, 21, .37, {drift: 0})
        if (phase >= 2)
            add("headlights", 2, .059, -.004, 25, .48, {top: .82, range: .08, color: "#e5ba85", pulse: .035})
        break
    case "glass":
        mist(dark ? .10 : .14)
        add("spark", dark ? 26 : 12, 0, 0, 6, .43, {top: .03, range: .54, drift: 0, pulse: .14})
        break
    case "ascii":
        add("letter", 39, 0, -.024, 11, .43, {drift: 0, pulse: .07})
        break
    case "yuno":
        mist(.10)
        add("drop", 17, -.001, .073, 21, .42, {drift: .004, pulse: .11})
        break
    case "drow":
        add("ice", dark ? 22 : 15, .076, -.023, 19, .45,
            {top: .19, range: .75, drift: .008, pulse: .14})
        add("mist", 3, .021, -.003, 330, .10, {top: .68, range: .22, aspect: .13})
        break
    case "miku":
        add("signal", 9, .034, 0, 21, .29, {top: .04, range: .12, pulse: .075, aspect: .25})
        add("signal", 7, -.023, 0, 15, .31, {top: .86, range: .10, pulse: .13, aspect: .25})
        break
    case "frieren":
        add("spark", dark ? 14 : 6, .007, -.008, 6, .29, {top: .04, range: .54, pulse: .09})
        if (phase !== 1)
            mist(.07)
        break
    case "darkfantasy":
        mist(.09)
        add(dark ? "spark" : "petal", 8, .013, -.023, 7, .27,
            {top: .54, range: .39, drift: .038, pulse: .11})
        break
    }
    return output
}

function path(ctx, points) {
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    for (let index = 2; index < points.length; index += 2)
        ctx.lineTo(points[index], points[index + 1])
    ctx.stroke()
}

function round(ctx, x, y, radius) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
}

function paint(ctx, motif) {
    ctx.clearRect(0, 0, 32, 32)
    ctx.strokeStyle = ctx.fillStyle = motif.color
    ctx.lineWidth = 2
    ctx.lineCap = "round"
    switch (motif.kind) {
    case "snow":
        round(ctx, 16, 16, 8)
        break
    case "spark":
        path(ctx, [3,16,29,16])
        path(ctx, [16,3,16,29])
        path(ctx, [7,7,25,25])
        path(ctx, [25,7,7,25])
        break
    case "ring":
        ctx.beginPath()
        ctx.arc(16, 16, 13, .11, 5.84)
        ctx.stroke()
        break
    case "pixelLight":
        ctx.fillRect(12, 5, 8, 24)
        ctx.fillRect(4, 13, 24, 8)
        break
    case "signal":
        ctx.fillRect(2, 13, 17, 4)
        ctx.fillRect(22, 13, 8, 4)
        ctx.fillRect(9, 20, 7, 3)
        break
    case "petal":
        ctx.fillRect(3, 14, 17, 9)
        ctx.fillRect(12, 5, 17, 9)
        ctx.fillStyle = "#f3dbe0"
        ctx.fillRect(12, 5, 8, 8)
        break
    case "starTrail":
        path(ctx, [4,24,29,8])
        round(ctx, 27, 8, 3.2)
        break
    case "bird":
        ctx.beginPath()
        ctx.moveTo(2, 12)
        ctx.quadraticCurveTo(9,8,16,17)
        ctx.quadraticCurveTo(25,6,30,11)
        ctx.stroke()
        break
    case "ice":
        ctx.beginPath()
        ctx.moveTo(2, 22); ctx.lineTo(27, 8); ctx.lineTo(29, 10); ctx.lineTo(13, 20)
        ctx.closePath(); ctx.fill()
        break
    case "rain":
        path(ctx, [12,28,21,3])
        break
    case "headlights":
        round(ctx, 10, 14, 3.7)
        round(ctx, 22, 14, 3.7)
        ctx.globalAlpha = .3
        path(ctx, [3,20,29,20])
        ctx.globalAlpha = 1
        break
    case "letter":
        ctx.font = "25px monospace"
        ctx.fillText(motif.glyph, 7, 24)
        break
    case "drop":
        ctx.beginPath()
        ctx.moveTo(20, 2)
        ctx.quadraticCurveTo(14,11,15,24)
        ctx.stroke()
        round(ctx, 15, 25, 2.4)
        break
    case "mist": {
        const haze = ctx.createRadialGradient(16,16,1,16,16,15)
        haze.addColorStop(0, motif.color)
        haze.addColorStop(.46, motif.color)
        haze.addColorStop(1, "transparent")
        ctx.fillStyle = haze
        ctx.fillRect(0, 0, 32, 32)
        break
    }
    }
}
