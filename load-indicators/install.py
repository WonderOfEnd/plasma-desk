"""Build opt-in, load-aware variants from the user's installed KDE and PlainTop versions."""
import argparse
import json
import os
from pathlib import Path
import shutil
import tempfile
from xml.etree import ElementTree

SOURCE = Path(__file__).resolve().parent
DATA = Path(os.environ.get('XDG_DATA_HOME') or Path.home()/'.local/share')
SEARCH = [DATA, *map(Path, (os.environ.get('XDG_DATA_DIRS') or '/usr/local/share:/usr/share').split(':'))]
FACES = ['piechart', 'linechart', 'textonly', 'horizontalbars', 'colorgrid', 'barchart']


def install(base, original, variant, filename, base_qml, wrapper, uninstall):
    target = DATA / base / variant
    if uninstall:
        if target.is_dir():
            shutil.rmtree(target)
        return
    source = next((root/base/original for root in SEARCH if (root/base/original/'metadata.json').is_file()), None)
    if not source:
        print(f'Optional component unavailable: {original}')
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as stage:
        package = Path(stage)/variant
        shutil.copytree(source, package)
        meta = package/'metadata.json'
        info = json.loads(meta.read_text())
        plugin = info['KPlugin']
        for key, value in list(plugin.items()):
            if key == 'Name' or key.startswith('Name['):
                plugin[key] = value + ' · Desk'
        plugin['Id'] = variant
        meta.write_text(json.dumps(info, ensure_ascii=False, indent=2)+'\n')
        ui = package/'contents/ui'
        if original == 'org.s1dd1.plaintop':
            # Plasma resolves attached properties from the applet entry point itself.
            # Keep that root intact and attach the diagnostic layer to its desktop view.
            source_qml = (ui/filename).read_text()
            marker = '        MonitorView {'
            if source_qml.count(marker) != 1:
                raise ValueError('Unsupported PlainTop desktop representation')
            (ui/filename).write_text(source_qml.replace(marker, """        GpuOverlay {
            anchors.fill: parent
            surface: root.cfg.deskSurface
            sensorId: monitorData.gpus.length ? "gpu/" + monitorData.gpus[0] + "/usage" : ""
        }

""" + marker))
            shutil.copyfile(SOURCE/wrapper, ui/wrapper)
        else:
            (ui/filename).rename(ui/base_qml)
            shutil.copyfile(SOURCE/wrapper, ui/filename)
        for name in ['LoadBadge.qml', 'Pressure.js']:
            shutil.copyfile(SOURCE/name, ui/name)
        if original == 'org.s1dd1.plaintop':
            config = package/'contents/config/main.xml'
            text = config.read_text()
            mark = '<group name="General">'
            if text.count(mark) != 1:
                raise ValueError('Unsupported PlainTop configuration')
            text = text.replace(mark, mark + '''
    <entry name="deskSurface" type="String"><default></default></entry>
''')
            ElementTree.fromstring(text)
            config.write_text(text)
        previous = Path(stage)/'previous'
        if target.exists():
            target.rename(previous)
        try:
            package.rename(target)
        except BaseException:
            if previous.exists():
                previous.rename(target)
            raise


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--uninstall', action='store_true')
    remove = parser.parse_args().uninstall
    for face in FACES:
        install('ksysguard/sensorfaces', 'org.kde.ksysguard.'+face, 'local.desk.load.'+face,
                'FullRepresentation.qml', 'StockFace.qml', 'FullRepresentation.qml', remove)
    install('plasma/plasmoids', 'org.s1dd1.plaintop', 'local.desk.gpumonitor',
            'main.qml', None, 'GpuOverlay.qml', remove)
