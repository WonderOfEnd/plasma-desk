import importlib.util
from importlib.machinery import SourceFileLoader
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

BASE=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('pins',BASE/'pins.py');pins=importlib.util.module_from_spec(spec);spec.loader.exec_module(pins)
spec=importlib.util.spec_from_loader('desk',SourceFileLoader('desk',str(BASE.parent/'desk')));desk=importlib.util.module_from_spec(spec);spec.loader.exec_module(desk);desk._panel_module=pins


def panel(number=1,location=4,plugin='org.kde.plasma.icontasks',general='launchers=old\niconSpacing=1\n'):
    return f'[Containments][{number}]\nplugin=org.kde.panel\nlocation={location}\n\n[Containments][{number}][Applets][3]\nplugin={plugin}\n\n[Containments][{number}][Applets][3][Configuration][General]\n'+general

class PinTests(unittest.TestCase):
    def test_only_bottom_task_launchers_change(self):
        before=panel()+panel(2,3)+panel(3,4,'org.kde.plasma.kickoff')+panel(4,4,'org.kde.plasma.taskmanager')
        after=pins.overlay(before,['applications:new.desktop','file:///a,b'])
        self.assertEqual(after,before.replace('launchers=old','launchers=applications:new.desktop,file:///a\\,b',1).rsplit('launchers=old',1)[0]+'launchers=applications:new.desktop,file:///a\\,b'+before.rsplit('launchers=old',1)[1])
        self.assertEqual(pins.overlay(after,['applications:new.desktop','file:///a,b']),after)

    def test_empty_list_missing_key_and_missing_general(self):
        for before in [panel(general='foo=bar\n'),panel(general='').rsplit('[Containments]',1)[0],panel().rstrip('\n')]:
            after=pins.overlay(before,[])
            for target in pins.targets(before):self.assertEqual(pins.groups(after)[target]['launchers'],'')
            self.assertEqual(pins.overlay(after,[]),after)

    def test_crlf_and_escaping(self):
        before=panel().replace('\n','\r\n')
        values=['a,b','a\\b','a','a']
        after=pins.overlay(before,values)
        self.assertEqual(after,before.replace('launchers=old','launchers='+pins.encode(values)))
        self.assertEqual(pins.decode(pins.encode(values)),values)
        self.assertEqual(pins.decode(pins.encode([])),[])

    def test_global_existing_and_future_themes(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);rc=root/'Old'/'config'/pins.RC;rc.parent.mkdir(parents=True);rc.write_text(panel())
            hidden=root/'.backups'/'config'/pins.RC;hidden.parent.mkdir(parents=True);hidden.write_text(panel())
            pins.save([],root)
            self.assertEqual(pins.load(root),[])
            self.assertEqual(pins.groups(rc.read_text())['Containments][1][Applets][3][Configuration][General']['launchers'],'')
            self.assertEqual(hidden.read_text(),panel())
            self.assertIn('launchers=\n',pins.defaults(panel(),root))

    def test_detect_unpin_all_reorder_and_ignore_new_ids(self):
        self.assertEqual(pins.changed_value({'a':['a','b']},[{'id':'a','launchers':[]}]),[])
        self.assertEqual(pins.changed_value({'a':['a','b']},[{'id':'a','launchers':['b','a']}]),['b','a'])
        self.assertIsNone(pins.changed_value({'a':['a']},[{'id':'b','launchers':['old']}]))

    def test_capture_pending_edit_from_second_monitor(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);pins.save(['a','b'],root)
            rows=[{'id':'1','launchers':['a','b']},{'id':'2','launchers':['b']}]
            with patch.object(pins,'runtime',return_value={'panels':rows}) as runtime:
                self.assertEqual(pins.capture(root),['b']);self.assertEqual(pins.load(root),['b'])
                runtime.assert_called_with(['b'],{'1':['a','b'],'2':['b']})

    def test_old_snapshot_overridden_on_apply_and_new_snapshot(self):
        with tempfile.TemporaryDirectory() as directory:
            base=Path(directory);root=base/'themes';root.mkdir();config=base/'live';config.mkdir();old=root/'Old';(old/'config').mkdir(parents=True);(old/'config'/pins.RC).write_text(panel())
            pins.save(['a','b'],root)
            # A stale legacy snapshot must still receive the global list.
            (old/'config'/pins.RC).write_text(panel())
            with patch.multiple(desk,ROOT=root,CONFIG=config,SHARE=base/'share',TRAY_DEFAULTS=root/'.tray-defaults.json',ASSETS=root/'.assets',PLACED=root/'.placed'),patch.object(desk,'placed',return_value=[0]),patch.object(desk,'collect_assets'),patch.object(desk,'enabled_outputs',return_value=[]):
                desk.write_back(old)
                self.assertIn('launchers=a,b\n',(config/pins.RC).read_text())
                desk.snapshot(root/'Future',with_assets=False)
                self.assertIn('launchers=a,b\n',(root/'Future'/'config'/pins.RC).read_text())

if __name__=='__main__':unittest.main()
