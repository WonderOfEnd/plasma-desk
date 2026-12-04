// The popup remains Plasma's notification window, including actions and replies.
const arrivals = {
    glass:  [0, 0, .94, .94, 138],
    tide:   [0, 13, .96, .92, 235],
    oasis:  [64, 0, 1, 1, 180],
    fuji:   [-14, 10, .96, .98, 228],
    night:  [20, 0, 1, 1, 165],
    forest: [0, 29, .99, .78, 255],
    ascii:  [0, 0, 1, .68, 98],
    yuno:   [0, 3, 1, 1, 285],
    drow:   [26, -8, .97, .86, 206],
    miku:   [12, 0, .98, .71, 162],
    frieren:[-9, 17, .99, .98, 248],
    darkfantasy:[0, -21, .94, .84, 204],
};
effects.windowAdded.connect(w => {
    if (!(w.notification || w.criticalNotification) || effects.hasActiveFullScreenEffect)
        return;
    const [x, y, sx, sy, ms] = arrivals[effect.readConfig("Design", "glass")] || arrivals.glass;
    animate({
        window: w, duration: animationTime(ms), curve: QEasingCurve.OutCubic,
        animations: [
            {type: Effect.Translation, from: {value1: x, value2: y}, to: {value1: 0, value2: 0}},
            {type: Effect.Scale, from: {value1: sx, value2: sy}, to: {value1: 1, value2: 1}},
            {type: Effect.Opacity, from: .16, to: 1}
        ]
    });
});
