.pragma library

function initial() {
    return { level: 0, candidate: 0, since: 0, last: 0 }
}

// Eight continuous seconds above a threshold. A lower release threshold and a
// five-second recovery interval keep readings near the boundary from flickering.
function sample(state, percent, now, warning, critical) {
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) return initial()
    if (now < state.last || now - state.last > 3500) state = initial()
    let target = 0
    if (percent >= critical || (state.level === 2 && percent >= critical - 4)) target = 2
    else if (percent >= warning || (state.level >= 1 && percent >= warning - 4)) target = 1
    const since = target === state.candidate ? state.since : now
    const delay = target < state.level ? 5000 : 8000
    const level = now - since >= delay ? target : state.level
    return { level: level, candidate: target, since: since, last: now }
}
