.pragma library

// All screens in a greeter share the confirmed action, just like its controls.
var screens = []
var accepted = false
var pendingAction = ""

function attach(scene) {
    screens.push(scene)
    if (accepted)
        scene.play()
}

function detach(scene) {
    const index = screens.indexOf(scene)
    if (index >= 0)
        screens.splice(index, 1)
    if (screens.length === 0) {
        accepted = false
        pendingAction = ""
    }
}

function start(action) {
    if (accepted)
        return
    accepted = true
    pendingAction = action
    for (const scene of screens)
        scene.play()
}

function complete(host) {
    if (!pendingAction)
        return
    const action = pendingAction
    pendingAction = ""
    host.holdBlack(action)
}
