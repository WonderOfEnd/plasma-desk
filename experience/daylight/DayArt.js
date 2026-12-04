.pragma library

// Shadow color and opacity, then the light color and strength, in local time order.
const palettes = {
    forest: [["#211e36", .12, "#ffd5c1", .38], ["#30415a", .06, "#e1f4ff", .32],
             ["#372742", .24, "#ffc580", .44], ["#061324", .39, "#a2daf0", .23]],
    tide:   [["#135071", .14, "#fff0ce", .38], ["#125274", .08, "#b9fbff", .36],
             ["#332d72", .25, "#dabaff", .39], ["#061739", .41, "#72d3ef", .24]],
    oasis:  [["#47324d", .15, "#ffdaac", .35], ["#365a43", .08, "#e8ffc5", .29],
             ["#592b51", .28, "#ffc3ac", .42], ["#19172e", .48, "#ffcc69", .25]],
    fuji:   [["#623465", .13, "#ffc094", .48], ["#284e72", .10, "#e0f3ff", .43],
             ["#452b77", .20, "#ec8bb8", .45], ["#15122e", .35, "#c2aaff", .28]],
    night:  [["#493647", .12, "#eeb7a2", .46], ["#243b4c", .14, "#dce8f4", .49],
             ["#22273d", .25, "#e9aa81", .35], ["#081324", .42, "#82acd8", .24]],
    glass:  [["#36313c", .14, "#e6dae6", .36], ["#31383e", .07, "#eef4f7", .48],
             ["#383440", .22, "#cead9b", .36], ["#070b13", .42, "#879fb6", .21]],
    ascii:  [["#1c1e34", .14, "#d2b7e9", .30], ["#162d42", .15, "#d4e7fd", .33],
             ["#35234d", .26, "#e3a9d2", .31], ["#0b1023", .44, "#999edf", .23]],
    yuno:   [["#313545", .12, "#ded6df", .38], ["#334e60", .08, "#e2edf1", .35],
             ["#443447", .21, "#e7b6c0", .34], ["#0b162e", .40, "#9ab5d9", .22]],
    drow:   [["#1a2c46", .09, "#c8ddfd", .30], ["#172736", .06, "#d9efff", .27],
             ["#2f2651", .14, "#aaa7eb", .31], ["#07131f", .23, "#77b7ff", .25]],
    miku:   [["#263348", .08, "#c1d9e8", .20], ["#162b36", .05, "#a4e7e1", .15],
             ["#332335", .10, "#d9a1ca", .23], ["#0d1124", .17, "#7dbece", .13]],
    frieren:[["#31393a", .055, "#dcd5c9", .18], ["#283d3b", .035, "#dbe9df", .13],
             ["#3b3442", .105, "#d6b8bf", .15], ["#182532", .20, "#a0c1ce", .13]],
    darkfantasy: [["#2b2b21", .06, "#d4c195", .16], ["#342c20", .035, "#e0c3a2", .11],
                  ["#3c2921", .12, "#d4a47f", .18], ["#141c22", .21, "#a2b7c3", .13]]
}

function periodAt(date) {
    const hour = date.getHours()
    if (hour < 6 || hour >= 22) return 3
    if (hour < 10) return 0
    if (hour < 17) return 1
    return 2
}

function alpha(color, opacity) {
    return "rgba(" + parseInt(color.slice(1, 3), 16) + "," + parseInt(color.slice(3, 5), 16)
           + "," + parseInt(color.slice(5, 7), 16) + "," + Math.max(0, Math.min(1, opacity)) + ")"
}

function glow(ctx, x, y, rx, ry, color, strength) {
    strength *= .56
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, alpha(color, strength))
    gradient.addColorStop(.38, alpha(color, strength * .57))
    gradient.addColorStop(1, alpha(color, 0))
    ctx.fillStyle = gradient
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
}

function stripe(ctx, width, y, spread, color, strength, angle) {
    strength *= .56
    ctx.save()
    ctx.translate(width * .5, y)
    ctx.rotate(angle)
    const tint = ctx.createLinearGradient(0, -spread, 0, spread)
    tint.addColorStop(0, alpha(color, 0))
    tint.addColorStop(.53, alpha(color, strength))
    tint.addColorStop(1, alpha(color, 0))
    ctx.fillStyle = tint
    ctx.fillRect(-width, -spread, width * 2, spread * 2)
    ctx.restore()
}

function stars(ctx, width, height, position, color, count) {
    for (let i = 0; i < count; ++i) {
        const x = width * (((i * 319 + 103) % 967) / 967)
        const y = height * (position + (((i * 573 + 121) % 971) / 971) * .32)
        const size = i % 9 === 0 ? 1.65 : .7
        ctx.fillStyle = alpha(color, .12 + (i % 5) * .105)
        ctx.beginPath()
        ctx.arc(x, y, size, 0, Math.PI * 2)
        ctx.fill()
        if (i % 11 === 0)
            glow(ctx, x, y, 7, 7, color, .28)
    }
}

function forest(ctx, width, height, period, color) {
    const x = [.19, .46, .83, .78][period] * width
    const y = [.64, .29, .72, .76][period] * height
    glow(ctx, x, y, width * .51, height * .32, color, period === 3 ? .31 : .25)
    stripe(ctx, width, height * .83, height * .14, color, period === 2 ? .27 : .16, -.09)
    if (period === 2 || period === 3) {
        for (let i = 0; i < 7; ++i) {
            const x = width * (.27 + i * .085)
            const y = height * (.84 - Math.sin(i * .49) * .083)
            glow(ctx, x, y, width * .055, height * .039, period === 2 ? "#ffc481" : "#acd6ea", .16)
        }
    }
}

function waters(ctx, width, height, period, color) {
    const x = [.23, .42, .78, .87][period] * width
    for (let i = 0; i < 11; ++i) {
        const drift = ((i * 43) % 19 - 9) * width * .014
        const reach = 1 + i * .079
        glow(ctx, x + drift, height * (.60 + i * .035), width * .074 * reach, height * .030 * reach,
             color, period === 3 ? .17 : .21)
    }
    stripe(ctx, width, height * .77, height * .11, color, .16, -.10)
}

function fuji(ctx, width, height, period, color) {
    const x = [.15, .55, .81, .78][period] * width
    const y = [.52, .14, .45, .16][period] * height
    glow(ctx, x, y, width * .32, height * .39, color, period === 1 ? .33 : .36)
    glow(ctx, x, height * .83, width * .22, height * .20, color, .28)
    stripe(ctx, width, height * .70, height * .081, color, .20, 0)
    if (period === 3) {
        stars(ctx, width, height, .025, color, 29)
        glow(ctx, x, y, height * .10, height * .10, color, .40)
        ctx.fillStyle = alpha("#ebe1ff", .81)
        ctx.beginPath()
        ctx.arc(x, y, height * .016, 0, Math.PI * 2)
        ctx.fill()
    }
}

function oasis(ctx, width, height, period, color) {
    if (period === 0 || period === 1)
        stripe(ctx, width, height * .62, height * .15, color, .24, -.25)
    for (let i = 0; i < 10; ++i) {
        const x = width * (.07 + i * .093)
        const y = height * (.28 + ((37 * i + 13) % 43) / 100)
        const intensity = (period === 3 || period === 2 ? .40 : .17) * (i % 3 === 0 ? .7 : 1)
        glow(ctx, x, y, width * .085, height * .13, color, intensity)
        if (period < 2)
            continue
        const cube = Math.max(2, Math.round(height * .009))
        ctx.fillStyle = alpha(color, intensity * .9)
        ctx.fillRect(x - cube / 2, y - cube / 2, cube, cube)
        ctx.fillStyle = alpha(color, intensity * .36)
        ctx.fillRect(x - 1.5 * cube, y + cube, cube, cube)
    }
}

function apartment(ctx, width, height, period, color) {
    if (period < 2) {
        stripe(ctx, width, height * .35, height * .32, color, .27, -.12)
        return
    }
    const glowColor = period === 2 ? "#ffd09a" : "#f1be79"
    const size = Math.min(width, height)
    for (let i = 0; i < 30; ++i) {
        if ((i * 117 + 31) % 73 > (period === 2 ? 31 : 23))
            continue
        const col = i % 5, row = Math.floor(i / 5)
        const x = width * (.627 + col * .065)
        const y = height * (.38 + row * .091 - col * .018)
        glow(ctx, x, y, size * .028, size * .024, glowColor, .34)
        ctx.fillStyle = alpha(glowColor, period === 2 ? .36 : .25)
        ctx.fillRect(x - size * .007, y - size * .0035, size * .014, size * .007)
    }
    glow(ctx, width * .70, height * .90, width * .30, height * .17, glowColor, .17)
}

function glass(ctx, width, height, period, color) {
    stripe(ctx, width, height * [.46,.33,.79,.66][period], height * .13, color, .28, -.24)
    if (period === 3)
        stars(ctx, width, height, .035, color, 18)
}

function crystal(ctx, width, height, period, color) {
    const point = [.19,.33,.70,.78][period] * width
    glow(ctx, point, height * .45, width * .38, height * .60, color, .31)
    stripe(ctx, width, height * [.29,.50,.70,.80][period], height * .058, color, .15, -.20)
    const size = height * .14
    ctx.lineWidth = Math.max(1, size * .011)
    ctx.strokeStyle = alpha(color, period === 3 ? .23 : .28)
    ctx.beginPath()
    ctx.moveTo(point, height * .42 - size)
    ctx.lineTo(point + size * .51, height * .42)
    ctx.lineTo(point, height * .42 + size)
    ctx.lineTo(point - size * .51, height * .42)
    ctx.closePath()
    ctx.stroke()
    stars(ctx, width, height, .20, color, 17)
}

function yuno(ctx, width, height, period, color) {
    stripe(ctx, width, height * [.56,.38,.61,.77][period], height * .125, color, .22, -.04)
    glow(ctx, width * .21, height * .59, width * .45, height * .28, color, .21)
    if (period === 3)
        waters(ctx, width, height, period, color)
}

function drow(ctx, width, height, period, color) {
    const level = [.37,.29,.43,.53][period]
    glow(ctx, width * .81, height * level, width * .54, height * .38, color, .17)
    for (let i = 0; i < 3; i++)
        stripe(ctx, width, height * (level + .12 * i), height * (.025 + .011 * i),
               color, .085, -.16 + .017 * i)
    if (period === 3)
        stars(ctx, width, height, .17, color, 12)
}

function miku(ctx, width, height, period, color) {
    const level = [.11, .13, .87, .92][period]
    glow(ctx, width * .92, height * level, width * .30, height * .32, color, .17)
    stripe(ctx, width, height * level, height * .027, color, .12, 0)
    stripe(ctx, width, height * (level + .044), height * .005, color, .08, 0)
}

function frieren(ctx, width, height, period, color) {
    const level = [.28, .44, .68, .15][period]
    stripe(ctx, width, height * level, height * .08, color, .13, -.09)
    if (period === 3)
        stars(ctx, width, height, .14, color, 9)
}

function darkfantasy(ctx, width, height, period, color) {
    glow(ctx, width * .30, height * .63, width * .61, height * .39, color, .10)
    if (period !== 1)
        stripe(ctx, width, height * [.27,.26,.61,.77][period], height * .16, color, .12, .24)
}

const accents = {forest, tide: waters, oasis, fuji, night: apartment, glass, ascii: crystal,
                 yuno, drow, miku, frieren, darkfantasy}

function paint(ctx, width, height, design, period) {
    ctx.clearRect(0, 0, width, height)
    const tuning = palettes[design]
    if (!tuning || !tuning[period])
        return
    const [shadow, strength, color, light] = tuning[period]
    const positions = [[.17,.30],[.53,.08],[.85,.54],[.76,.18]]
    const [x,y] = positions[period]
    const shade = ctx.createLinearGradient(0, 0, 0, height)
    shade.addColorStop(0, alpha(shadow, strength))
    shade.addColorStop(.59, alpha(shadow, strength * .49))
    shade.addColorStop(1, alpha(shadow, strength * 1.05))
    ctx.fillStyle = shade
    ctx.fillRect(0,0,width,height)
    glow(ctx, width * x, height * y, width * .74, height * .89, color, light)
    accents[design](ctx, width, height, period, color)
}
