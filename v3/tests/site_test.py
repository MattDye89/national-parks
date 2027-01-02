"""Checks the whole site in a real browser, with a pretend Firebase so two people can share.

Run it yourself:  pip install playwright && playwright install chromium && python tests/site_test.py
Nothing here touches your real trips, photos or Firebase project.
"""
import json, os, re, sys, threading, traceback
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent.parent   # this version's folder
ROOT = HERE.parent
PORT = int(os.environ.get('PORT') or 8765)
URL = f'http://127.0.0.1:{PORT}/{HERE.name}/'

# ---------- a small pretend Firebase ----------
D, V, LOCK = {}, {}, threading.Lock()
CONFIG = 'window.FIREBASE_CONFIG={apiKey:"x",authDomain:"a",projectId:"demo",appId:"1"};'


class Server(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)

    def log_message(self, *a):
        pass

    def out(self, body, kind='application/json'):
        self.send_response(200)
        self.send_header('content-type', kind)
        self.end_headers()
        self.wfile.write(body.encode())

    def do_GET(self):
        if self.path.startswith('/firebase-config.js'):
            return self.out(CONFIG, 'text/javascript')
        if self.path == '/fb':
            with LOCK:
                return self.out(json.dumps({'d': {k: (v if not k.startswith(('photos', 'thumbs', 'files')) else 1) for k, v in D.items()}, 'v': V}, sort_keys=True))
        if self.path.startswith('/doc/'):
            with LOCK:
                return self.out(json.dumps(D.get(self.path[5:])))
        super().do_GET()

    def do_POST(self):
        q = json.loads(self.rfile.read(int(self.headers['content-length'])))
        with LOCK:
            ok = V.get(q['p'], 0) == q['v']
            if ok:
                V[q['p']] = q['v'] + 1
                if q['d'] is None:
                    D.pop(q['p'], None)
                else:
                    D[q['p']] = q['d']
        self.out(json.dumps(ok))


APP="export const initializeApp=c=>c;"
AUTH="let cb;const U=()=>localStorage.me?{email:localStorage.me}:null;export const getAuth=()=>({});export class GoogleAuthProvider{};export const onAuthStateChanged=(a,f)=>{cb=f;setTimeout(()=>f(U()),30)};export const signInWithPopup=async()=>{localStorage.me=window.WHO;cb(U())};export const signOut=async()=>{delete localStorage.me;cb(null)};"
FS="""const get=async()=>{const r=await fetch('/fb',{cache:'no-store'});return r.json()};
export const getFirestore=()=>({});export const doc=(f,...p)=>({p:p.join('/')});export const collection=(f,p)=>({c:p});
const snap=(id,v)=>({id,exists:()=>v!==undefined,data:()=>v,metadata:{fromCache:false}});
export const getDoc=async d=>{const v=await (await fetch('/doc/'+d.p,{cache:'no-store'})).json();return {exists:()=>v!==null,data:()=>v}};export const onSnapshot=(r,f,e)=>{if(localStorage.me==='bad@x.com'){setTimeout(()=>e({code:'permission-denied'}),20);return ()=>{}}let last,on=false;const go=async()=>{if(on)return;on=true;try{const s=await get();const x=r.c?Object.keys(s.d).filter(k=>k.startsWith(r.c+'/')).map(k=>[k.slice(r.c.length+1),s.d[k]]):s.d[r.p];const j=JSON.stringify(x)??'none';if(j!==last){last=j;f(r.c?{docs:x.map(([a,b])=>snap(a,b)),metadata:{fromCache:false}}:snap('',x))}}catch{}on=false};go();const t=setInterval(go,120);return ()=>clearInterval(t)};
export const setDoc=async(d,v)=>{for(let i=0;i<20;i++){const s=await get();const o=await fetch('/fb',{method:'POST',body:JSON.stringify({p:d.p,d:v,v:s.v[d.p]||0})});if(await o.json())return}throw Error('busy')};
export const runTransaction=async(f,fn)=>{for(let i=0;i<20;i++){const s=await get();let w;const r=await fn({get:async d=>{w=d.p;return snap('',s.d[d.p])},set:(d,v)=>{if(JSON.stringify(v).includes('undefined'))throw 1;w=[d.p,v]},delete:d=>{w=[d.p,null]}});const o=await fetch('/fb',{method:'POST',body:JSON.stringify({p:w[0],d:w[1],v:s.v[w[0]]||0})});if(await o.json())return r}throw Error('busy')};"""

# ---------- helpers ----------
ERRORS = []
JPG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCGiiisjE//2Q=="
SEED = """async()=>{const s=await M('store'),q=await M('plan');const P=(n,lat,lon)=>({n,c:'poi',lat,lon});
  await s.saveDoc('past','t1',{name:'Coast week',start:'2026-10-20',end:'2026-10-30',parks:['olym']});
  await s.saveDoc('log','e1',{date:'2026-10-21',title:'Beach day',text:'Walked to the point and back before the tide turned.',parks:['olym'],places:[P('Forks',47.95,-124.38),P('La Push',47.9,-124.63)],trip:'t1',by:'A',photos:[]});
  await s.saveDoc('hikes','h1',{n:'Hole-in-the-Wall',park:'olym',date:'2026-10-21',mi:3.4,rate:5});
  await s.saveDoc('way','s1',{k:'spot',n:'Roosevelt elk',park:'olym',date:'2026-10-21'});
  const a=s.addPlan('Basin and range','2027-05-01');for(const id of ['grsa','blca','grba'])q.addStop(a,{id});s.edit(a,p=>{p.status='next'});
  const b=s.addPlan('North','2027-08-10');q.addStop(b,{id:'voya'});return [a,b]}"""


class Person:
    def __init__(self, browser, who='a@x.com', phone=False, sw='block', look='light'):
        size = dict(viewport={'width': 393, 'height': 800}, has_touch=True, is_mobile=True) if phone else dict(viewport={'width': 1400, 'height': 950})
        self.c = browser.new_context(service_workers=sw, **size)
        for name, body in (('app', APP), ('auth', AUTH), ('firestore', FS)):
            self.c.route(f'**/firebase-{name}.js', lambda r, _, body=body: r.fulfill(body=body, content_type='text/javascript', headers={'access-control-allow-origin': '*'}))
        # Every other outside service is switched off, so the checks give the same answer every time
        self.c.route(re.compile(r'^https://(?!www\.gstatic\.com/firebasejs)'), lambda r: r.abort())
        self.g = self.c.new_page()
        self.g.set_default_timeout(6000)
        self.g.add_init_script(f"window.WHO='{who}';window.M=n=>import(new URL('js/'+n+'.js',document.baseURI))")
        self.g.add_init_script(f"localStorage.way3theme??='{look}'")
        self.g.on('pageerror', lambda e: ERRORS.append(f'{who}: {e} ' + ' '.join((getattr(e, 'stack', '') or '').split('\n')[1:4])[:300]))
        self.open()

    def open(self, page=''):
        self.g.goto(URL + '?t=1#/' + page, wait_until='domcontentloaded')
        self.wait(900)

    def wait(self, ms=400):
        self.g.wait_for_timeout(ms)

    def js(self, code, *a):
        return self.g.evaluate(code, *a)

    def go(self, to, ms=350):
        self.js("h=>{location.hash='#/'+h}", to)
        self.wait(ms)

    def seed(self):
        ids = self.js(SEED)
        self.wait(300)
        return ids

    def sign_in(self):
        self.js("async()=>{(await M('store')).signIn()}")
        self.wait(2200)

    def text(self, sel='main'):
        return self.g.locator(sel).first.inner_text()

    def press(self, name, within='body'):
        self.g.locator(within).last.get_by_role('button', name=name).first.click()
        self.wait(300)


CHECKS = []


def check(f):
    CHECKS.append(f)
    return f


def eq(got, want, what=''):
    assert got == want, f'{what}: expected {want!r}, got {got!r}'


# ---------- the files ----------
@check
def files_agree(_):
    """The version matches, and the offline copy has every file the app needs."""
    sw = (HERE / 'sw.js').read_text()
    v = re.search(r"V='(wayside-\d+)'", sw)[1]
    for f in ('index.html', 'README.md'):
        assert v in (HERE / f).read_text(), f'{f} is not {v}'
    have = set(json.loads(re.search(r'const CORE=(.*);', sw)[1])) | set(json.loads(re.search(r'const STILL=(.*);', sw)[1]))
    want = {str(p.relative_to(HERE)) for g in ('css/*.css', 'js/**/*.js', 'data/*.js', 'fonts/*.woff2', 'map/**/*.json', 'map/**/*.webp', 'map/**/*.pbf', 'photos/s/*.webp') for p in HERE.glob(g)}
    eq(want - have, set(), 'not in sw.js, run v3/tools/list.py')
    eq({x for x in have if x != './' and not (HERE / x).exists()}, set(), 'missing files')


@check
def nothing_private(_):
    """No keys or email addresses are in the public files."""
    for p in HERE.rglob('*'):
        if p.suffix not in {'.js', '.html', '.css', '.md', '.json'} or 'vendor' in p.parts:
            continue
        t = p.read_text(errors='ignore')
        assert not re.search(r'AIza[\w-]{30}|-----BEGIN', t), f'a key is in {p.name}'
        eq(re.findall(r'[\w.+-]+@(?:gmail|icloud|yahoo|outlook)\.com', t), [], f'email in {p.name}')


@check
def every_park_is_complete(b):
    """All 64 parks have a photo with a credit, a season, field card, and things to see."""
    p = Person(b)
    bad = p.js("""async()=>{const {PARKS}=await import(new URL('data/parks.js',document.baseURI)),{PHOTOS}=await import(new URL('data/photos.js',document.baseURI));const o=[];
      for(const [k,p] of Object.entries(PARKS))if(!/^[0-3]{12}$/.test(p.s)||!/^[0-3]{12}$/.test(p.c)||p.look.length<5||p.ask.length!==3||!p.tip||!p.see.length||!p.hikes||!PHOTOS[k]?.by||!PHOTOS[k]?.li)o.push(k);return [Object.keys(PARKS).length,o]}""")
    eq(bad, [64, []])
    for k in p.js("async()=>Object.keys((await import(new URL('data/photos.js',document.baseURI))).PHOTOS)"):
        assert (HERE / f'photos/{k}.webp').exists() and (HERE / f'photos/s/{k}.webp').exists(), k
    p.c.close()


# ---------- pages ----------
@check
def every_page_opens(b):
    """Every page draws on a phone and a computer, light and dark, with no error, no sideways scrolling and a name on every button."""
    for phone, look in ((False, 'light'), (True, 'dark')):
        p = Person(b, phone=phone, look=look)
        a, c = p.seed()
        drive = p.js("async()=>(await import(new URL('data/waysides.js',document.baseURI))).DRIVES[0].id")
        for v in ['', 'map', 'map?m=6', 'parks', 'parks?m=6', 'park/olym', 'park/gaar', 'park/npsa', 'trips', 'new', 'new?past=1', f'trip/{a}', f'trip/{a}/days', f'trip/{a}/book', f'trip/{a}/bag', f'trip/{c}', 'trip/t1',
                  'lost', 'night', 'drives', f'drives?d={drive}', 'book/days', 'book/day/e1', 'book/stamps', 'book/wild', 'book/trails', 'book/photos', 'book/year', 'glove', 'settings', 'credits', 'replay/t1', 'poster/t1', 'trip/gone', 'park/nope', 'nowhere']:
            p.go(v)
            assert p.js("document.querySelector('.body').innerText.trim().length>12"), v + ' is empty'
            assert p.js('document.documentElement.scrollWidth<=innerWidth+1'), v + ' scrolls sideways'
            eq(p.js("""[...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea')].filter(e=>e.offsetParent&&!(e.innerText||'').trim()&&!e.getAttribute('aria-label')&&!e.title&&!e.closest('label')&&!e.placeholder&&!e.querySelector('img[alt]:not([alt=""]),svg[aria-label]')).map(e=>e.outerHTML.slice(0,120))"""), [], v + ' has controls with no name')
        p.c.close()


@check
def first_visit(b):
    """With nothing saved, every main page still has something useful on it."""
    p = Person(b)
    for v in ('', 'trips', 'book/days', 'book/stamps', 'book/wild', 'book/trails', 'book/photos', 'book/year', 'glove', 'lost'):
        p.go(v)
        assert len(p.text()) > 60, v
    p.c.close()


# ---------- planning ----------
@check
def roads_are_right(b):
    """Drives on the built-in map come within reason of the real distance, and the long way stays off the interstate."""
    p = Person(b)
    r = p.js("""async()=>{const R=await M('lib/roads');await R.roadsReady();const C={ind:[39.77,-86.16],chi:[41.88,-87.63],den:[39.74,-104.99],slc:[40.76,-111.89],sea:[47.61,-122.33],nas:[36.16,-86.78]},q=k=>({lat:C[k][0],lon:C[k][1]}),d=(a,b,o)=>R.drive(q(a),q(b),o);
      const f=d('ind','den'),l=d('ind','den',{style:'long'});return {m:[['ind','chi'],['ind','den'],['den','slc'],['slc','sea'],['ind','nas']].map(x=>d(...x).mi),f:f.int/f.mi,l:l.int/l.mi,hr:l.hr>f.hr,steps:f.steps.map(s=>s.r).slice(0,1)}}""")
    for got, real in zip(r['m'], (183, 1080, 520, 840, 288)):
        assert abs(got - real) / real < .15, f'{got} is far from {real}'
    assert r['f'] > .8 and r['l'] < .35 and r['hr'], r
    p.c.close()


@check
def build_a_trip(b):
    """Pick parks, build it, change the days, reorder, take the long way, undo a removal, and it's all there after a reload."""
    p = Person(b)
    p.go('new')
    box = p.g.get_by_placeholder('Type a park, or press one on the map')
    for w in ('bad', 'theod'):
        box.fill(w)
        p.wait(200)
        box.press('Enter')
    p.g.get_by_placeholder('Badlands', exact=False).first.fill('Plains')
    p.press('Build it')
    p.wait(500)
    assert 'Plains' in p.text() and 'Badlands' in p.text() and 'Theodore Roosevelt' in p.text()
    days = "async()=>{const s=await M('store'),q=await M('plan');const p=Object.values(s.P)[0],c=q.calc(p.trips[0]);return [p.trips[0].stops.map(x=>x.id),c.days,Math.round(c.mi)]}"
    a = p.js(days)
    p.g.locator('.stp button[aria-label]').last.click()
    p.wait(300)
    eq(p.js(days)[1], a[1] + 1, 'days')
    p.g.locator('.lgb').first.click()
    p.g.get_by_text('The long way').click()
    p.wait(400)
    assert p.js(days)[2] != a[2], 'the long way changes the miles'
    p.g.locator('.stop .ib[aria-label^="Remove"], .stop .ib[aria-label^="Take"]').first.click()
    p.wait(300)
    eq(len(p.js(days)[0]), 1)
    p.press('Undo', '.toast')
    eq(len(p.js(days)[0]), 2, 'undo')
    b4 = p.js(days)
    p.open()
    eq(p.js(days), b4, 'after a reload')
    p.c.close()


@check
def days_and_bookings(b):
    """A stop goes on a day, a booking fills its nights, and a permit says when it opens."""
    p = Person(b)
    a, _ = p.seed()
    p.js("""async a=>{const s=await M('store');await s.saveDoc('stays','b1',{kind:'Campsite',name:'Dune camp',park:'grsa',trip:a,start:'2027-05-02',end:'2027-05-04',conf:'AB12',cost:60})}""", a)
    p.go(f'trip/{a}/book')
    assert 'Dune camp' in p.text() and 'AB12' in p.text()
    eq(p.g.locator('.nights li:not(.no), .nights > :not(.no)').filter(has_text='Dune camp').count(), 2, 'nights with a bed')
    p.go(f'trip/{a}/days')
    f = p.g.get_by_placeholder('Add something to this day').first
    f.fill('casey')
    p.wait(250)
    f.press('Enter')
    p.wait(300)
    assert p.js("async a=>JSON.stringify((await M('store')).P[a]).includes('Casey')", a)
    p.c.close()


@check
def permits_open_on_time(b):
    """Booking windows are worked out from the day you arrive."""
    p = Person(b)
    r = p.js("""async()=>{const q=await M('plan'),u=await M('lib/util');const d=u.toD('2027-09-15');return [u.iso(q.opens(d,{when:{d:60}}).d),u.iso(q.opens(d,{when:{m:1}}).d)]}""")
    eq(r, ['2027-07-17', '2027-08-01'])
    p.c.close()


# ---------- the book ----------
@check
def write_a_day(b):
    """A day with words and a photo lands in the journal, the passport and the park's page."""
    p = Person(b)
    p.go('book/days')
    p.press('Write down a day')
    s = p.g.locator('dialog')
    s.locator('input[type=date]').fill('2026-06-10')
    s.locator('input[placeholder]').first.fill('The day the road ran out')
    s.locator('textarea').first.fill('Gravel for twenty miles, then nothing.')
    s.locator('select').last.select_option('badl')
    s.locator('input[type=file]').set_input_files({'name': 'a.jpg', 'mimeType': 'image/jpeg', 'buffer': __import__('base64').b64decode(JPG.split(',')[1])})
    p.wait(1800)
    p.press('Save', 'dialog')
    p.wait(700)
    assert 'The day the road ran out' in p.text()
    p.go('book/stamps')
    assert p.g.locator('.stamps a[href="#/park/badl"]').count() == 1, 'no stamp'
    p.go('park/badl')
    assert 'Gravel for twenty miles' in p.text()
    eq(p.js("async()=>(await M('life')).pics().length"), 1)
    p.c.close()


@check
def earn_a_patch(b):
    """Finishing a park's three field challenges earns the patch, and an animal goes on the life list."""
    p = Person(b)
    p.go('park/badl')
    for i in range(3):
        p.g.locator('.fcard ol button').nth(i).click()
        p.wait(200)
    assert p.js("async()=>(await M('life')).patch('badl')")
    p.g.locator('.fcard .chips button').first.click()
    p.wait(250)
    p.press('Save', 'dialog')
    p.go('book/wild')
    eq(p.g.locator('.life button').count(), 1)
    p.c.close()


@check
def delete_and_put_back(b):
    """A deleted day waits in Recently deleted and comes back whole."""
    p = Person(b)
    p.seed()
    p.js("async()=>(await M('store')).trash('log','e1')")
    p.wait(300)
    eq(p.js("async()=>!!(await M('store')).HUB.log.e1"), False)
    p.go('settings')
    p.press('Put back', '#bin')
    eq(p.js("async()=>(await M('store')).HUB.log.e1?.title"), 'Beach day')
    p.c.close()


@check
def words_stay_words(b):
    """Anything typed shows as plain text, never as code."""
    p = Person(b)
    p.js("""async()=>{const s=await M('store');const x='<img src=x onerror="window.pwn=1">';await s.saveDoc('log','z1',{date:'2026-05-01',title:x,text:x,parks:['zion'],places:[{n:x,c:'poi',lat:37,lon:-113}]});await s.saveDoc('hikes','z2',{n:x,park:'zion',date:'2026-05-01',mi:1,note:x});await s.saveDoc('way','z3',{k:'spot',n:x,park:'zion',date:'2026-05-01'});s.addPlan(x,'2027-03-01')}""")
    for v in ('', 'trips', 'book/days', 'book/day/z1', 'book/wild', 'book/trails', 'park/zion', 'book/year', 'book/stamps'):
        p.go(v)
    eq(p.js('window.pwn'), None)
    p.c.close()


# ---------- getting lost, and the sky ----------
@check
def get_lost(b):
    """The place stays secret until you're there, the trip fits the time, and the way home is different."""
    p = Person(b)
    p.go('lost')
    p.press('Half a day')
    p.press('Deal me somewhere')
    p.wait(500)
    d = json.loads(p.js('localStorage.way3lost'))
    assert d['hr'] <= 4.1 and d['same'] < .6, [d['hr'], d['same']]
    name = d['x']['n'].split(',')[0]
    assert name not in p.text(), 'the name leaked'
    p.press('Give me the first turn')
    for _ in range(len(d['out']['steps']) - 1):
        assert name not in p.text(), 'the name leaked on the way'
        p.press('Next turn')
    p.press("We're there")
    assert name in p.text()
    p.press('We went')
    p.go('lost')
    eq(p.js("async()=>(await M('life')).way('lost').length"), 1)
    p.c.close()


@check
def the_sky_is_right(b):
    """New moons and sunrises match the almanac."""
    p = Person(b)
    r = p.js("""async()=>{const k=await M('lib/sky'),u=await M('lib/util');const a=await (await fetch('map/areas.json')).json();k.setAreas(a);const s=k.sunAt({lat:43.85,lon:-102.34},u.toD('2027-06-21'));return [k.newMoons(u.toD('2027-01-01'),u.toD('2027-04-01')).map(x=>u.iso(Math.floor(x))),s.up,s.down]}""")
    eq(r[0], ['2027-01-07', '2027-02-06', '2027-03-08'])
    assert abs(r[1] - 5.1) < .1 and abs(r[2] - 20.55) < .1, r
    p.c.close()


@check
def on_the_road(b):
    """During a trip, Home turns into today."""
    p = Person(b)
    p.seed()
    p.g.goto(URL + '?now=2027-05-03T10:40#/', wait_until='domcontentloaded')
    p.wait(1600)
    t = p.text()
    assert 'Day 3 of' in t and 'Great Sand Dunes' in t and 'Light left' in t, t[:200]
    p.press('I saw something')
    eq(p.g.locator('dialog[open]').count(), 1)
    p.c.close()


# ---------- two people, and the other versions ----------
@check
def two_people(b):
    """What one person saves shows up for the other, and their separate edits to one trip both survive."""
    p, q = Person(b), Person(b, 'b@x.com')
    p.sign_in()
    a, _ = p.seed()
    q.sign_in()
    q.wait(2500)
    eq(q.js("async()=>{const s=await M('store');return [Object.keys(s.P).length,s.HUB.log.e1?.title,s.HUB.way.s1?.n]}"), [2, 'Beach day', 'Roosevelt elk'])
    p.js("async a=>{(await M('store')).edit(a,p=>{p.name='Renamed'})}", a)
    q.js("async a=>{(await M('store')).edit(a,p=>{p.note='Bring the stove'})}", a)
    now = "async a=>{const p=(await M('store')).P[a];return [p.name,p.note]}"
    for _ in range(25):   # a clash is tried again, so give it a moment
        p.wait(800)
        if all(x.js(now, a) == ['Renamed', 'Bring the stove'] for x in (p, q)):
            break
    for x in (p, q):
        eq(x.js(now, a), ['Renamed', 'Bring the stove'])
    p.c.close()
    q.c.close()


@check
def someone_else_sees_nothing(b):
    """An account that isn't on the list gets nothing and is told why."""
    p = Person(b, 'bad@x.com')
    p.sign_in()
    assert p.js("async()=>!(await M('store')).S.live")
    assert p.js("async()=>(await M('store')).S.sync.length>3")
    p.c.close()


@check
def the_other_versions_agree(b):
    """Every version opens the same trips, and a change made in an older one never loses what's only kept here."""
    p = Person(b)
    a, _ = p.seed()
    p.js("""async a=>{const s=await M('store');await s.saveDoc('way','l1',{k:'legs',trip:a,m:{x:'long'}});await s.saveDoc('way','d1',{k:'do',park:'badl',i:1,date:'2026-10-21'})}""", a)
    p.wait(900)
    for folder in ('', 'next/', 'v2/'):
        if not (ROOT / folder / 'index.html').exists():
            continue
        p.g.goto(f'http://127.0.0.1:{PORT}/{folder}', wait_until='domcontentloaded')
        p.wait(1200)
        eq(p.js("a=>[P[a].name,HUB.log.e1.title,HUB.hikes.h1.n]", a), ['Basin and range', 'Beach day', 'Hole-in-the-Wall'], folder or 'original')
        p.js("async a=>{await hubSet('log','e1',{...HUB.log.e1,title:'Edited there'});await hubSet('log','e1',{...HUB.log.e1,title:'Beach day'})}", a)
        p.wait(500)
    p.open()
    eq(p.js("async a=>{const s=await M('store');return [s.P[a].name,s.HUB.log.e1.title,Object.keys(s.HUB.way).sort()]}", a), ['Basin and range', 'Beach day', ['d1', 'l1', 's1']])
    p.c.close()


@check
def backup_and_restore(b):
    """A backup carries everything to a new device, and no keys."""
    p = Person(b)
    p.seed()
    p.js("async()=>{const s=await M('store');s.SET.nps='secret-key-1';s.SET.gkey='secret-key-2'}")
    t = p.js("async()=>await (await (await M('store')).backup(true)).text()")
    assert 'secret-key' not in t, 'a key is in the backup'
    q = Person(b)
    q.js("async t=>(await M('store')).loadBackup(t)", t)
    q.wait(300)
    eq(q.js("async()=>{const s=await M('store');return [Object.keys(s.P).length,s.HUB.log.e1.title,s.HUB.way.s1.n,s.HUB.past.t1.name]}"), [2, 'Beach day', 'Roosevelt elk', 'Coast week'])
    p.c.close()
    q.c.close()


@check
def works_with_no_signal(b):
    """After one visit the whole app opens with the connection off: guides, roads, map and trips."""
    p = Person(b, sw='allow')
    p.g.goto(URL + '?sw#/', wait_until='domcontentloaded')
    p.g.wait_for_function("navigator.serviceWorker.ready.then(()=>true)", timeout=60000)
    p.seed()
    p.g.reload(wait_until='domcontentloaded')
    p.wait(900)
    assert p.js('!!navigator.serviceWorker.controller'), 'not in charge yet'
    p.c.set_offline(True)
    p.g.reload(wait_until='domcontentloaded')
    p.wait(1500)
    assert 'Basin and range' in p.text()
    p.go('park/acad', 600)
    assert 'Acadia' in p.text()
    assert p.js("async()=>{const R=await M('lib/roads');await R.roadsReady();return R.ready()}")
    assert p.js("fetch('map/relief/4/3/6.webp').then(r=>r.ok,()=>fetch('map/cover.webp').then(r=>r.ok))")
    p.c.close()


def main():
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), Server)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    only, bad = sys.argv[1:], 0
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        for f in CHECKS:
            if only and f.__name__ not in only:
                continue
            ERRORS.clear()
            D.clear()
            V.clear()
            try:
                f(b)
                eq(ERRORS, [], 'errors on the page')
                print('ok   ', f.__name__)
            except Exception as e:
                bad += 1
                print('FAIL ', f.__name__, '-', f.__doc__.strip())
                print('      ', str(e).split('Call log')[0].strip()[:600])
                print('      ', ' < '.join(f'line {t.lineno}: {t.line}' for t in reversed(traceback.extract_tb(e.__traceback__)) if t.name == f.__name__)[:400])
        b.close()
    print(f'{bad} failed' if bad else 'Everything passed')
    sys.exit(bool(bad))


if __name__ == '__main__':
    main()
