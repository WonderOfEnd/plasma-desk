#!/usr/bin/python3
"""One durable, ordered launcher list for every saved bottom task panel."""
from __future__ import annotations
import argparse
import contextlib
import fcntl
import json
import logging
import os
from pathlib import Path
import re
import signal
import tempfile

HOME=Path.home()
ROOT=Path(os.environ.get('XDG_DATA_HOME') or HOME/'.local/share')/'desk-themes'
CONFIG=Path(os.environ.get('XDG_CONFIG_HOME') or HOME/'.config')
RC='plasma-org.kde.plasma.desktop-appletsrc'
MASTER='.panel-launchers.json'
PLUGINS={'org.kde.plasma.icontasks','org.kde.plasma.taskmanager'}
log=logging.getLogger('desk-panel-sync')
_qt_app=None
_interface=None


def validate(values):
    if not isinstance(values,list) or len(values)>256 or not all(
        isinstance(v,str) and v and len(v)<=4096 and '\n' not in v and '\r' not in v and '\x00' not in v for v in values):
        raise ValueError('Invalid shared panel launchers')
    return list(values)


def atomic_text(path,text):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    fd,temp=tempfile.mkstemp(prefix='.'+path.name+'.',dir=path.parent)
    try:
        if path.exists():os.fchmod(fd,path.stat().st_mode&0o777)
        with os.fdopen(fd,'w') as stream:
            stream.write(text);stream.flush();os.fsync(stream.fileno())
        os.replace(temp,path)
    finally:
        if os.path.exists(temp):os.unlink(temp)


def load(root=ROOT):
    path=Path(root)/MASTER
    if not path.exists():return None
    return validate(json.loads(path.read_text())['launchers'])


def encode(values):
    return ','.join(v.replace('\\','\\\\').replace(',','\\,') for v in validate(values))


def decode(text):
    if not text:return []
    values=[];part=[];escaped=False
    for char in text:
        if escaped:part.append(char);escaped=False
        elif char=='\\':escaped=True
        elif char==',':values.append(''.join(part));part=[]
        else:part.append(char)
    if escaped:part.append('\\')
    values.append(''.join(part))
    return validate(values)


def groups(text):
    result={};current=''
    for line in text.splitlines():
        if line.startswith('[') and line.endswith(']'):
            current=line[1:-1];result.setdefault(current,{})
        elif '=' in line and not line.lstrip().startswith(('#',';')):
            key,value=line.split('=',1);result.setdefault(current,{})[key]=value
    return result


def targets(text):
    data=groups(text)
    panels={name for name,keys in data.items() if re.fullmatch(r'Containments\]\[\d+',name)
            and keys.get('plugin')=='org.kde.panel'}
    task_panels={name.split('][Applets][',1)[0] for name,keys in data.items()
                 if keys.get('plugin') in PLUGINS and '][Applets][' in name
                 and name.split('][Applets][',1)[0] in panels}
    # ASCII Crystal places its taskbar at the top. Use that counterpart when
    # a theme has no bottom taskbar, preserving its position and appearance.
    panels={name for name in task_panels if data[name].get('location')=='4'} or task_panels
    return {name+'][Configuration][General' for name,keys in data.items()
            if keys.get('plugin') in PLUGINS and '][Applets][' in name
            and name.split('][Applets][',1)[0] in panels}


def overlay(text,values):
    """Change launcher keys only; preserve every other byte of the theme."""
    wanted=targets(text)
    if not wanted:return text
    value=encode(values);out=[];current='';seen=set();written=False
    newline='\r\n' if '\r\n' in text else '\n'
    def finish():
        if current in wanted and not written:
            if out and not out[-1].endswith(('\n','\r')):out[-1]+=newline
            out.append('launchers='+value+newline)
    for line in text.splitlines(keepends=True):
        bare=line.rstrip('\r\n')
        if bare.startswith('[') and bare.endswith(']'):
            finish();current=bare[1:-1];written=False
            if current in wanted:seen.add(current)
        if current in wanted and re.match(r'^launchers(?:\[\$[^]]*\])?=',bare):
            if not written:
                ending=line[len(bare):]
                out.append('launchers='+value+ending);written=True
        else:out.append(line)
    finish()
    for name in sorted(wanted-seen):
        if out and not out[-1].endswith(('\n','\r')):out[-1]+=newline
        out.extend([newline+'['+name+']'+newline,'launchers='+value+newline])
    return ''.join(out)


def defaults(text,root=ROOT):
    values=load(root)
    return text if values is None else overlay(text,values)


def save(values,root=ROOT):
    root=Path(root);values=validate(values)
    payload={'version':1,'launchers':values}
    if load(root)!=values:atomic_text(root/MASTER,json.dumps(payload,ensure_ascii=False,indent=2)+'\n')
    # Update existing snapshots too; new ones are covered by desk.snapshot/write_back.
    for path in sorted(root.glob('*/config/'+RC)):
        if path.parents[1].name.startswith('.'):continue
        old=path.read_text();new=overlay(old,values)
        if new!=old:atomic_text(path,new)
    return values


def plasma_script(script):
    global _qt_app,_interface
    from PySide6.QtCore import QCoreApplication
    from PySide6.QtDBus import QDBusConnection,QDBusInterface,QDBusMessage
    _qt_app=QCoreApplication.instance() or QCoreApplication([])
    if _interface is None or not _interface.isValid():
        _interface=QDBusInterface('org.kde.plasmashell','/PlasmaShell','org.kde.PlasmaShell',QDBusConnection.sessionBus())
        _interface.setTimeout(2000)
    if not _interface.isValid():raise RuntimeError('Plasma is not available')
    result=_interface.call('evaluateScript',script)
    if result.type()==QDBusMessage.ErrorMessage:raise RuntimeError(result.errorMessage())
    return json.loads(str(result.arguments()[0]).strip())


def runtime(values=None,expected=None):
    desired='null' if values is None else json.dumps(validate(values))
    expected=json.dumps(expected or {})
    return plasma_script('''
var desired=DESIRED,expected=EXPECTED,result=[],skipped=[];
var all=panels(),hasBottom=false;
for(var a=0;a<all.length;a++){
 if(String(all[a].location)!=="bottom")continue;
 var scan=all[a].widgets();
 for(var b=0;b<scan.length;b++)if(scan[b].type==="org.kde.plasma.icontasks"||scan[b].type==="org.kde.plasma.taskmanager")hasBottom=true;
}
for(var i=0;i<all.length;i++){
 var panel=all[i];if(hasBottom&&String(panel.location)!=="bottom")continue;
 var items=panel.widgets();
 for(var j=0;j<items.length;j++){
  var w=items[j];if(w.type!=="org.kde.plasma.icontasks"&&w.type!=="org.kde.plasma.taskmanager")continue;
  w.currentConfigGroup=["General"];
  var before=w.readConfig("launchers",[]),key=String(w.id);
  if(desired!==null&&JSON.stringify(before)!==JSON.stringify(desired)){
   if(Object.prototype.hasOwnProperty.call(expected,key)&&JSON.stringify(before)!==JSON.stringify(expected[key]))skipped.push(key);
   else{w.writeConfig("launchers",desired);w.reloadConfig();}
  }
  result.push({id:key,panel:panel.id,screen:panel.screen,launchers:w.readConfig("launchers",[])});
 }
}
print(JSON.stringify({panels:result,skipped:skipped}));
'''.replace('DESIRED',desired).replace('EXPECTED',expected))


def row_map(rows):
    return {str(row['id']):validate(row['launchers']) for row in rows}


def changed_value(previous,rows):
    changed=[row for row in rows if str(row['id']) in previous
             and row['launchers']!=previous[str(row['id'])]]
    return validate(changed[-1]['launchers']) if changed else None


def capture(root=ROOT):
    """Called by desk before shell shutdown, including changes not flushed to disk."""
    existing=load(root)
    try:rows=runtime()['panels']
    except (ImportError, RuntimeError):return existing
    if not rows:return existing
    differing=[row for row in rows if row['launchers']!=existing]
    selected=(differing or rows)[0]['launchers']
    save(selected,root)
    runtime(selected,row_map(rows))
    return selected


@contextlib.contextmanager
def lock(root=ROOT,blocking=True):
    path=Path(root)/'.lock';path.parent.mkdir(parents=True,exist_ok=True)
    with path.open('a') as stream:
        try:fcntl.flock(stream,fcntl.LOCK_EX|(0 if blocking else fcntl.LOCK_NB))
        except BlockingIOError:yield False;return
        yield True


def watch(root=ROOT):
    from PySide6.QtCore import QCoreApplication,QTimer
    from PySide6.QtDBus import QDBusConnection,QDBusServiceWatcher
    app=QCoreApplication.instance() or QCoreApplication([])
    previous={};last_theme=None;reset=True;failures=0
    def owner_changed(*_):
        nonlocal reset
        reset=True
    owner=QDBusServiceWatcher('org.kde.plasmashell',QDBusConnection.sessionBus(),QDBusServiceWatcher.WatchForOwnerChange)
    owner.serviceOwnerChanged.connect(owner_changed)
    def tick():
        nonlocal previous,last_theme,reset,failures
        try:
            with lock(root,blocking=False) as acquired:
                if not acquired:return
                theme=(Path(root)/'.current').read_text().strip() if (Path(root)/'.current').exists() else ''
                rows=runtime()['panels']
                if not rows:return
                master=load(root)
                if master is None:master=save(rows[0]['launchers'],root)
                if reset or theme!=last_theme:
                    # Recreated panels must inherit the global list, not reset it.
                    result=runtime(master);previous=row_map(result['panels'])
                    reset=False;last_theme=theme
                else:
                    changed=changed_value(previous,rows)
                    if changed is not None:
                        master=save(changed,root)
                        log.info('Saved %d pinned applications',len(master))
                    if changed is not None or any(row['launchers']!=master for row in rows):
                        result=runtime(master,row_map(rows));new=row_map(result['panels'])
                        for key in result['skipped']:
                            if key in previous:new[key]=previous[key]
                        previous=new
                    else:previous=row_map(rows)
                failures=0
        except (OSError,ValueError,KeyError,RuntimeError) as error:
            failures+=1
            if failures in (1,30):log.warning('Waiting for panel: %s',error)
    timer=QTimer();timer.timeout.connect(tick);timer.start(750)
    signal.signal(signal.SIGTERM,lambda *_:app.quit())
    signal.signal(signal.SIGINT,lambda *_:app.quit())
    QTimer.singleShot(0,tick)
    return app.exec()


def main():
    parser=argparse.ArgumentParser();parser.add_argument('command',choices=['watch','capture','status','apply'])
    parser.add_argument('--root',type=Path,default=ROOT);args=parser.parse_args()
    logging.basicConfig(level=logging.INFO,format='%(asctime)s %(levelname)s %(message)s')
    if args.command=='watch':return watch(args.root)
    if args.command=='status':print(json.dumps({'shared':load(args.root),'live':runtime()},ensure_ascii=False));return 0
    with lock(args.root):
        values=capture(args.root) if args.command=='capture' else load(args.root)
        if args.command=='apply' and values is not None:runtime(values);save(values,args.root)
    return 0


if __name__=='__main__':raise SystemExit(main())
