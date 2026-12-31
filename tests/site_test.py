"""Checks the whole site in a real browser, with a pretend Firebase so two people can share.

Run it yourself:  pip install playwright && playwright install chromium && python tests/site_test.py
Nothing here touches your real trips, photos or Firebase project.
"""
import json, os, re, sys, threading, traceback
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PORT = 8765
URL = f'http://127.0.0.1:{PORT}/'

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
                return self.out(json.dumps({'d': {k: (v if not k.startswith(('photos', 'thumbs')) else 1) for k, v in D.items()}, 'v': V}, sort_keys=True))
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
export const getDoc=async d=>{const v=await (await fetch('/doc/'+d.p,{cache:'no-store'})).json();return {exists:()=>v!==null,data:()=>v}};export const onSnapshot=(r,f,e)=>{if(localStorage.me==='bad@x.com'){setTimeout(()=>e({code:'permission-denied'}),20);return ()=>{}}let last;const go=async()=>{try{const s=await get();const x=r.c?Object.keys(s.d).filter(k=>k.startsWith(r.c+'/')).map(k=>[k.slice(r.c.length+1),s.d[k]]):s.d[r.p];const j=JSON.stringify(x)??'none';if(j!==last){last=j;f(r.c?{docs:x.map(([a,b])=>snap(a,b)),metadata:{fromCache:false}}:snap('',x))}}catch{}};go();const t=setInterval(go,60);return ()=>clearInterval(t)};
export const setDoc=async(d,v)=>{for(let i=0;i<20;i++){const s=await get();const o=await fetch('/fb',{method:'POST',body:JSON.stringify({p:d.p,d:v,v:s.v[d.p]||0})});if(await o.json())return}throw Error('busy')};
export const runTransaction=async(f,fn)=>{for(let i=0;i<20;i++){const s=await get();let w;const r=await fn({get:async d=>{w=d.p;return snap('',s.d[d.p])},set:(d,v)=>{if(JSON.stringify(v).includes('undefined'))throw 1;w=[d.p,v]},delete:d=>{w=[d.p,null]}});const o=await fetch('/fb',{method:'POST',body:JSON.stringify({p:w[0],d:w[1],v:s.v[w[0]]||0})});if(await o.json())return r}throw Error('busy')};"""

# ---------- helpers ----------
ERRORS = []
JPG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCGiiisjE//2Q=="
SEED = """async()=>{const pl=(n,lat,lon)=>({n,c:'poi',lat,lon});
  await hubSet('past','t1',{id:'t1',name:'Coast week',start:'2026-10-20',end:'2026-10-30',parks:['olym'],url:'',note:''});
  await hubSet('log','e1',{id:'e1',date:'2026-10-21',title:'Beach day',text:'Walked to the point',parks:['olym'],place:'',places:[pl('Forks',47.95,-124.38),pl('La Push',47.9,-124.63),pl('Ruby Beach',47.71,-124.41)],lat:null,lon:null,trip:'t1',by:'A',photos:[]})}"""


class Person:
    def __init__(self, browser, who='a@x.com', phone=False):
        size = dict(viewport={'width': 393, 'height': 800}, has_touch=True, is_mobile=True) if phone else dict(viewport={'width': 1400, 'height': 950})
        self.c = browser.new_context(service_workers='block', **size)
        for name, body in (('app', APP), ('auth', AUTH), ('firestore', FS)):
            self.c.route(f'**/firebase-{name}.js', lambda r, _, body=body: r.fulfill(body=body, content_type='text/javascript', headers={'access-control-allow-origin': '*'}))
        # Every other outside service is switched off, so the checks give the same answer every time
        self.c.route(re.compile(r'^https://(?!www\.gstatic\.com/firebasejs)'), lambda r: r.abort())
        self.g = self.c.new_page()
        self.g.set_default_timeout(6000)
        self.g.add_init_script(f"window.WHO='{who}'")
        self.g.on('pageerror', lambda e: ERRORS.append(f'{who}: {e}'))
        self.open()

    def open(self, page=''):
        self.g.goto(URL + ('#' + page if page else ''), wait_until='domcontentloaded')
        self.wait(700)

    def wait(self, ms=400):
        self.g.wait_for_timeout(ms)

    def js(self, code, *a):
        return self.g.evaluate(code, *a)

    def go(self, view):
        self.js(f"go('{view}')")
        self.wait(250)

    def sign_in(self):
        self.js('signIn()')
        self.wait(1800)


CHECKS = []


def check(f):
    CHECKS.append(f)
    return f


def eq(got, want, what=''):
    assert got == want, f'{what}: expected {want!r}, got {got!r}'


# ---------- the files ----------
@check
def files_agree(_):
    """The version matches everywhere and the offline copy includes every script."""
    html = (ROOT / 'index.html').read_text()
    v = {f: re.search(r'parks27-\d+', (ROOT / f).read_text())[0] for f in ('sw.js', 'phone.js', 'README.md')}
    v['index.html'] = re.search(r'name="version" content="([^"]+)', html)[1]
    eq(len(set(v.values())), 1, f'versions {v}')
    sw = (ROOT / 'sw.js').read_text()
    for s in re.findall(r'<script src="([\w.-]+\.js)"', html):
        assert (ROOT / s).exists(), s + ' is missing'
        assert s == 'firebase-config.js' or f"'{s}'" in sw, s + ' is not in the offline copy'


@check
def names_are_unique(_):
    """All scripts share one space, so no name may be used twice or belong to the browser."""
    html = (ROOT / 'index.html').read_text()
    code = '\n'.join((ROOT / s).read_text() for s in re.findall(r'<script src="([\w.-]+\.js)"', html))
    f = re.findall(r'^(?:async )?function (\w+)', code, re.M)
    twice = {n for n in f if f.count(n) > 1}
    eq(twice, set(), 'used twice')
    eq(set(f) & {'history', 'location', 'navigator', 'open', 'close', 'print', 'focus', 'scroll', 'fetch', 'status', 'name', 'alert', 'confirm'}, set(), 'owned by the browser')


@check
def nothing_private(_):
    """No keys or email addresses are in the public files."""
    for p in ROOT.rglob('*'):
        if '.git' in p.parts or p.name == 'firebase-config.js' or p.suffix not in {'.js', '.html', '.css', '.md', '.json'}:
            continue
        t = p.read_text(errors='ignore')
        assert not re.search(r'AIza[\w-]{30}|-----BEGIN', t), f'a key is in {p.name}'
        m = [x for x in re.findall(r'[\w.+-]+@(?:gmail|icloud|yahoo|outlook)\.com', t) if x not in ('first@gmail.com', 'second@gmail.com')]
        eq(m, [], f'email in {p.name}')


# ---------- pages ----------
@check
def every_page_opens(b):
    """Every page draws on a phone and a computer without an error or sideways scrolling."""
    for phone in (False, True):
        p = Person(b, phone=phone)
        p.js(SEED)
        p.js("()=>{const x=blank();x.name='Desert';x.trips[0].stops=[mk(PARKS.zion),mk(PARKS.brca)];x.at=1;addPlan(x)}")
        for v in p.js('Object.keys(VIEWS)'):
            if v in ('trip', 'build'):
                p.js({'trip': "openTrip('t1')", 'build': "openBuild('t1')"}[v])
            else:
                p.go(v)
            p.wait(150)
            assert p.js("document.querySelector('main').innerText.trim().length>20"), v + ' is empty'
            assert p.js('document.documentElement.scrollWidth<=innerWidth+1'), v + ' scrolls sideways'
        p.c.close()


@check
def bookings_show_the_chosen_trip(b):
    """The trip named at the top is the trip on the page."""
    p = Person(b)
    p.js("()=>{const a=blank();a.name='Going';a.trips[0].start='2027-09-10';a.trips[0].stops=[mk(PARKS.acad)];addPlan(a);commit(p=>{p.status='next'});const d=blank();d.name='Maybe';d.trips[0].stops=[mk(PARKS.zion)];addPlan(d);go('plan')}")
    p.wait()
    p.go('bookings')
    eq(p.js("$('pcur').selectedOptions[0].text"), 'Maybe', 'chosen')
    eq(p.g.locator('#v-bookings h2').first.inner_text(), 'Maybe', 'shown')
    p.c.close()


# ---------- keeping work safe ----------
@check
def edits_survive_a_reload(b):
    """Changing an entry and losing the app doesn't lose the words."""
    p = Person(b)
    p.js(SEED)
    p.js('openEntry(HUB.log.e1)')
    p.g.fill('#l-text', 'A much longer story')
    p.g.reload()
    p.wait(900)
    p.g.click('#wh [data-entry=e1]')
    eq(p.g.input_value('#l-text'), 'A much longer story')
    p.g.click('#l-save')
    p.wait()
    eq(p.js('HUB.log.e1.text'), 'A much longer story')
    eq(p.js("localStorage.getItem('parks27edit')"), None)
    p.c.close()


@check
def old_backup_keeps_newer_work(b):
    """Loading an old backup asks first, adds what's missing and leaves newer entries alone."""
    p = Person(b)
    p.js(SEED)
    old = p.js("JSON.stringify({app:'parks27',saved:'2026-01-01',plans:[],hub:{log:{e1:cl(HUB.log.e1),e9:{...cl(HUB.log.e1),id:'e9',title:'Only in the backup'}}}})")
    p.wait(50)
    p.js("hubSet('log','e1',{...HUB.log.e1,text:'Newer'})")
    p.js('t=>load(t)', old)
    eq(p.js("HUB.log.e9===undefined"), True, 'waits for an answer')
    p.g.click('#bk-go')
    p.wait()
    eq(p.js('[HUB.log.e1.text,HUB.log.e9.title]'), ['Newer', 'Only in the backup'])
    p.js('t=>load(t)', old)
    p.g.check('#bk-c')
    p.g.click('#bk-go')
    p.wait()
    eq(p.js('HUB.log.e1.text'), 'Walked to the point', 'when asked to replace')
    p.c.close()


@check
def back_closes_the_window(b):
    """Back closes a pop-up and stays on the page, and asks when something is typed."""
    p = Person(b, phone=True)
    p.js(SEED)
    p.go('photos')
    p.go('trips')
    p.js('srchOpen()')
    p.g.go_back()
    p.wait()
    eq(p.js("[view,!!document.querySelector('dialog[open]'),location.hash]"), ['trips', False, '#trips'])
    p.js('openEntry(HUB.log.e1)')
    p.g.fill('#l-text', 'typing')
    p.g.go_back()
    p.wait()
    eq(p.js("[view,$('qdlg').open,$('ldlg').open]"), ['trips', True, True], 'asks')
    p.g.click('#qno')
    eq(p.g.input_value('#l-text'), 'typing')
    p.c.close()


@check
def signing_out_can_clear_the_device(b):
    """Plain sign-out keeps the copy on this device. Clearing removes it, and signing in brings it back."""
    p = Person(b, 'out@x.com')
    p.js(SEED)
    p.sign_in()
    p.js('signIn()')
    p.g.click('#ou-go')
    p.wait(1500)
    eq(p.js('entries().length'), 1, 'after signing out')
    p.sign_in()
    p.js('signIn()')
    p.g.click('#ou-clr')
    p.wait(1800)
    eq(p.js("[entries().length,Object.keys(localStorage).filter(k=>/cloud|base|edit|key/.test(k)).length]"), [0, 0], 'after clearing')
    p.sign_in()
    eq(p.js('entries().length'), 1, 'after signing in again')
    p.c.close()


# ---------- photos ----------
PICS = """async([jpg,n])=>{for(let i=0;i<n;i++){const id='q'+i;for(const s of ['thumbs/','photos/'])await idb.put('img',s+id,{d:jpg,up:true});await hubSet('pics','p'+i,{id:'p'+i,date:'2026-10-2'+i%9,title:'',text:'',parks:['olym'],place:'',places:[],lat:47.8,lon:-124,trip:'t1',by:'A',photos:[{id,cap:'Photo '+i}]})}
  await idb.put('img','thumbs/inlog',{d:jpg,up:true});await hubSet('log','e1',{...HUB.log.e1,photos:[{id:'inlog',cap:'In the log'}]})}"""


@check
def several_photos_can_be_deleted(b):
    """Choose photos, delete them together, undo, and find them in Recently deleted."""
    p = Person(b, phone=True)
    p.js(SEED)
    p.js(PICS, [JPG, 5])
    p.go('photos')
    p.g.click('#gsel')
    for i in ('q0', 'q3', 'inlog'):
        p.g.click(f'[data-gpk={i}]')
    eq(p.g.inner_text('#gsn'), '3 photos chosen')
    p.g.click('#gsd')
    p.g.click('#qyes')
    p.wait()
    eq(p.js('[allPics().length,binned().length,HUB.log.e1.photos.length,HUB.log.e1.text]'), [3, 3, 0, 'Walked to the point'])
    p.g.click('#undo')
    p.wait()
    eq(p.js('[allPics().length,binned().length,HUB.log.e1.photos.map(x=>x.cap)[0]]'), [6, 0, 'In the log'], 'undo')
    p.c.close()


@check
def carousel_shows_only_current_photos(b):
    """Deleted and unreadable pictures never show, and the order changes between visits."""
    p = Person(b)
    p.js(SEED)
    p.js(PICS, [JPG, 14])
    shown = "()=>[...document.querySelectorAll('#cars [data-img]')].map(x=>x.dataset.img.split('/')[1])"
    orders = set()
    for _ in range(4):
        p.open('home')
        p.g.reload()
        p.wait(1100)
        orders.add('|'.join(p.js(shown)))
    assert len(orders) > 1, 'the order never changes'
    p.js("binMany(['p0','p1','p2'].map(i=>['pics',i]))")
    p.wait(500)
    got = p.js(shown)
    assert got and not {'q0', 'q1', 'q2'} & set(got), f'deleted photos still show: {got}'
    p.js("async()=>{for(const i of ['q5','q6'])for(const s of ['thumbs/','photos/']){imgMem.delete(s+i);await idb.del('img',s+i)}}")
    p.g.reload()
    p.wait(900)
    p.sign_in()
    p.js("document.querySelector('#cars').scrollIntoView();document.querySelectorAll('#cars .cs').forEach(x=>x.scrollIntoView())")
    p.wait(900)
    eq([x for x in p.js(shown) if x in ('q5', 'q6')], [], 'missing pictures')
    p.c.close()


# ---------- two people ----------
@check
def two_people_share(b):
    """Changes reach the other person, and edits to the same entry are combined."""
    a, z = Person(b, 'a@x.com'), Person(b, 'z@x.com')
    a.js(SEED)
    a.sign_in()
    z.sign_in()
    eq(z.js("entries().some(e=>e.id==='e1')"), True, 'arrives')
    a.js("hubSet('log','e1',{...HUB.log.e1,title:'New title'})")
    z.js("hubSet('log','e1',{...HUB.log.e1,text:HUB.log.e1.text+' and back'})")
    a.wait(3500)
    want = ['New title', 'Walked to the point and back']
    eq(a.js('[HUB.log.e1.title,HUB.log.e1.text]'), want, 'first person')
    eq(z.js('[HUB.log.e1.title,HUB.log.e1.text]'), want, 'second person')
    a.c.close()
    z.c.close()


@check
def places_can_be_dragged(b):
    """Dragging a place on a trip's page changes the order, and Undo puts it back."""
    p = Person(b)
    p.js(SEED)
    p.js("openTrip('t1')")
    p.wait(700)
    p.g.locator('#day-e1 .tagl').scroll_into_view_if_needed()
    x, y = (p.g.locator(f'#day-e1 [data-sn="{n}"]').bounding_box() for n in ('Ruby Beach', 'Forks'))
    p.g.mouse.move(x['x'] + 20, x['y'] + 15)
    p.g.mouse.down()
    p.g.mouse.move(x['x'] + 40, x['y'] + 15, steps=3)
    p.g.mouse.move(y['x'] + y['width'] / 2, y['y'] + 15, steps=8)
    p.g.mouse.up()
    p.wait()
    eq(p.js('HUB.log.e1.places.map(p=>p.n)'), ['Ruby Beach', 'Forks', 'La Push'])
    p.g.click('#undo')
    p.wait()
    eq(p.js('HUB.log.e1.places.map(p=>p.n)'), ['Forks', 'La Push', 'Ruby Beach'])
    p.c.close()


@check
def plan_commit_and_undo(b):
    """A new trip can be planned, committed, shown on Home, and reopened."""
    p = Person(b)
    p.go('plans')
    p.g.click('#newplan2')
    p.g.fill('#nname', 'Test loop')
    p.g.click('#nsave')
    p.js("miss('zion')")
    p.js('setLive(true)')
    p.go('home')
    assert 'Test loop' in p.g.inner_text('#hero'), 'not on Home'
    p.js('setLive(false)')
    p.wait()
    assert 'Test loop' not in p.g.inner_text('#hero'), 'still on Home'
    p.c.close()


# ---------- on the road ----------
TRIP = """async()=>{const p=blank();p.name='Desert week';p.trips[0].start='2027-05-01';p.trips[0].stops=[mk(PARKS.zion),mk(PARKS.brca)];p.trips[0].stops.forEach(s=>s.d=3);addPlan(p);
  await hubSet('stays','s1',{id:'s1',kind:'Campsite',name:'Watchman Campground',start:iso(calc(plan().trips[0]).rows[0].a),end:iso(calc(plan().trips[0]).rows[0].b+1),conf:'WTC4471',trip:cur,pa:'Springdale, UT',note:'Site B12',t1:'14:00'});
  const k=plan().trips[0].stops[0].k;commit(p=>{const s=p.trips[0].stops[0];s.x={u1:{n:'Canyon Overlook',c:'hike',lat:37.213,lon:-112.94,w:1,o:1,note:'Bring the headlamp'}};p.status='next'});return [iso(calc(plan().trips[0]).rows[0].a+1),cur]}"""


@check
def today_view(b):
    """During a trip Home is about today: the plan, tonight's stay with its number, and a button to write."""
    p = Person(b, phone=True)
    day, pid = p.js(TRIP)
    p.wait()
    p.go('home')
    eq(p.js("$('today').hidden"), True, 'months before')
    p.g.clock.set_fixed_time(day + 'T15:00:00')
    p.js("go('parks')")
    p.go('home')
    t = p.g.inner_text('#today')
    for want in ('Zion, day 2 of 3', 'Canyon Overlook', 'Watchman Campground', 'WTC4471', 'Springdale', 'Site B12'):
        assert want in t, f'{want} is not on Today: {t[:400]}'
    eq(p.js("[$('qlog').hidden,$('hero').hidden]"), [True, True], 'the usual boxes step aside')
    p.g.click('#today [data-tdlog]')
    eq(p.js("[$('ldlg').open,$('l-date').value,$('l-trip').value]"), [True, day, pid])
    p.c.close()


@check
def offline_maps(b):
    """Maps for a trip are saved, still show with no signal, and can be removed."""
    p = Person(b, phone=True)
    asked = []

    def tile(r):
        asked.append(r.request.url)
        r.fulfill(body=__import__('base64').b64decode(JPG.split(',')[1]), content_type='image/jpeg', headers={'access-control-allow-origin': '*'})
    p.c.route('https://basemap.nationalmap.gov/**', tile)
    _, pid = p.js(TRIP)
    p.go('guide')
    p.g.locator('[data-pk]').first.click()
    p.g.wait_for_function('!packing&&Object.keys(PKS).length===1', timeout=90000)
    n = p.js('[...packTiles(plan())].length')
    assert 100 < n < 4000, f'{n} maps for two parks'
    eq(len(set(asked)), n, 'each map once')
    assert 'Ready for no signal' in p.g.inner_text('#v-guide')
    p.c.set_offline(True)
    p.js(f"OM.open(P['{pid}'])")
    p.wait(1200)
    eq(p.js("[...document.querySelectorAll('#omap .dt0 img')].filter(i=>i.naturalWidth>0).length>0"), True, 'big map')
    p.g.click('#om-x')
    p.js("openDay(planDays(plan()).find(D=>D.w===1&&D.kind==='stop').id)")
    p.js("document.querySelector('#dday .dm').scrollIntoView()")
    p.wait(1000)
    eq(p.js("[...document.querySelectorAll('#dday .dm .dt0 img')].filter(i=>i.naturalWidth>0).length>0"), True, "the day's map")
    p.c.set_offline(False)
    p.js(f"packDrop('{pid}')")
    p.wait(900)
    eq(p.js('[tileHave.size,Object.keys(PKS).length]'), [0, 0], 'removed')
    p.c.close()


@check
def search_finds_bookings(b):
    """Hotel names, confirmation numbers and notes turn up in Search and open the right thing."""
    p = Person(b)
    p.js(TRIP)
    p.js("commit(p=>{p.kit={...p.kit,info:{i1:{t:'House and pets',v:'Gate code 5512'}}}})")
    for words, kind in (('watchman', 'stay:s1'), ('WTC4471', 'stay:s1'), ('headlamp', 'day:'), ('5512', 'kit:')):
        p.js(f"srchOpen();$('fq').value='{words}';srchDraw()")
        got = p.js("[...document.querySelectorAll('#fout [data-fgo]')].map(x=>x.dataset.fgo)")
        assert any(g.startswith(kind) for g in got), f'{words}: {got}'
        p.js("$('fnd').close()")
    p.js("srchOpen();$('fq').value='WTC4471';srchDraw()")
    p.g.click('#fout [data-fgo]')
    eq(p.js("[$('sdlg').open,$('s-name').value]"), [True, 'Watchman Campground'])
    p.c.close()


# ---------- filling in a past trip ----------
def geocoder(p):
    """A pretend map service that knows a few places around Death Valley."""
    known = {'lone pine': ('Lone Pine', 36.606, -118.063, 'place', 'town', ''), 'mosaic': ('Mosaic Canyon', 36.571, -117.144, 'natural', 'valley', ''),
             'alabama': ('Alabama Hills', 36.606, -118.12, 'tourism', 'attraction', 'Lone Pine'), 'zabriskie': ('Zabriskie Point', 36.42, -116.811, 'tourism', 'viewpoint', ''),
             'stovepipe': ('Stovepipe Wells Hotel', 36.606, -117.146, 'tourism', 'hotel', 'Stovepipe Wells')}

    def feat(v):
        n, la, lo, k, x, city = v
        return {'geometry': {'coordinates': [lo, la]}, 'properties': {'name': n, 'osm_key': k, 'osm_value': x, 'city': city, 'state': 'California', 'countrycode': 'US'}}

    def answer(r):
        q = parse_qs(urlparse(r.request.url).query)
        if '/reverse' in r.request.url:
            lat = float(q['lat'][0])
            hit = [feat(known['lone pine'])] if 'osm_tag' in q and 'place:town' in q['osm_tag'] else [{'geometry': {'coordinates': [-118.06, lat]}, 'properties': {'name': 'Main St', 'osm_key': 'highway', 'osm_value': 'residential', 'city': 'Lone Pine', 'state': 'California', 'countrycode': 'US'}}] if q.get('lon', ['0'])[0].startswith('-118.0') else []
        else:
            hit = [feat(v) for k, v in known.items() if k in q['q'][0].lower()]
        r.fulfill(body=json.dumps({'features': hit}), content_type='application/json', headers={'access-control-allow-origin': '*'})
    p.c.route('https://photon.komoot.io/**', answer)
    p.c.route(re.compile('interpreter'), lambda r: r.fulfill(body='{"elements":[]}', content_type='application/json', headers={'access-control-allow-origin': '*'}))


OLD = """async()=>{const p=blank();p.id='dv';p.name='Death Valley';p.status='done';p.at=5;const c=CITIES.find(c=>/^Los Angeles/.test(c.n)),s=[mk(c),mk(PARKS.deva),mk(PARKS.jotr)];s.forEach(x=>x.d=2);
  s[0].x={u1:{n:'Santa Monica Pier',c:'poi',lat:34.009,lon:-118.497,w:0,o:1}};s[0].dn={0:{t:'Arrival',n:'Landed at noon'}};Object.assign(p.trips[0],{start:'2023-03-04',fin:'2023-03-09',ret:0,h:1,stops:s});p.kit={info:{i1:{t:'Car',v:'White Jeep'}}};P.dv=clean(p);save('dv');render()}"""


@check
def past_trip_day_by_day(b):
    """A past trip is filled in inside the Trip Log: small towns are found, and each day starts where you slept."""
    p = Person(b, phone=True)
    geocoder(p)
    p.js(OLD)
    p.js("openTrip('dv')")
    p.g.click('[data-tedit]')
    p.wait(600)
    eq(p.js("[view,bt,P.dv===undefined,HUB.past.dv.start,HUB.past.dv.end,HUB.past.dv.parks]"), ['build', 'dv', True, '2023-03-04', '2023-03-09', ['deva', 'jotr']], 'stays in the Trip Log')
    eq(p.js("(e=>[e.title,e.text,e.places.map(p=>p.n)])(dayDoc('2023-03-04'))"), ['Arrival', 'Landed at noon', ['Los Angeles, CA', 'Santa Monica Pier']], 'what was filled in before is kept')
    p.g.click('[data-bday="2023-03-04"]')
    p.g.locator('#b-b').press_sequentially('Lone Pine', delay=30)
    p.g.click('#sgl0 [data-fni]')
    p.wait()
    eq(p.js("dayDoc('2023-03-04').bed.n"), 'Lone Pine')
    p.g.locator('.hfoot [data-bday]').click()
    p.wait()
    assert 'Woke up in Lone Pine' in p.g.inner_text('.bday'), p.g.inner_text('.bday')[:300]
    for name in ('Alabama Hills', 'Mosaic Canyon'):
        p.g.locator('#b-n').press_sequentially(name, delay=20)
        p.g.click('#sgl0 [data-fni]')
        p.wait()
    eq(p.js("(e=>[e.places.map(p=>p.n),e.parks])(dayDoc('2023-03-05'))"), [['Alabama Hills', 'Mosaic Canyon'], ['deva']], 'park tagged by itself')
    eq(p.js("(d=>[d.start.n,d.S.map(x=>x.n)])(tripDays(tripLog('dv'))[dayDoc('2023-03-05').id])"), ['Lone Pine', ['Alabama Hills', 'Mosaic Canyon']], 'the map starts there too')
    p.g.locator('.bst .grip').first.focus()
    p.g.keyboard.press('ArrowDown')
    p.wait()
    eq(p.js("dayDoc('2023-03-05').places.map(p=>p.n)"), ['Mosaic Canyon', 'Alabama Hills'])
    p.g.click('[data-bhow=words]')
    p.g.fill('#b-x', 'Windy and warm')
    p.g.click('[data-bday="2023-03-06"]')
    p.wait()
    eq(p.js("dayDoc('2023-03-05').text"), 'Windy and warm', 'typing is saved')
    for v in ('plan', 'days'):
        p.js(f"cur='dv';go('{v}')")
        p.wait()
    assert not p.g.is_visible('#v-plan'), 'the route planner opened'
    p.c.close()


@check
def past_trip_from_words(b):
    """Gemini turns a day's notes into stops, a night and an outline, which you check first."""
    p = Person(b)
    geocoder(p)
    p.js("hubSet('past','dv',{id:'dv',name:'Death Valley',start:'2023-03-04',end:'2023-03-06',parks:['deva'],url:'',note:''})")
    p.sign_in()
    p.js("""()=>{SET.gem=true;SET.rk='k';fb.ask=async q=>{window.asked=q;return JSON.stringify({title:'Lone Pine to Mosaic Canyon',overnight:'Stovepipe Wells Hotel',outline:['Sunrise at the Alabama Hills','Walked Mosaic Canyon'],starts:[],
      items:[{name:'Alabama Hills',quote:'Alabama Hills',kind:'poi',status:'visited',near:'Lone Pine, California',hike:false,miles:0},{name:'Mosaic Canyon',quote:'Mosaic Canyon',kind:'poi',status:'visited',near:'',hike:false,miles:0},{name:'Stovepipe Wells Hotel',quote:'Stovepipe Wells',kind:'hotel',status:'visited',near:'',hike:false,miles:0}]})}}""")
    p.js("openBuild('dv','2023-03-05')")
    p.wait()
    p.g.fill('#b-x', 'Slept at Stovepipe Wells after Mosaic Canyon. Started with sunrise at the Alabama Hills.')
    p.g.click('#b-read')
    p.g.wait_for_function("JR.R&&!document.querySelector('#j-keep').disabled", timeout=20000)
    eq(p.js("[/overnight/.test(asked.system),$('j-o').value.split('\\n').length]"), [True, 2])
    p.g.click('#j-keep')
    p.wait(600)
    eq(p.js("(e=>[e.title,e.places.map(p=>p.n),e.bed.n,e.out,e.parks])(dayDoc('2023-03-05'))"), ['Lone Pine to Mosaic Canyon', ['Alabama Hills', 'Mosaic Canyon'], 'Stovepipe Wells Hotel', 'Sunrise at the Alabama Hills\nWalked Mosaic Canyon', ['deva']])
    p.g.click('#b-allo')
    p.g.fill('#b-all', 'Day 1: Flew in and drove to Lone Pine.\n\nDay 3: Zabriskie Point, then home.')
    p.g.click('#b-allgo')
    p.wait()
    eq(p.js("['2023-03-04','2023-03-05','2023-03-06'].map(d=>dayDoc(d).text.slice(0,12))"), ['Day 1: Flew ', 'Slept at Sto', 'Day 3: Zabri'])
    p.js("openTrip('dv')")
    p.wait()
    t = p.g.inner_text('#v-trip')
    assert 'Slept in Stovepipe Wells Hotel' in t and 'Sunrise at the Alabama Hills' in t, t[:500]
    p.c.close()


@check
def photos_say_where(b):
    """A photo shows its town and state, and its national or state park."""
    p = Person(b)
    geocoder(p)
    p.js("""async()=>{const f=(id,lat,lon,parks,places,cap)=>hubSet('pics',id,{id,date:'2023-03-05',title:'',text:'',parks,place:places[0]?.n||'',places,lat,lon,geo:1,trip:'',by:'A',photos:[{id:'q'+id,cap}]});
      await f('a',36.606,-118.063,[],[],'Main street');await f('b',36.571,-117.144,['deva'],[{n:'Mosaic Canyon',c:'poi',lat:36.571,lon:-117.144}],'');await f('c',36.6,-118.06,[],[{n:'Red Rock Canyon State Park',c:'state',lat:36.6,lon:-118.06}],'')}""")
    p.go('photos')
    p.wait(3500)
    eq(p.js("['a','b','c'].map(i=>picWhere(HUB.pics[i],HUB.pics[i].photos[0]).line)"), ['Lone Pine, CA', 'Near Lone Pine, CA · Death Valley National Park', 'Lone Pine, CA · Red Rock Canyon State Park'])
    p.js("$('gmode').click()")
    p.wait()
    t = p.g.inner_text('#gal')
    assert 'Mosaic Canyon' in t and 'Near Lone Pine, CA · Death Valley National Park' in t, t[:400]
    p.js("$('gmode').click()")
    p.g.locator('.gp').first.click()
    p.wait()
    assert 'Lone Pine, CA' in p.g.inner_text('#vcap'), p.g.inner_text('#vcap')
    p.c.close()


@check
def planner_finds_small_towns(b):
    """Find a park or town by name also looks on the map."""
    p = Person(b)
    geocoder(p)
    p.js("()=>{const x=blank();x.name='Desert';x.at=1;addPlan(x);go('plan')}")
    p.js('addOpen()')
    p.g.fill('#q', 'Lone Pine')
    p.g.locator('#hits button', has_text='Lone Pine').first.click()
    p.g.click('#addgo')
    assert 'Lone Pine' in p.js('plan().trips[0].stops[0].n')
    p.c.close()


@check
def planner_takes_any_stop(b):
    """The planner takes parks, towns and quick stops in any order, and the drive goes through them."""
    p = Person(b)
    geocoder(p)
    p.js("()=>{const x=blank();x.name='West';x.at=1;x.trips[0].start='2027-04-01';addPlan(x);go('plan')}")
    p.wait()
    seq = "seqOf(t2()).map(a=>(a.s?'S:':'v:')+(a.s||a.v).n)"

    def add(name):
        p.g.locator('#pl-n').press_sequentially(name, delay=15)
        p.g.click('#sgl0 [data-fni], #sgl0 [data-fnk]')
        p.wait()
    add('Death Valley')
    p.g.click('[data-insat="0"]')
    add('Lone Pine')
    direct = p.js("calc(t2()).legs[1].mi")
    add('Alabama Hills')
    p.g.click('[data-insat="x"]')
    eq(p.js(seq), ['S:Lone Pine', 'v:Alabama Hills', 'S:Death Valley'])
    eq(p.js("t2().stops.map(s=>s.d)[0]"), 1, 'a town is one night')
    assert p.js("calc(t2()).legs[1].parts.length") == 2 and p.js("calc(t2()).legs[1].mi") >= direct
    eq(p.js("segs(t2()).slice(1,3).map(x=>x.b.n)"), ['Alabama Hills', 'Death Valley'], 'the map line goes through it')
    eq(p.js("planDays(plan()).flatMap(D=>dayItems(D).map(x=>[D.r.s.n,x.n]))"), [['Death Valley', 'Alabama Hills']], 'it is on its day too')
    add('Mosaic')
    eq(p.js(seq)[-1], 'v:Mosaic Canyon', 'after the last stop is on the way home')
    eq(p.js("calc(t2()).back.parts.length"), 2)
    p.g.locator('.st.via .grip').last.focus()
    p.g.keyboard.press('ArrowUp')
    p.wait()
    eq(p.js(seq), ['S:Lone Pine', 'v:Alabama Hills', 'v:Mosaic Canyon', 'S:Death Valley'])
    p.js("$('list').scrollTop=0;document.querySelector('.st').scrollIntoView({block:'start'})")
    a, z = p.g.locator('.st .grip').nth(1).bounding_box(), p.g.locator('.st').first.bounding_box()
    p.g.mouse.move(a['x'] + 5, a['y'] + 8)
    p.g.mouse.down()
    p.g.mouse.move(a['x'] + 5, a['y'] - 20, steps=4)
    p.g.mouse.move(z['x'] + 20, z['y'] + 5, steps=8)
    p.g.mouse.up()
    p.wait()
    eq(p.js(seq), ['v:Alabama Hills', 'S:Lone Pine', 'v:Mosaic Canyon', 'S:Death Valley'], 'dragged with the mouse')
    p.g.locator('.st.via [data-swap]').first.click()
    p.wait()
    eq(p.js(seq)[0], 'S:Alabama Hills')
    p.g.locator('.st:not(.via) [data-swap]').first.click()
    p.wait()
    eq(p.js(seq)[0], 'v:Alabama Hills')
    p.js("dropRow(t2().stops[0].k)")
    eq(p.js(seq), ['v:Alabama Hills', 'v:Mosaic Canyon', 'S:Death Valley'], 'removing a stop keeps the others')
    p.js("commit(p=>setStops(p.trips[0],[mk(PARKS.zion),...p.trips[0].stops].reverse()))")
    eq(sorted(p.js(seq)), sorted(['v:Alabama Hills', 'v:Mosaic Canyon', 'S:Death Valley', 'S:Zion']), 'reordering keeps them too')
    before = p.js(seq)
    p.g.reload()
    p.wait(900)
    p.go('plan')
    eq(p.js(seq), before, 'kept after a reload')
    p.c.close()


@check
def past_trip_follows_roads(b):
    """The trip map and miles use real roads, including the drive to a park that is only tagged."""
    p = Person(b)
    geocoder(p)
    asked = []

    def road(r):
        asked.append(r.request.url)
        r.fulfill(body=json.dumps({'code': 'Ok', 'routes': [{'distance': 160934.4, 'duration': 7200, 'geometry': '_p~iF~ps|U_ulLnnqC_mqNvxq`@'}]}), content_type='application/json', headers={'access-control-allow-origin': '*'})
    p.c.route('https://router.project-osrm.org/**', road)
    p.js("""async()=>{await hubSet('past','dv',{id:'dv',name:'Death Valley',start:'2023-03-04',end:'2023-03-06',parks:['deva'],url:'',note:''});
      const e=(id,date,parks,places,bed)=>hubSet('log',id,{id,date,title:'',text:'x',parks,place:'',places,bed,lat:null,lon:null,trip:'dv',by:'A',photos:[]});const lp={n:'Lone Pine',c:'town',lat:36.606,lon:-118.063};
      await e('e1','2023-03-04',[],[{n:'Los Angeles',c:'town',lat:34.05,lon:-118.24}],lp);await e('e2','2023-03-05',['deva'],[],null);await e('e3','2023-03-06',['jotr'],[],null)}""")
    p.js("openTrip('dv')")
    p.wait(5000)
    eq(len(asked), 3, 'one drive a day')
    eq(p.js("tripMiles('dv')"), 300)
    assert '300 miles' in p.g.inner_text('#v-trip .tot'), p.g.inner_text('#v-trip .tot')
    eq(p.js("Object.values(tripDays(tripLog('dv'))).map(d=>d.S.map(x=>x.n))"), [['Los Angeles', 'Lone Pine'], ['Death Valley'], ['Joshua Tree']])
    eq(p.js("document.querySelectorAll('#tmap path[stroke-dasharray]').length-document.querySelectorAll('#tmap path[stroke=\"var(--edge)\"]').length"), 0, 'no dashed line left')
    eq(p.js("tripDays([{id:'a',date:'2026-01-01',at:0,parks:['olym'],places:[{n:'Forks',c:'town',lat:47.95,lon:-124.385}]}]).a.S.length"), 1, 'a day already near its park is left alone')
    p.c.close()


@check
def one_missing_road_keeps_the_rest(b):
    """A place with no road to it doesn't cost the other drives their Google miles, and no pop-up appears."""
    p = Person(b)
    setup = """()=>{const x=blank();x.name='Isles';x.at=1;addPlan(x);commit(p=>putSeq(p.trips[0],[PARKS.cuva,PARKS.drto,PARKS.ever].map(q=>({s:stopFrom(q)}))));go('plan');window.calls=0;window.mode='island';
      const isle=q=>Math.abs(q.lat-PARKS.drto.lat)<.001;lib={Route:{computeRoutes:async o=>{calls++;if(mode==='denied'){const e=Error('denied');e.code='PERMISSION_DENIED';throw e}const P=[o.origin,...o.intermediates.map(i=>i.location),o.destination];
      return P.some(isle)?{routes:[]}:{routes:[{legs:P.slice(1).map(()=>({distanceMeters:160934,durationMillis:7200000,path:null}))}]}}}};ROADS.on=true;ROADS.leg={};$('toast').hidden=true;render()}"""
    p.js(setup)
    p.wait(1200)
    eq(p.js("segs(t2()).filter(x=>!x.air).map(x=>{const g=ROADS.leg[rk(x.a,x.b)];return g.mi>=0?g.mi:g.none?'none':'down'})"), [100, 'none', 'none', 100])
    assert p.js("$('toast').hidden"), p.g.inner_text('#toast')
    eq(p.g.inner_text('#list').count('Google has no road here'), 2)
    n = p.js('calls')
    p.go('home')
    p.wait(700)
    eq(p.js('calls'), n, 'the same drives are not asked for twice')
    p.js("()=>{go('plan');mode='denied';calls=0;ROADS.leg={};render()}")
    p.wait(1000)
    eq(p.js('calls'), 1, 'a refused key stops at once')
    assert 'Routes API' in p.g.inner_text('#foot') and p.js("$('toast').hidden")
    p.c.close()


@check
def photos_page_stays_still(b):
    """Deleting or adding photos leaves the others untouched, and a late list from the server can't bring one back."""
    p = Person(b, 'a@x.com')
    p.js(SEED)
    p.js(PICS, [JPG, 12])
    p.sign_in()
    p.wait(3500)
    p.go('photos')
    p.wait(800)
    watch = """()=>{window.seen={blank:0,back:0,low:99};window.nodes=new Map([...document.querySelectorAll('#gal .gp')].map(b=>[b.dataset.mk,b]));window.gone=new Set();
      new MutationObserver(()=>{const T=[...document.querySelectorAll('#gal .gp')];seen.low=Math.min(seen.low,T.length);for(const b of T){if(gone.has(b.dataset.mk))seen.back++;if(nodes.has(b.dataset.mk)&&(nodes.get(b.dataset.mk)!==b||!b.firstElementChild.src))seen.blank++}}).observe($('gal'),{childList:true,subtree:true})}"""
    p.js(watch)
    p.g.click('#gsel')
    for i in range(6):
        p.g.click(f'[data-gpk=q{i}]')
    p.js("for(let i=0;i<6;i++)gone.add('p q'+i)")
    p.js("window.before=COLL.map(c=>[c,Object.values(HB).length&&{docs:Object.keys(HB).filter(k=>k.startsWith(c+'/')).map(k=>{const v=cl(HB[k]);return {id:k.split('/')[1],data:()=>v}}),metadata:{fromCache:false}}])")
    p.js('offs.splice(0).forEach(f=>f())')
    p.g.click('#gsd')
    p.g.click('#qyes')
    p.wait(1500)
    eq(p.js('[hdirty.size,allPics().length]'), [0, 7])
    p.js("before.forEach(([c,s])=>hubTake(c,s))")
    p.wait(300)
    eq(p.js('[allPics().length,binned().length]'), [7, 6], 'an older list changes nothing')
    p.js('hubListen()')
    p.wait(500)
    eq(p.js('[allPics().length,binned().length]'), [7, 6], 'and the latest list agrees')
    p.js("""async()=>{for(let i=20;i<26;i++){await idb.put('img','thumbs/q'+i,{d:imgMem.get('thumbs/q8'),up:true});await hubSet('pics','p'+i,{...cl(HUB.pics.p8),id:'p'+i,photos:[{id:'q'+i,cap:'New '+i}]})}}""")
    p.wait(1500)
    eq(p.js('allPics().length'), 13)
    eq(p.js('[seen.blank,seen.back,seen.low]'), [0, 0, 7], 'photos blanked, came back, or dropped out')
    assert p.g.is_visible('#gal .blk')
    p.go('trips')
    eq(p.js("document.querySelectorAll('#v-trips [data-stab=bin]').length"), 0, 'only on the Photos page')
    p.go('photos')
    p.js("$('gmode').click()")
    p.wait(300)
    p.js("window.f0=document.querySelector('.fp');hubSet('pics','p8',{...HUB.pics.p8,photos:[{id:'q8',cap:'Changed'}]})")
    p.wait(300)
    eq(p.js("[f0.isConnected,document.querySelector('[data-mk=\"f q8\"] p').textContent]"), [True, 'A Changed'])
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
                print('      ', traceback.format_exc().strip().splitlines()[-3:][0][:200])
        b.close()
    print(f'{bad} failed' if bad else 'Everything passed')
    sys.exit(bool(bad))


if __name__ == '__main__':
    main()
