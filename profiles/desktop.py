"""Generate a styled copy of an existing Plasma desktop layout."""
import argparse
import re
from pathlib import Path

WEATHER = 'local.desk.yandexweather'
CLOCK = 'local.desk.timepieces'
DESIGNS = {'ASCII Crystal':'ascii','Furina':'furina','Mount Fuji':'fuji','Night of Russia':'night',
           'Ruby Eyes':'ruby','Sakura Oasis':'sakura','Winter Forest':'winter','Yuno':'yuno'}
# left/right instrument bank, top plate, dial, weather, audio, session controls
POSITIONS = {
    'ascii':  ('left',(405,50),(1530,75),(1520,430),(1020,785),(1520,900)),
    'furina': ('right',(750,48),(60,74),(52,455),(390,580),(56,900)),
    'fuji':   ('left',(751,65),(1330,82),(1510,650),(465,565),(1220,935)),
    'night':  ('right',(130,62),(280,414),(62,715),(785,745),(1150,925)),
    'ruby':   ('left',(960,50),(1535,580),(1510,259),(428,578),(1510,925)),
    'sakura': ('right',(330,50),(75,230),(55,646),(695,784),(1190,936)),
    'winter': ('left',(485,58),(1535,80),(1520,620),(958,520),(583,916)),
    'yuno':   ('left',(530,66),(475,496),(1520,700),(1015,772),(1520,944)),
}
# CPU and memory faces, main/accent/dim colors, audio shape, text gauge alphabet
STYLES = {
    'ascii': ('colorgrid','textonly','#7ef9be','#a5fcff','#659b93','matrix','#','.','·'),
    'furina':('piechart','linechart','#b2edff','#ffdb91','#7cafc8','pearls','◆','·','─'),
    'fuji':  ('linechart','horizontalbars','#c4aeff','#ffaaca','#a28cbc','orbit','●','·','·'),
    'night': ('barchart','linechart','#ffbe68','#9fc7ee','#8d9fb9','windows','▰','·','┄'),
    'ruby':  ('horizontalbars','piechart','#ff728b','#ffced0','#c68f9f','facet','◆','◇','╱'),
    'sakura':('colorgrid','barchart','#ffb8c5','#d0ec9a','#c9a9a5','pixels','■','▫','▪'),
    'winter':('linechart','textonly','#d7eddb','#e2c297','#9eb8ac','needle','┃','┊','─'),
    'yuno':  ('textonly','linechart','#c0dfdf','#efbfc9','#9daebf','water','━','─','·'),
}
# Layout, bars, radius, sweep, rotation, stroke, spacing, minimum, amplitude, blocks
AUDIO = {
    'matrix': (1,60,0,360,0,4,3,2,60,1), 'pearls':(0,72,143,280,40,3,2,4,36,0),
    'orbit':(0,76,152,220,70,2,3,3,32,0), 'windows':(1,46,0,360,0,5,4,3,70,1),
    'facet':(0,48,136,315,23,4,4,4,45,1), 'pixels':(1,44,0,360,0,6,3,4,56,1),
    'needle':(0,96,143,168,96,2,1,4,35,0),'water':(1,78,0,360,0,2,3,2,42,0),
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
    main = None
    for k,v in list(sections.items()):
        if 'plugin=org.s1dd1.plaintop\n' in v:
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
        if not (styled and direct):continue
        role={'org.kde.plasma.analogclock':'dial','org.kde.plasma.digitalclock':'time',
              'local.anime.dayclock':'date','org.s1dd1.plaintop':'gpu','org.s1dd1.plainspectrum':'audio',
              'org.kde.plasma.lock_logout':'actions'}.get(plugin)
        if plugin==CLOCK:role=re.search(r'^display=(.*)$',sections[k+'[Configuration][General]'],re.M)[1]
        if plugin=='org.kde.plasma.systemmonitor':
            sensors=sections.get(k+'[Configuration][Sensors]','')
            role='cpu' if 'cpu/all/usage' in sensors else 'ram' if 'memory/physical' in sensors else None
        if role:roles[role]=k
        if role in {'dial','time','date'}:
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
    if not styled:return serialize()
    if set(roles)!={'cpu','ram','gpu','time','date','dial','audio','actions','weather'}:
        raise ValueError((name,roles))
    bank, date,dial,weather,audio,actions=POSITIONS[design]
    cpu,ram,ink,accent,dim,shape,full,empty,separator=STYLES[design]
    x=28 if bank=='left' else 1572
    layout={'time':(x,52,316,100),'cpu':(x,172,316,153),'ram':(x,341,316,122),'gpu':(x,486,316,480),
            'date':(*date,360,104),'dial':(*dial,224,224),'weather':(*weather,336,192),
            'actions':(*actions,252,72),'audio':(*audio,432,160 if AUDIO[shape][0] else 400)}
    for role,chart in [('cpu',cpu),('ram',ram)]:
        prefix=roles[role]+'[Configuration]'
        update(prefix+'[Appearance]',chartFace='org.kde.ksysguard.'+chart,showTitle='true')
        sensor='cpu/all/usage' if role=='cpu' else 'memory/physical/used'
        color=ink if role=='cpu' else accent
        update(prefix+'[SensorColors]',**{sensor:','.join(str(int(color[i:i+2],16)) for i in (1,3,5))})
    general(roles['gpu'],colorAccent=ink,colorValue=accent,colorDim=dim,colorFg='#f1eeee',
            widgetWidth=316,widgetHeight=480,padLeft=8,padTop=8,barFill=full,barEmpty=empty,
            separatorChar=separator,separatorWidth=24,barWidth=10)
    keys='layout bars radius span startAngle thickness spacing minLength maxLength element'.split()
    general(roles['audio'],**dict(zip(keys,AUDIO[shape])),color=ink,colorHigh=accent,
            rounded=str(design in {'yuno','furina','fuji'}).lower(),playerColorAccent=accent,
            playerColorFg=ink,playerColorDim=dim,playerColumns=29,playerFontSize=9,
            blockSize=3,blockGap=2,mirror=str(design in {'sakura','yuno','ascii'}).lower())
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
