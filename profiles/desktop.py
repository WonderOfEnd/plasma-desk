"""Generate a styled copy of an existing Plasma desktop layout."""
import argparse
import json
import re
from pathlib import Path

WEATHER = 'local.desk.yandexweather'
CLOCK = 'local.desk.timepieces'
POWER = 'local.desk.session'
GPU = 'local.desk.gpumonitor'
DESIGNS = {'ASCII Crystal':'ascii','Furina':'furina','Mount Fuji':'fuji','Night of Russia':'night',
           'Ruby Eyes':'ruby','Sakura Oasis':'sakura','Winter Forest':'winter','Yuno':'yuno',
           'Drow Ranger':'drow','Miku Monitoring':'miku','Frieren':'frieren','Dark Fantasy':'darkfantasy'}
# left/right instrument bank, top plate, dial, weather, audio, session controls
POSITIONS = {
    'ascii':  ('left',(405,50),(1568,64),(1512,336),(1464,784),(1552,608)),
    'furina': ('right',(72,48),(144,168),(88,400),(40,612),(1600,816)),
    'fuji':   ('left',(1496,48),(1560,160),(1512,400),(1464,616),(64,816)),
    'night':  ('right',(68,72),(136,216),(80,504),(32,816),(1600,816)),
    'ruby':   ('left',(960,50),(1535,580),(1510,259),(428,578),(1510,925)),
    'sakura': ('right',(72,80),(144,222),(88,510),(40,816),(1600,816)),
    'winter': ('left',(1500,48),(1568,168),(1512,408),(1464,612),(64,816)),
    'yuno':   ('left',(1512,64),(1580,218),(1512,814),(1015,856),(64,816)),
    'drow':   ('right',(48,56),(102,194),(48,470),(40,798),(1616,830)),
}
MIKU_LAYOUT = {
    'time': (48,64,320,96), 'date': (48,176,320,80), 'dial': (96,288,224,224),
    'weather': (48,544,320,192), 'audio': (48,800,400,144),
    'cpu': (1536,64,336,144), 'ram': (1536,224,336,128), 'gpu': (1536,368,336,240),
    'actions': (1536,864,336,80),
}
FANTASY_LAYOUTS = {
    'frieren': {
        'time': (54,70,308,105), 'date': (54,184,308,84), 'dial': (114,294,188,188),
        'weather': (54,522,308,198), 'audio': (1476,802,386,144),
        'cpu': (1566,70,296,141), 'ram': (1566,229,296,115), 'gpu': (1566,363,296,226),
        'actions': (65,831,286,80),
    },
    'darkfantasy': {
        'time': (44,64,348,104), 'date': (44,180,348,82), 'dial': (1653,657,196,196),
        'weather': (44,447,344,211), 'audio': (44,780,406,156),
        'cpu': (1548,64,328,148), 'ram': (1548,230,328,128), 'gpu': (1548,376,328,241),
        'actions': (1595,882,281,84),
    },
}
# CPU and memory faces, main/accent/dim colors, audio shape, text gauge alphabet
STYLES = {
    'ascii': ('colorgrid','textonly','#b5b3cb','#cbc7e1','#9294ab','matrix','#','.','·'),
    'furina':('piechart','linechart','#97dbe9','#d3f4fa','#87b4ca','pearls','◆','·','─'),
    'fuji':  ('linechart','horizontalbars','#c4aeff','#ffaaca','#a28cbc','orbit','●','·','·'),
    'night': ('barchart','linechart','#ffbe68','#9fc7ee','#8d9fb9','windows','▰','·','┄'),
    'ruby':  ('horizontalbars','piechart','#ff728b','#ffced0','#c68f9f','facet','◆','◇','╱'),
    'sakura':('colorgrid','barchart','#ffb8c5','#d0ec9a','#c9a9a5','pixels','■','▫','▪'),
    'winter':('linechart','textonly','#92aaa6','#c1d1c9','#8d9e99','needle','┃','┊','─'),
    'yuno':  ('textonly','linechart','#c0dfdf','#efbfc9','#9daebf','water','━','─','·'),
    'drow':  ('horizontalbars','colorgrid','#81c9ff','#c6d9ff','#7a9ac5','icicles','▰','▱','╱'),
    'miku':  ('linechart','horizontalbars','#9cdee8','#e0a9d2','#8396b2','signal','━','·','·'),
    'frieren': ('linechart','textonly','#d2e0d9','#a8c8b7','#9babaa','silverline','━','·','·'),
    'darkfantasy': ('barchart','horizontalbars','#d2ae7d','#e4c8a4','#9d8b7b','bronze','▰','▱','─'),
}
# Layout, bars, radius, sweep, rotation, stroke, spacing, minimum, amplitude, blocks
AUDIO = {
    'matrix': (1,60,0,360,0,4,3,2,60,1), 'pearls':(0,72,143,280,40,3,2,4,36,0),
    'orbit':(0,76,152,220,70,2,3,3,32,0), 'windows':(1,46,0,360,0,5,4,3,70,1),
    'facet':(0,48,136,315,23,4,4,4,45,1), 'pixels':(1,44,0,360,0,6,3,4,56,1),
    'needle':(0,96,143,168,96,2,1,4,35,0),'water':(1,78,0,360,0,2,3,2,42,0),
    'icicles':(1,66,0,360,0,2,3,2,49,0),
    'signal':(1,68,0,360,0,2,3,2,33,1),
    'silverline':(1,78,0,360,0,2,3,2,32,0),
    'bronze':(1,43,0,360,0,5,4,3,53,1),
}


def setting(text, key, value):
    value = str(value)
    pattern = r'^' + re.escape(key) + r'=.*$'
    if re.search(pattern,text,re.M):
        return re.sub(pattern,lambda _: key+'='+value,text,flags=re.M)
    return text.rstrip()+'\n'+key+'='+value+'\n\n'


def transform(text, name):
    sections = dict(re.findall(r'^((?:\[[^\]\n]+\])+)\n([\s\S]*?)(?=^\[|\Z)',text,re.M))
    def serialize(): return ''.join(k+'\n'+v for k,v in sections.items())
    assert serialize()==text, 'Unrecognized KConfig structure'
    def update(k, **values):
        for key,value in values.items(): sections[k]=setting(sections.get(k,''),key,value)
    def general(k,**values):update(k+'[Configuration][General]',**values)
    design = DESIGNS.get(name,{'BlackGlass':'glass','Windows 11':'win11','Windows XP':'xp','macOS':'mac'}.get(name,'glass'))
    folders = [k for k,v in sections.items() if 'plugin=org.kde.plasma.folder\n' in v and 'lastScreen=0\n' in v]
    roles = {}
    styled = name in DESIGNS
    analyzed = (styled and design != 'ruby') or name == 'BlackGlass'
    main = None
    for k,v in list(sections.items()):
        if 'plugin=org.s1dd1.plaintop\n' in v or 'plugin='+GPU+'\n' in v:
            main=k.split('[Applets]')[0];break
    if styled and not main: raise ValueError('Cannot identify main desktop of '+name)
    for k,v in list(sections.items()):
        match = re.search(r'^plugin=(.*)$',v,re.M)
        if not match:continue
        plugin=match[1]
        direct=main and re.fullmatch(re.escape(main)+r'\[Applets\]\[\d+\]',k)
        if plugin in {'org.kde.plasma.weather','local.win11.weather',WEATHER}:
            panel='plugin=org.kde.panel\n' in sections.get(k.split('[Applets]')[0],'')
            update(k,plugin=WEATHER)
            general(k,design=design,onPanel=str(panel).lower())
            if direct:roles['weather']=k
        if not ((analyzed or styled) and direct):continue
        role={'org.kde.plasma.analogclock':'dial','org.kde.plasma.digitalclock':'time',
              'local.anime.dayclock':'date','org.s1dd1.plaintop':'gpu','org.s1dd1.plainspectrum':'audio',
              GPU:'gpu', POWER:'actions', 'org.kde.plasma.lock_logout':'actions'}.get(plugin)
        if plugin==CLOCK:role=re.search(r'^display=(.*)$',sections[k+'[Configuration][General]'],re.M)[1]
        if plugin=='org.kde.plasma.systemmonitor':
            sensors=sections.get(k+'[Configuration][Sensors]','')
            role='cpu' if 'cpu/all/usage' in sensors else 'ram' if 'memory/physical' in sensors else None
        if role:roles[role]=k
        if analyzed and role == 'gpu':
            update(k,plugin=GPU)
            general(k,deskSurface={'fuji':'#da211c32','winter':'#db192a2c','drow':'#e1101e32',
                                   'miku':'#eb151a29','frieren':'#e6263034','darkfantasy':'#f0231d1b'}.get(design,''))
        if analyzed and role == 'actions' and styled:
            update(k,plugin=POWER)
            general(k,design=design)
        if analyzed and role in {'cpu','ram'} and not styled:
            appearance=k+'[Configuration][Appearance]'
            face=re.search(r'^chartFace=org\.kde\.ksysguard\.(piechart|horizontalbars)$',sections.get(appearance,''),re.M)
            if face:update(appearance,chartFace='local.desk.load.'+face[1])
        if styled and role in {'dial','time','date'}:
            update(k,plugin=CLOCK)
            general(k,design=design,display=role,dateLocale='ru_RU')
    # These two desktops previously only had a disabled stock weather entry inside their trays.
    if name in {'Windows XP','macOS'}:
        c=folders[0]
        if not any(k.startswith(c+'[Applets]') and 'plugin='+WEATHER+'\n' in v for k,v in sections.items()):
            num=max(int(i) for k in sections for i in re.findall(r'\[(\d+)\]',k))+1
            k=f'{c}[Applets][{num}]';update(k,plugin=WEATHER,immutability=1);general(k,design=design,onPanel='false')
            for key in ['ItemGeometriesHorizontal','ItemGeometries-1920x1080']:
                old=re.search('^'+key+'=(.*)$',sections[c],re.M)
                update(c,**{key:(old[1] if old else '')+f'Applet-{num}:1536,80,336,192,0;'})
    if name=='BlackGlass' and 'weather' in roles:
        applet=roles['weather'].split('[')[-1][:-1]
        sections[main]=re.sub(r'^(ItemGeometries[^=]*=.*?Applet-'+applet+r':-?\d+,-?\d+,\d+,)\d+(,)',r'\g<1>208\2',sections[main],flags=re.M)
    if not styled:return serialize()
    if set(roles)!={'cpu','ram','gpu','time','date','dial','audio','actions','weather'}:
        raise ValueError((name,roles))
    cpu,ram,ink,accent,dim,shape,full,empty,separator=STYLES[design]
    if design == 'miku':
        layout = MIKU_LAYOUT
    elif design in FANTASY_LAYOUTS:
        layout = FANTASY_LAYOUTS[design]
    else:
        bank, date,dial,weather,audio,actions=POSITIONS[design]
        x=28 if bank=='left' else 1572
        layout={'time':(x,52,316,100),'cpu':(x,172,316,153),'ram':(x,341,316,122),'gpu':(x,486,316,256 if analyzed else 480),
                'date':(*date,360,104),'dial':(*dial,224,224),'weather':(*weather,336,192),
                'actions':(*actions,252,72),'audio':(*audio,432,160 if AUDIO[shape][0] else 400)}
    for role,chart in [('cpu',cpu),('ram',ram)]:
        prefix=roles[role]+'[Configuration]'
        update(prefix+'[Appearance]',chartFace=('local.desk.load.' if analyzed else 'org.kde.ksysguard.')+chart,showTitle='true')
        sensor='cpu/all/usage' if role=='cpu' else 'memory/physical/used'
        color=ink if role=='cpu' else accent
        update(prefix+'[SensorColors]',**{sensor:','.join(str(int(color[i:i+2],16)) for i in (1,3,5))})
        if analyzed and chart == 'textonly':
            low = re.search(r'^lowPrioritySensorIds=(.*)$', sections.get(prefix+'[Sensors]', ''), re.M)
            if low:
                muted = ','.join(str(int(dim[i:i+2],16)) for i in (1,3,5))
                update(prefix+'[SensorColors]', **{sid: muted for sid in json.loads(low[1])})
    general(roles['gpu'],colorAccent=ink,colorValue=accent,colorDim=dim,colorFg='#f1eeee',
            widgetWidth=layout['gpu'][2],widgetHeight=layout['gpu'][3],padLeft=12 if design in {'fuji','winter'} else 8,padTop=8,barFill=full,barEmpty=empty,
            separatorChar=separator,separatorWidth=24,barWidth=10)
    keys='layout bars radius span startAngle thickness spacing minLength maxLength element'.split()
    general(roles['audio'],**dict(zip(keys,AUDIO[shape])),color=ink,colorHigh=accent,
            rounded=str(design in {'yuno','furina','fuji','frieren'}).lower(),playerColorAccent=accent,
            playerColorFg=ink,playerColorDim=dim,playerColumns=29,playerFontSize=9,
            blockSize=3,blockGap=2,mirror=str(design in {'sakura','yuno','ascii'}).lower())
    if design in {'miku','frieren','darkfantasy'}:
        general(roles['audio'], playerShow='true')
    for key in ('ItemGeometriesHorizontal','ItemGeometries-1920x1080'):
        existing=re.search('^'+key+'=(.*)$',sections[main],re.M)
        contents=existing[1] if existing else ''
        for role,box in layout.items():
            num=roles[role].split('[')[-1][:-1];entry='Applet-'+num+':'+','.join(map(str,box))+',0;'
            pattern='Applet-'+num+':[^;]+;'
            contents=re.sub(pattern,entry,contents) if re.search(pattern,contents) else contents+entry
        update(main,**{key:contents})
    for a,(x,y,w,h) in layout.items():
        assert 0<=x and 0<=y and x+w<=1920 and y+h<=1080,(name,a)
        for b,(xx,yy,ww,hh) in layout.items():
            if a<b and x<xx+ww and xx<x+w and y<yy+hh and yy<y+h:raise ValueError((name,a,b))
    return serialize()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("theme", choices=sorted(set(DESIGNS) | {"BlackGlass", "Windows XP", "Windows 11", "macOS"}))
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path, help="new file to create")
    args = parser.parse_args()
    output = transform(args.source.read_text(), args.theme)
    with args.destination.open("x") as stream:
        stream.write(output)
