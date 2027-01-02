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
        self.g.on('pageerror', lambda e: ERRORS.append(f'{who}: {e} ' + ' '.join((getattr(e, 'stack', '') or '').split('\n')[1:4])[:300]))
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
    html = (HERE / 'index.html').read_text()
    v = {f: re.search(r'tripv2-\d+', (HERE / f).read_text())[0] for f in ('sw.js', 'phone.js', 'README.md')}
    v['index.html'] = re.search(r'name="version" content="([^"]+)', html)[1]
    eq(len(set(v.values())), 1, f'versions {v}')
    sw = (HERE / 'sw.js').read_text()
    for s in re.findall(r'<script src="([\w./-]+\.js)"', html):
        assert s.startswith('../') or (HERE / s).exists(), s + ' is missing'
        assert s == '../firebase-config.js' or f"'{s}'" in sw, s + ' is not in the offline copy'


@check
def names_are_unique(_):
    """All scripts share one space, so no name may be used twice or belong to the browser."""
    html = (HERE / 'index.html').read_text()
    code = '\n'.join((HERE / s).read_text() for s in re.findall(r'<script src="([\w-]+\.js)"', html))
    f = re.findall(r'^(?:async )?function (\w+)', code, re.M)
    twice = {n for n in f if f.count(n) > 1}
    eq(twice, set(), 'used twice')
    eq(set(f) & {'history', 'location', 'navigator', 'open', 'close', 'print', 'focus', 'scroll', 'fetch', 'status', 'name', 'alert', 'confirm'}, set(), 'owned by the browser')


@check
def nothing_private(_):
    """No keys or email addresses are in the public files."""
    for p in HERE.rglob('*'):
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
    p.js("()=>{const a=blank();a.name='Going';a.trips[0].start='2027-09-10';a.trips[0].stops=[mk(PARKS.acad)];addPlan(a);commit(p=>{p.status='next'});const d=blank();d.name='Maybe';d.trips[0].stops=[mk(PARKS.zion)];addPlan(d);openTrip(cur)}")
    p.wait()
    p.g.click('.olk [data-obk=stays]')
    p.wait()
    eq(p.js('view'), 'bookings')
    eq(p.g.inner_text('#allt'), 'Maybe', 'the way back names the trip')
    eq(p.g.locator('#v-bookings h2').first.inner_text(), 'Maybe', 'shown')
    p.g.click('#allt')
    p.wait(500)
    eq(p.js("[view,document.querySelector('#v-one h2').textContent]"), ['one', 'Maybe'])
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
    p.g.click('#h2w [data-entry=e1]')
    eq(p.g.input_value('#l-text'), 'A much longer story')
    p.g.click('#l-save')
    p.wait()
    eq(p.js('HUB.log.e1.text'), 'A much longer story')
    eq(p.js("localStorage.getItem('parks27edit')"), None)
    eq(p.g.locator('#h2w [data-entry=e1]').count(), 0, 'the reminder is gone')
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
    p.go('plans')
    p.js('srchOpen()')
    p.g.go_back()
    p.wait()
    eq(p.js("[view,!!document.querySelector('dialog[open]'),location.hash]"), ['plans', False, '#plans'])
    p.js('openEntry(HUB.log.e1)')
    p.g.fill('#l-text', 'typing')
    p.g.go_back()
    p.wait()
    eq(p.js("[view,$('qdlg').open,$('ldlg').open]"), ['plans', True, True], 'asks')
    p.g.click('#qno')
    eq(p.g.input_value('#l-text'), 'typing')
    p.js("()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
    for name in ('bxOpen()', "rcOpen('t1','2026-10-21')", 'bgOpen()'):
        p.js(name)
        p.wait(200)
        p.g.go_back()
        p.wait()
        eq(p.js("[view,!!openDlg()]"), ['plans', False], name)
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
def your_photos_are_the_covers(b):
    """A trip's cover is the photo you chose, or one you love. A deleted photo is never a cover, and a place you haven't been keeps its drawing."""
    p = Person(b)
    p.js(SEED)
    p.js(PICS, [JPG, 6])
    p.js("()=>hubSet('sights','zz',null)")
    at = "()=>coverPic('t1')?.p.id"
    p.js("duoPut('love','q4',{v:1})")
    p.wait()
    eq(p.js(at), 'q4', 'a loved photo leads')
    p.js("()=>{const L=allPics();picShow(L,L.findIndex(x=>x.p.id==='q2'))}")
    p.wait()
    p.g.click('#vcov')
    p.wait()
    eq([p.js(at), p.g.inner_text('#vcov')], ['q2', 'Trip cover'])
    p.g.click('#vlove')
    eq(p.js("[loveN('q2'),$('vlove').getAttribute('aria-pressed')]"), [1, 'true'])
    p.g.click('#vlove')
    eq(p.js("loveN('q2')"), 0)
    p.js("()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
    p.go('plans')
    eq(p.js("document.querySelector('.pt1 .cvr').dataset.img"), 'thumbs/q2')
    p.js("binMany([['pics','p2']])")
    p.wait(500)
    assert p.js(at) not in ('q2', None)
    eq(p.js("[!!parkPic('olym'),parkPic('zion')]"), [True, None])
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
    """Dragging a stop changes the day's order, and Undo puts it back."""
    p = Person(b)
    p.js(SEED)
    p.js("openTrip('t1','e1')")
    p.wait(700)
    eq(p.js('[view,bd]'), ['build', '2026-10-21'], 'a day opens from the trip')
    row = lambda n: p.g.locator(f'.bst[data-sn="{n}"] .grip')
    row('Ruby Beach').scroll_into_view_if_needed()
    x, y = row('Ruby Beach').bounding_box(), row('Forks').bounding_box()
    p.g.mouse.move(x['x'] + 8, x['y'] + 8)
    p.g.mouse.down()
    p.g.mouse.move(x['x'] + 8, x['y'] - 10, steps=3)
    p.g.mouse.move(y['x'] + 8, y['y'] - 12, steps=10)
    p.g.mouse.up()
    p.wait()
    eq(p.js('HUB.log.e1.places.map(p=>p.n)'), ['Ruby Beach', 'Forks', 'La Push'])
    p.g.click('#undo')
    p.wait()
    eq(p.js('HUB.log.e1.places.map(p=>p.n)'), ['Forks', 'La Push', 'Ruby Beach'])
    p.c.close()


@check
def plan_commit_and_undo(b):
    """An idea is changed right on its page, gets a countdown when you say yes, and goes back to ideas."""
    p = Person(b)
    p.js("()=>{const x=blank();x.name='Test loop';x.at=1;x.trips[0].start='2027-06-05';x.trips[0].stops=[mk(PARKS.zion),mk(PARKS.brca),mk(PARKS.care)];addPlan(x);openTrip(cur)}")
    p.wait(500)
    eq(p.g.inner_text('.oph'), 'An idea')
    p.g.click('[data-omenu]')
    p.g.click('#omnd [data-oedit]')
    p.wait(300)
    first = p.js("plan().trips[0].stops.map(s=>s.id)")
    p.g.click('[data-omv$="|1"] >> nth=0')
    p.wait(300)
    eq(p.js("plan().trips[0].stops.map(s=>s.id)"), [first[1], first[0], first[2]], 'moved later')
    d = p.js("plan().trips[0].stops[0].d")
    p.g.click('.stp [data-d="1"] >> nth=0')
    p.wait(200)
    eq(p.js("plan().trips[0].stops[0].d"), d + 1)
    p.g.fill('#o-name', 'Red rocks')
    p.g.fill('#o-start', '2027-06-12')
    p.g.keyboard.press('Tab')
    p.wait(200)
    eq(p.js("[plan().name,plan().trips[0].start]"), ['Red rocks', '2027-06-12'])
    p.g.click('.red .idx >> nth=2')
    p.wait(200)
    eq(p.js("plan().trips[0].stops.length"), 2)
    p.g.click('.red [data-oedit="0"]')
    p.wait(200)
    p.g.click('[data-omenu]')
    p.g.click('#omnd [data-snext]')
    p.wait(500)
    eq(p.js("plan().status"), 'next')
    p.go('home')
    t = p.g.inner_text('#h2w')
    assert 'Red rocks' in t and 'days to go' in t, t[:300]
    # It can still change once it's on the calendar, and go back to being an idea
    p.js("openTrip(cur)")
    p.wait(400)
    p.g.click('[data-omenu]')
    p.g.click('#draftall')
    p.wait(300)
    eq(p.js("gaps(plan(),planDays(plan())).e.length"), 0, 'every open day has something')
    eq(p.js("plan().status"), 'next')
    p.g.click('[data-omenu]')
    p.g.click('#omnd [data-snext]')
    p.wait(300)
    eq(p.js("plan().status"), None)
    p.go('home')
    assert 'days to go' not in p.g.inner_text('#h2w'), 'still counting down'
    p.c.close()


# ---------- on the road ----------
TRIP = """async()=>{const p=blank();p.name='Desert week';p.trips[0].start='2027-05-01';p.trips[0].stops=[mk(PARKS.zion),mk(PARKS.brca)];p.trips[0].stops.forEach(s=>s.d=3);addPlan(p);
  await hubSet('stays','s1',{id:'s1',kind:'Campsite',name:'Watchman Campground',start:iso(calc(plan().trips[0]).rows[0].a),end:iso(calc(plan().trips[0]).rows[0].b+1),conf:'WTC4471',trip:cur,pa:'Springdale, UT',note:'Site B12',t1:'14:00'});
  const k=plan().trips[0].stops[0].k;commit(p=>{const s=p.trips[0].stops[0];s.x={u1:{n:'Canyon Overlook',c:'hike',lat:37.213,lon:-112.94,w:1,o:1,note:'Bring the headlamp'}};p.status='next'});return [iso(calc(plan().trips[0]).rows[0].a+1),cur]}"""


@check
def today_view(b):
    """During a trip Home and the trip's page are about today: what's next, tonight's stay with its number, and saving the day at night."""
    p = Person(b, phone=True)
    day, pid = p.js(TRIP)
    p.wait()
    p.go('home')
    eq(p.g.locator('.now').count(), 0, 'months before')
    p.g.clock.set_fixed_time(day + 'T15:00:00')
    p.js("go('story')")
    p.go('home')
    t = p.g.inner_text('#h2w')
    for want in ('Day ', 'Canyon Overlook', 'Watchman Campground', 'WTC4471', 'Site B12', 'Sunset'):
        assert want in t, f'{want} is not on Today: {t[:500]}'
    assert 'How was today?' not in t, 'too early to ask'
    # Something small goes straight onto today, and can be taken back
    p.g.click('#plusb')
    p.g.fill('#bx-t', 'A bear by the creek')
    eq(p.js("BX.type"), 'day')
    p.g.click('#bx-go')
    p.wait(300)
    eq(p.js("(e=>[e.length,e[0].date,e[0].trip,/^[0-9]+:[0-9]+ [ap]\\.m\\.\\. A bear by the creek$/.test(e[0].text)])(entries())"), [1, day, pid, True])
    p.g.click('#undo')
    p.wait(300)
    eq(p.js('entries().length'), 0)
    p.g.clock.set_fixed_time(day + 'T20:30:00')
    p.js("openTrip(nowTrip())")
    p.wait(300)
    assert 'How was today?' in p.g.inner_text('#v-one')
    p.g.click('#v-one [data-rc]')
    p.wait(500)
    eq(p.js("[$('rcd').open,RCP.date,RCP.R.some(r=>r.n==='Canyon Overlook'),RCP.bed.n]"), [True, day, True, 'Watchman Campground'])
    p.g.fill('#rc-t', 'Headlamps in the tunnel, then the whole canyon.')
    p.g.fill('#rc-a', 'The ranger who waved.')
    p.g.click('#rc-go')
    p.wait(600)
    e = p.js("d=>{const e=entries().find(e=>e.date===d);return [e.text,e.places.map(x=>x.n).includes('Canyon Overlook'),e.parks,e.bed.n]}", day)
    eq(e, ['Headlamps in the tunnel, then the whole canyon.', True, ['zion'], 'Watchman Campground'])
    eq(p.js("[duoL('say').length,duoL('ask').length,$('rcd').open]"), [1, 1, False])
    assert 'How was today?' not in p.g.inner_text('#v-one'), 'it stops asking'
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
    official = []
    p.c.route('https://www.nps.gov/npgallery/**', lambda r: (official.append(1), r.fulfill(body=b'\xff\xd8' + b'0' * 3000, content_type='image/jpeg', headers={'access-control-allow-origin': '*'}))[1])
    _, pid = p.js(TRIP)
    p.go('guide')
    p.g.locator('[data-pk]').first.click()
    p.g.wait_for_function('!packing&&Object.keys(PKS).length===1', timeout=90000)
    n = p.js('[...packTiles(plan())].length')
    assert 100 < n < 4000, f'{n} maps for two parks'
    eq(len(set(asked)), n, 'each map once')
    assert 'Ready for no signal' in p.g.inner_text('#v-guide')
    eq(p.js('[bmHave.size,bmTrip(plan()).flatMap(bmOf).every(m=>bmHave.has(m.id))]'), [len(official), True], "the parks' official maps come along")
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
    eq(p.js('[tileHave.size,Object.keys(PKS).length,bmHave.size]'), [0, 0, 0], 'removed')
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
    assert 'Were you here' not in p.g.inner_text('.bday') and 'nearby' not in p.g.inner_text('.bday'), 'nothing is suggested'
    p.g.locator('#b-n').press_sequentially('Lone Pine', delay=30)
    p.g.click('#sgl0 [data-fni]')
    p.wait()
    p.g.click('[data-bzz="2"]')
    p.wait()
    eq(p.js("(e=>[e.bed.n,e.places.map(p=>p.n)])(dayDoc('2023-03-04'))"), ['Lone Pine', ['Los Angeles, CA', 'Santa Monica Pier', 'Lone Pine']], 'where you slept stays in the list')
    eq(p.js("[document.querySelectorAll('.bst').length,document.querySelector('.bmn[aria-pressed=true]').dataset.bzz]"), [3, '2'])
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
    eq(p.js("(e=>[e.title,e.places.map(p=>p.n),e.bed.n,e.out,e.parks])(dayDoc('2023-03-05'))"), ['Lone Pine to Mosaic Canyon', ['Alabama Hills', 'Mosaic Canyon', 'Stovepipe Wells Hotel'], 'Stovepipe Wells Hotel', 'Sunrise at the Alabama Hills\nWalked Mosaic Canyon', ['deva']])
    p.g.click('#b-allo')
    p.g.fill('#b-all', 'Day 1: Flew in and drove to Lone Pine.\n\nDay 3: Zabriskie Point, then home.')
    p.g.click('#b-allgo')
    p.wait()
    eq(p.js("['2023-03-04','2023-03-05','2023-03-06'].map(d=>dayDoc(d).text.slice(0,12))"), ['Day 1: Flew ', 'Slept at Sto', 'Day 3: Zabri'])
    p.js("openTrip('dv')")
    p.wait()
    t = p.g.inner_text('#v-one')
    assert 'Slept at Stovepipe Wells Hotel' in t and 'Lone Pine to Mosaic Canyon' in t, t[:500]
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
    p.g.locator('#gal [data-photo]').first.click()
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
    assert '300 driven' in p.g.inner_text('#v-one .ohd') or '300 miles' in p.g.inner_text('#v-one .ohd'), p.g.inner_text('#v-one .ohd')
    eq(p.js("Object.values(tripDays(tripLog('dv'))).map(d=>d.S.map(x=>x.n))"), [['Los Angeles', 'Lone Pine'], ['Death Valley'], ['Joshua Tree']])
    eq(p.js("document.querySelectorAll('#onmap path[stroke-dasharray]').length-document.querySelectorAll('#onmap path[stroke=\"var(--edge)\"]').length"), 0, 'no dashed line left')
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
      new MutationObserver(()=>{const T=[...document.querySelectorAll('#gal .gp')];seen.low=Math.min(seen.low,T.length);for(const b of T){if(gone.has(b.dataset.mk))seen.back++;if(nodes.has(b.dataset.mk)&&(nodes.get(b.dataset.mk)!==b||!b.querySelector('img').src))seen.blank++}}).observe($('gal'),{childList:true,subtree:true})}"""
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


GOOGLE = r"""(()=>{const E=Math.PI/180;class LatLng{constructor(a,b){if(typeof a==='object'){b=a.lng;a=a.lat}this.a=+a;this.b=+b}lat(){return this.a}lng(){return this.b}}
class Bus{addListener(k,f){(this.l??={})[k]=[...(this.l?.[k]||[]),f];return {remove(){}}}fire(k,e){for(const f of this.l?.[k]||[])f(e)}}
class Map1 extends Bus{constructor(el,o){super();window.gmaps=(window.gmaps||0)+1;el.style.position||='relative';this.el=el;el.dataset.gm=1;this.o=o;this.c=o.center;this.z=o.zoom;(window.gall??=[]).push(this);(window.gopts??=[]).push(o)}
  k(){return 256*2**this.z/360}y(la){return Math.log(Math.tan(Math.PI/4+la*E/2))/E}la(y){return (2*Math.atan(Math.exp(y*E))-Math.PI/2)/E}
  px(p){const W=this.el.clientWidth,H=this.el.clientHeight;return {x:W/2+(p.lng()-this.c.lng)*this.k(),y:H/2-(this.y(p.lat())-this.y(this.c.lat))*this.k()}}
  un(q){const W=this.el.clientWidth,H=this.el.clientHeight;return new LatLng(this.la(this.y(this.c.lat)-(q.y-H/2)/this.k()),this.c.lng+(q.x-W/2)/this.k())}
  fitBounds(b){if(b.north===undefined)return;const W=this.el.clientWidth||600,H=this.el.clientHeight||400;this.c={lat:this.la((this.y(b.north)+this.y(b.south))/2),lng:(b.east+b.west)/2};this.z=Math.log2(Math.min((W-80)/(b.east-b.west),(H-80)/(this.y(b.north)-this.y(b.south)))*360/256);setTimeout(()=>this.fire('idle'))}
  getCenter(){return new LatLng(this.c)}getZoom(){return this.z}setZoom(z){this.z=z;setTimeout(()=>this.fire('idle'))}panTo(c){this.c=c;setTimeout(()=>this.fire('idle'))}
  getBounds(){const W=this.el.clientWidth,H=this.el.clientHeight,a=this.un({x:0,y:H}),b=this.un({x:W,y:0});return {getNorthEast:()=>b,getSouthWest:()=>a}}}
class OverlayView{static preventMapHitsFrom(){}setMap(m){this.m=m;const d=document.createElement('div');d.style.cssText='position:absolute;inset:0;pointer-events:none';this.d=d;setTimeout(()=>{m.el.append(d);this.onAdd();this.draw()})}getPanes(){return {overlayMouseTarget:this.d}}getProjection(){const m=this.m;if(!this.d.isConnected)return null;const f=p=>m.px(p);return {fromLatLngToContainerPixel:f,fromLatLngToDivPixel:f,fromContainerPixelToLatLng:q=>m.un(q)}}}
class Polyline{constructor(o){this.o=o;(window.glines??=[]).push(o)}setMap(){}}class LatLngBounds{extend(){}}class Point{constructor(x,y){this.x=x;this.y=y}}
class Route{static async computeRoutes(o){(window.gasks??=[]).push(o);const P=[o.origin,...(o.intermediates||[]).map(i=>i.location),o.destination];return {routes:[{legs:P.slice(1).map((b,i)=>{const a=P[i];return {distanceMeters:100*1609.344,durationMillis:72e5,path:[a,{lat:(a.lat+b.lat)/2+.2,lng:(a.lng+b.lng)/2},b]}})}]}}}
const GP=[['gMosaic','Mosaic Canyon Trailhead','Stovepipe Wells, CA 92328, USA',36.5718,-117.1441,['hiking_area','point_of_interest']],['gZab','Zabriskie Point','Death Valley, CA 92328, USA',36.42,-116.8112,['tourist_attraction','point_of_interest']],['gGolden','Golden Canyon','Death Valley, CA 92328, USA',36.4206,-116.8469,['hiking_area']],['gInn','The Inn at Death Valley','Death Valley, CA 92328, USA',36.4567,-116.8386,['hotel','lodging']],['gCorn','Corn Palace','Mitchell, SD 57301, USA',43.7146,-98.0258,['museum']]];
class AutocompleteSessionToken{}class AutocompleteSuggestion{static async fetchAutocompleteSuggestions(o){(window.gtyped??=[]).push(o);if(window.gdeny)throw Error('REQUEST_DENIED: Places API (New) is not enabled');return {suggestions:GP.filter(x=>x[1].toLowerCase().includes(o.input.toLowerCase())).map(x=>({placePrediction:{placeId:x[0],mainText:{text:x[1]},secondaryText:{text:x[2]},types:x[5],distanceMeters:16093,toPlace:()=>new Place({id:x[0]})}}))}}}
class Place{constructor(o){this.id=o.id;this.x=GP.find(x=>x[0]===o.id)||GP[4]}static async searchByText(o){(window.gtexts??=[]).push(o);if(window.gdeny)throw Error('REQUEST_DENIED');return {places:GP.filter(x=>o.textQuery.toLowerCase().split(' ').some(w=>w.length>3&&x[1].toLowerCase().includes(w))).map(x=>Object.assign(new Place({id:x[0]}),{displayName:x[1],formattedAddress:x[2],location:new LatLng(x[3]+(window.gshift||0),x[4]),types:x[5]}))}}
  async fetchFields(){(window.gdetails??=[]).push(this.id);const x=this.x;this.displayName=x[1];this.formattedAddress=x[2];this.location=new LatLng(x[3]+(window.gshift||0),x[4]);this.types=x[5];this.rating=4.3;this.userRatingCount=9000;this.websiteURI='https://cornpalace.com'}}
const L={maps:{Map:Map1,Polyline},routes:{Route},places:{Place,AutocompleteSuggestion,AutocompleteSessionToken}};window.google={maps:{importLibrary:async n=>L[n],Map:Map1,OverlayView,LatLng,LatLngBounds,Point,Polyline}};window.__gmready()})()"""
WIKI = [('Mount Rushmore', 43.879, -103.459, 'National memorial in South Dakota', 90000), ('Wall Drug', 43.993, -102.241, 'Roadside attraction and museum', 9000), ('Devils Tower', 44.59, -104.715, 'National monument in Wyoming', 60000),
        ('Dull House', 43.9, -102.3, 'Historic house in South Dakota', 100), ('Pictured Rocks Overlook', 46.56, -86.31, 'Scenic overlook in Michigan', 20000)]


def outside(p, roads=True):
    """Stands in for Google, the road service and Wikipedia."""
    cors = {'access-control-allow-origin': '*'}
    p.c.route('https://maps.googleapis.com/**', lambda r: r.fulfill(body=GOOGLE, content_type='text/javascript'))
    p.osrm, p.wiki = [], []
    p.c.route('https://www.nps.gov/npgallery/**', lambda r: r.fulfill(body=b'\xff\xd8' + b'0' * 3000, content_type='image/jpeg', headers=cors))

    def road(r):
        p.osrm.append(r.request.url)
        if not roads:
            return r.fulfill(status=503, body='')
        r.fulfill(body=json.dumps({'code': 'Ok', 'routes': [{'distance': 160934.4, 'duration': 7200, 'geometry': '_p~iF~ps|U_ulLnnqC_mqNvxq`@'}]}), content_type='application/json', headers=cors)

    def wiki(r):
        u = urlparse(r.request.url).query
        p.wiki.append(u)
        m = re.search(r'nearcoord%3A(\d+)km%2C([-\d.]+)%2C([-\d.]+)', u)
        if not m:
            return r.fulfill(body='{}', content_type='application/json', headers=cors)
        la, lo = float(m[2]), float(m[3])
        hit = [{'pageid': i, 'title': n, 'coordinates': [{'lat': a, 'lon': o}], 'description': d, 'pageviews': {'x': v}} for i, (n, a, o, d, v) in enumerate(WIKI) if abs(a - la) < .5 and abs(o - lo) < .7]
        r.fulfill(body=json.dumps({'query': {'pages': hit}}), content_type='application/json', headers=cors)
    p.c.route('https://router.project-osrm.org/**', road)
    p.c.route('https://en.wikipedia.org/**', wiki)
    p.c.route('https://en.wikivoyage.org/**', lambda r: r.fulfill(body='{"query":{"pages":[]}}', content_type='application/json', headers=cors))


@check
def google_key_is_shared(b):
    """The key moves to the shared settings once, then works for the other person, and never leaves in a backup."""
    a = Person(b, 'a@x.com')
    outside(a)
    a.js("gset(GK,'KEY_abc-1')")
    a.g.reload()
    a.wait(800)
    a.sign_in()
    a.wait(1500)
    a.go('settings')
    a.js("stab='maps';render()")
    a.g.click('#gsay #gshr')
    a.wait(2500)
    eq(a.js("[SET.gkey,gget(GK),GS.on]"), ['KEY_abc-1', '', True])
    z = Person(b, 'z@x.com')
    outside(z)
    z.sign_in()
    z.wait(2500)
    eq(z.js('[SET.gkey,GS.on]'), ['KEY_abc-1', True], 'the other person gets it')
    z.js("()=>{window.saved='';file=async(n,d)=>{saved=[].concat(d).join('')}}")
    z.js('backup()')
    z.wait(500)
    assert 'KEY_abc' not in z.js('saved') and 'log' in z.js('saved'), 'key in the backup'
    a.js("gstop(true)")
    a.wait(2500)
    eq([a.js('gkey()'), z.js('gkey()')], ['', ''], 'removed for both')
    a.c.close()
    z.c.close()


@check
def google_draws_every_route(b):
    """With a key, the day maps, guide and planner use Google's map and roads, and share a few maps."""
    p = Person(b)
    outside(p)
    p.js(SEED)
    p.js("""async()=>{const pl=(n,lat,lon)=>({n,c:'poi',lat,lon});for(let i=2;i<11;i++)await hubSet('log','e'+i,{id:'e'+i,date:'2026-10-'+(20+i),title:'Day '+i,text:'x',parks:[],place:'',places:[pl('A'+i,47+i/10,-124),pl('B'+i,47.3+i/10,-123.6)],lat:null,lon:null,trip:'t1',by:'A',photos:[]});gset(GK,'K');gAuto()}""")
    p.wait(800)
    p.js("openTrip('t1')")
    p.wait(1200)
    assert p.g.is_visible('#onmapw .gbig') and not p.g.is_visible('#onmap'), 'the trip map is not Google'
    for i in (1, 5, 9):
        p.js(f"openTrip('t1','e{i}')")
        p.wait(700)
        assert p.js("!!document.querySelector('#b-map .gmb svg .dpin')"), f'day {i} has no Google map'
    assert p.js('GD.length') <= 5 and p.js('gmaps') <= 6, p.js('gmaps')
    p.js("()=>{const x=blank();x.name='West';x.at=1;addPlan(x);commit(p=>putSeq(p.trips[0],[PARKS.badl,PARKS.wica].map(q=>({s:stopFrom(q)}))));go('plan')}")
    p.wait(1500)
    assert p.g.is_visible('#gmap') and p.js('glines.at(-1).path.length') == 3, 'planner has no Google roads'
    p.go('guide')
    p.wait(900)
    assert p.g.is_visible('#gomapw .gbig')
    p.js("gm_authFailure()")
    p.wait(700)
    assert p.g.is_visible('#gomap') and not p.g.is_visible('#gomapw .gbig'), 'no way back when Google refuses'
    p.c.close()


@check
def parks_sort_themselves(b):
    """Picking parks in any order gives the shortest drive, until you move one yourself."""
    p = Person(b)
    p.js("()=>{const x=blank();x.name='West';x.at=1;addPlan(x);go('plan');for(const k of ['yell','badl','glac','wica'])miss(k)}")
    eq(p.js("bestOrder(t2()).save<1"), True)
    p.js("moveRow(t2().stops[0].k,4)")
    order = p.js("t2().stops.map(s=>s.id)")
    p.js("miss('thro')")
    eq([k for k in p.js("t2().stops.map(s=>s.id)") if k != 'thro'], order, 'your own order is kept')
    p.c.close()


@check
def along_the_way(b):
    """The second step finds landmarks and cities near the route, looks around where you pull it, and adds them."""
    for google in (False, True):
        p = Person(b)
        outside(p, roads=False)
        if google:
            p.js("()=>{gset(GK,'K');gAuto()}")
            p.wait(600)
        p.js("()=>{const x=blank();x.name='West';x.at=1;x.trips[0].start='2027-06-01';addPlan(x);commit(p=>putSeq(p.trips[0],[PARKS.badl,PARKS.wica].map(q=>({s:stopFrom(q)}))));go('plan')}")
        p.wait(500)
        p.g.click('a[href="#way"] >> text=Next')
        p.g.wait_for_function("view==='way'&&WY.left===0&&WY.cells.size>10", timeout=30000)
        p.wait(500)
        t = p.g.inner_text('#wl')
        assert 'Wall Drug' in t and 'Mount Rushmore' in t and 'Dull House' not in t, t[:600]
        eq(p.js("WM.mode"), 'g' if google else 'o')
        assert p.js("wayItems().some(x=>x.c==='town')"), 'no cities'
        eq(p.js("wayItems().filter(x=>/Rushmore|Indianapolis/.test(x.n)).length"), 1, 'the same place twice, or the city you leave from')
        n, m0 = len(p.wiki), p.js('stats(plan()).mi')
        p.g.locator('.wc', has_text='Mount Rushmore').locator('button', has_text='Quick stop').click()
        p.wait(1500)
        eq(p.js("seqOf(t2()).map(a=>(a.s||a.v).n)").count('Mount Rushmore'), 1)
        assert p.js('stats(plan()).mi') >= m0 and 'Mount Rushmore' in p.g.text_content('.wst')
        assert len(p.wiki) - n < 12, 'looked everything up again'
        # pull the route up toward Devils Tower
        p.js("WM.fitTo(WM.round({lat:43.7,lon:-103.4}));WM.draw()")
        p.wait(400)
        at = p.js("(()=>{const r=WM.el.getBoundingClientRect(),e=[...document.querySelectorAll('.wrt')].find(e=>{const l=wayPath().L[+e.dataset.l];return l.b.n==='Wind Cave'}),s=e.getPointAtLength(e.getTotalLength()*.5);return [r.left+s.x,r.top+s.y]})()")
        p.g.mouse.move(*at)
        p.g.mouse.down()
        p.g.mouse.move(at[0] - 30, at[1] - 60, steps=6)
        p.g.mouse.up()
        p.g.wait_for_function("WY.area&&WY.left===0", timeout=20000)
        p.wait(500)
        assert p.g.is_visible('#w-area'), 'nothing opened where the route was dropped'
        p.js("lookAt({lat:44.5,lon:-104.6})")
        p.g.wait_for_function("WY.left===0", timeout=20000)
        p.wait(400)
        assert 'Devils Tower' in p.g.inner_text('#w-area')
        p.g.locator('#w-area .wc', has_text='Devils Tower').locator('button', has_text='Stay the night').click()
        p.wait(600)
        assert 'Devils Tower' in p.js("t2().stops.map(s=>s.n)")
        if google:
            p.js("gPoi('ChIJx',{lat:43.71,lon:-98.02})")
            p.wait(400)
            assert 'Corn Palace' in p.g.inner_text('.wmp .spc')
            p.g.locator('.wmp .spc [data-wadd]').first.click()
            p.wait(400)
            assert 'Corn Palace' in p.js("seqOf(t2()).map(a=>(a.s||a.v).n)")
        p.c.close()


@check
def the_trip_says_what_to_do_next(b):
    """A planned trip names one next thing. Doing it brings up the one after, until every night has a bed and every day a plan."""
    p = Person(b)
    outside(p, roads=False)
    day, pid = p.js(TRIP)
    p.js("openTrip(cur)")
    p.wait(500)
    eq(p.g.locator('#v-one .nx1 .b.go').count(), 1, 'one main button')
    seen = [p.g.inner_text('#v-one .nx1 h3')]
    for _ in range(40):
        if p.js("needs(tripOf(cur)).length") == 0:
            break
        # Whatever it asks for, do it: a bed for each night, something for each day
        p.js("""()=>{const t=tripOf(cur),b=needs(t)[0].b,D=planDays(t.plan),id=(b[1].match(/data-(?:obed|dk)="([^"]+)/)||[])[1],d=D.find(x=>x.id===id);if(!d)throw Error(b[1]);
          if(/obed/.test(b[1]))return hubSet('stays','n'+id,{id:'n'+id,kind:'Lodging',name:'Inn '+d.n,start:iso(d.d),end:iso(d.d+1),conf:'',trip:cur,pa:'',note:''});putX(d.r.s.k,newId(),{n:'Walk '+d.n,c:'hike',w:d.w??0,o:1})}""")
        p.wait(150)
        if p.js("needs(tripOf(cur)).length"):
            seen.append(p.g.inner_text('#v-one .nx1 h3'))
    eq(p.js("needs(tripOf(cur)).length"), 0, 'it never runs out: ' + ' / '.join(seen))
    assert len(set(seen)) == len(seen) >= 3, seen
    assert 'All set' in p.g.inner_text('#v-one .nx1')
    p.c.close()


@check
def google_maps_are_sharp(b):
    """Google maps use the sharp kind, with a map ID for custom colors only when one is saved."""
    p = Person(b)
    outside(p)
    p.js("()=>{gset(GK,'K');gAuto()}")
    p.wait(500)
    p.js("()=>{const x=blank();x.at=1;addPlan(x);miss('badl');go('plan')}")
    p.wait(600)
    eq(p.js("(o=>[o.renderingType,'mapId' in o,'styles' in o,'isFractionalZoomEnabled' in o])(gopts[0])"), ['VECTOR', False, False, False])
    p.js("()=>{gopen();$('gmid').value='abcdef123456';gSave()}")
    p.wait(300)
    eq(p.js("[SET.gmid,gOpts({}).mapId]"), ['abcdef123456'] * 2)
    p.c.close()


DV = """async()=>{await hubSet('past','dv',{id:'dv',name:'Death Valley',start:'2023-03-04',end:'2023-03-06',parks:['deva'],url:'',note:''});const P=(n,c,lat,lon)=>({n,c,lat,lon}),e=(id,date,places,bed)=>hubSet('log',id,{id,date,title:'',text:'We walked Mosaic Canyon.',parks:['deva'],place:'',places,bed,lat:null,lon:null,trip:'dv',by:'A',photos:[]});
  await e('e1','2023-03-04',[P('Alabama Hills','poi',36.606,-118.12)],P('Lone Pine','town',36.606,-118.063));await e('e2','2023-03-05',[P('Mosaic Canyon','poi',36.571,-117.144),P('Dantes View','poi',36.2206,-116.7265),P('Badwater Basin','poi',36.2461,-116.8185)],null)}"""


@check
def stops_can_be_changed(b):
    """Pressing a stop opens Google's search, and one press on a match changes it."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js("()=>{gset(GK,'K');gAuto()}")
    p.wait(500)
    p.js("openTrip('dv','e2')")
    p.wait(700)
    press = lambda n: p.g.click(f'.bst[data-sn="{n}"] .bnm')
    press('Dantes View')
    p.wait(400)
    eq(p.js("[$('xdlg').open,PE.mode,$('xt2').textContent,!!document.querySelector('#xmap [data-gm]'),$('fx-osm').hidden]"), [True, 'g', 'Change Dantes View', True, True])
    p.g.locator('#fx-q').press_sequentially('zabr', delay=30)
    p.g.click('.xr')
    p.wait(400)
    eq(p.js("[$('xdlg').open,HUB.log.e2.places.map(p=>p.n),HUB.log.e2.places[1].g,HUB.log.e2.places[1].lat]"), [False, ['Mosaic Canyon', 'Zabriskie Point', 'Badwater Basin'], 'gZab', 36.42], 'typed, pressed once, saved')
    p.g.click('#undo')
    p.wait()
    eq(p.js("HUB.log.e2.places.map(p=>p.n)"), ['Mosaic Canyon', 'Dantes View', 'Badwater Basin'])
    # Fix this pin searches Google by name and shows Google's map
    p.js("fixOpen('e2',0,true)")
    p.wait(500)
    eq(p.js("[document.querySelector('.xr b').textContent,!!document.querySelector('#xmap [data-gm]'),document.querySelectorAll('#xmap [data-xpin]').length]"), ['Mosaic Canyon Trailhead', True, 2])
    p.g.click('.xr')
    p.wait(400)
    eq(p.js("(x=>[x.n,x.g,x.q])(HUB.log.e2.places[0])"), ['Mosaic Canyon Trailhead', 'gMosaic', 'Mosaic Canyon'], 'the words you wrote still link to it')
    # A landmark on Google's map, then a spot of your own
    press('Badwater Basin')
    p.wait(300)
    p.js("PE.g.fire('click',{placeId:'gGolden',latLng:new google.maps.LatLng(36.42,-116.84),stop(){}})")
    p.wait(300)
    eq(p.js("[$('fx-n').value,FX.g,$('fx-k').value]"), ['Golden Canyon', 'gGolden', 'hike'])
    p.js("PE.g.fire('click',{latLng:new google.maps.LatLng(36.4,-116.8)})")
    p.g.click('#fx-save')
    p.wait(300)
    eq(p.js("(x=>[x.n,x.g,x.lat])(HUB.log.e2.places[2])"), ['Golden Canyon', None, 36.4], 'your own spot is yours')
    # Another day, and back
    press('Golden Canyon')
    p.g.select_option('#fx-day', '2023-03-06')
    p.wait(400)
    eq(p.js("[HUB.log.e2.places.length,dayDoc('2023-03-06','dv').places.map(p=>p.n)]"), [2, ['Golden Canyon']])
    p.g.click('#undo')
    p.wait(300)
    eq(p.js("[HUB.log.e2.places.length,dayDoc('2023-03-06','dv')===undefined]"), [3, True])
    p.c.close()


@check
def places_are_added_without_a_window(b):
    """The add box on a day stays open for the next one, and Google's suggestions save in one press."""
    p = Person(b, phone=True)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js("()=>{gset(GK,'K');gAuto()}")
    p.wait(500)
    p.js("openTrip('dv','e1')")
    p.wait(500)
    for word in ('zabris', 'golden'):
        p.g.locator('#b-n').press_sequentially(word, delay=30)
        p.g.wait_for_selector('#sgl0 [data-fni]')
        assert 'Google Maps' in p.g.locator('#sgl0').inner_text(), 'Google is credited'
        p.g.click('#sgl0 [data-fni]')
        p.wait(300)
    eq(p.js("[HUB.log.e1.places.map(p=>p.n),HUB.log.e1.parks,!!$('b-n'),$('xdlg').open]"), [['Alabama Hills', 'Zabriskie Point', 'Golden Canyon', 'Lone Pine'], ['deva'], True, False])
    # Without Google the boxes still work
    p.js("()=>{gdeny=true;openBuild('dv','2023-03-05')}")
    p.wait(300)
    p.g.locator('#b-n').press_sequentially('lone pine', delay=20)
    p.g.click('#sgl0 [data-fni]')
    p.wait(300)
    eq(p.js("[HUB.log.e2.places.at(-1).n,HUB.log.e2.places.at(-1).g,gfWhy()]"), ['Lone Pine', None, 'refused'])
    p.c.close()


@check
def notes_find_the_right_spots(b):
    """Places read from your notes land where they belong: official names, misspellings, names shared by many towns, and pins that were wrong before."""
    p = Person(b)
    outside(p)
    def f(n, la, lo, st, k='tourism', v='attraction', city=''):
        return {'geometry': {'coordinates': [lo, la]}, 'properties': {'name': n, 'osm_key': k, 'osm_value': v, 'city': city, 'state': st, 'countrycode': 'US'}}
    KNOWN = [(('rushmore',), [f('Mount Rushmore National Memorial', 43.879, -103.459, 'South Dakota')]),
             (('wall drug',), [f('Wall', 43.99, -102.24, 'South Dakota', 'place', 'town'), f('Wall Drug Store', 43.993, -102.241, 'South Dakota', 'shop', 'yes', 'Wall')]),
             (('hoh',), [f('Hoh Rainforest', 47.861, -123.935, 'Washington')]),
             (('rubby', 'ruby beach'), [f('Ruby Beach', 27.9, -82.8, 'Florida', 'natural', 'beach'), f('Ruby Beach', 47.711, -124.414, 'Washington', 'natural', 'beach')]),
             (("sully's",), [f("Sully's Drive-In", 33.1, -96.1, 'Texas', 'amenity', 'fast_food'), f("Sully's Drive-In", 47.95, -124.39, 'Washington', 'amenity', 'fast_food', 'Forks')]),
             (('creekside',), [f('Creekside Restaurant', 40.0, -105.2, 'Colorado', 'amenity', 'restaurant'), f('Creekside Restaurant', 47.612, -124.374, 'Washington', 'amenity', 'restaurant')])]

    def answer(r):
        q = parse_qs(urlparse(r.request.url).query).get('q', [''])[0].lower()
        r.fulfill(body=json.dumps({'features': next((v for k, v in KNOWN if any(x in q for x in k)), [])}), content_type='application/json', headers={'access-control-allow-origin': '*'})
    p.c.route('https://photon.komoot.io/**', answer)
    p.js("hubSet('past','wa',{id:'wa',name:'Coast',start:'2026-10-20',end:'2026-10-26',parks:['olym'],url:'',note:''})")
    r = p.js("""async()=>{const K={...dayKnown('wa','2026-10-21'),wake:null},x=(n,c,near,gp)=>({n,c,near,gp,lat:null,lon:null,w:n}),L=[x('Mount Rushmore','hist','Keystone, South Dakota'),x('Wall Drug','shop','Wall, South Dakota'),x('Hoh Rain Forest','poi','Forks, Washington'),x('Rubby Beach','beach','Forks, Washington',{lat:47.7,lon:-124.4}),x("Sully's Drive In",'food','Forks, WA'),x('Creekside Restaurant','food',''),x('Tiny Secret Cove','poi','',{lat:47.68,lon:-124.38})];await pinDay(L,K);return L.map(x=>[+x.lat.toFixed(1),+x.lon.toFixed(1),!!x.ap])}""")
    eq(r, [[43.9, -103.5, False], [44, -102.2, False], [47.9, -123.9, False], [47.7, -124.4, False], [48, -124.4, False], [47.6, -124.4, False], [47.7, -124.4, True]])
    assert p.js("pnScore('Mount Rushmore','Mount Rushmore National Memorial')>.8&&pnScore('Kalaloch Lodge','Kalaloch Campground')<.72&&pnScore('Wall Drug','Wall')<.8")
    # A pin that was put in the wrong part of the country is offered its right spot
    p.sign_in()
    p.js("""()=>{SET.gem=true;SET.rk='k';fb.ask=async q=>{window.asked=q;return JSON.stringify({title:'The coast',overnight:'',outline:[],starts:[],items:[{name:'Ruby Beach',quote:'Ruby Beach',kind:'beach',status:'visited',near:'Forks, Washington',find:'Ruby Beach, WA',lat:47.71,lng:-124.41,hike:false,miles:0}]})}}""")
    p.js("hubSet('log','w1',{id:'w1',date:'2026-10-21',title:'x',text:'Walked Ruby Beach.',parks:[],place:'',places:[{n:'Ruby Beach',c:'beach',lat:27.9,lon:-82.8}],lat:null,lon:null,trip:'wa',by:'A',photos:[]})")
    p.js("openBuild('wa','2026-10-21')")
    p.g.click('#b-read')
    p.g.wait_for_function("JR.R&&!document.querySelector('#j-keep').disabled", timeout=20000)
    assert 'moves its pin' in p.g.inner_text('#j-out'), p.g.inner_text('#j-out')
    p.g.click('#j-keep')
    p.wait(500)
    eq(p.js("(e=>[e.places.length,e.places[0].lat])(dayDoc('2026-10-21'))"), [1, 47.711])
    assert p.js("/lat and lng/.test(asked.system)&&/Trip dates/.test(asked.text)")
    p.c.close()


@check
def day_builder_works_like_the_planner(b):
    """Filling in a day: add between stops, miles between them, and the shortest order."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js("()=>{gset(GK,'K');gAuto()}")
    p.wait(500)
    p.js("openBuild('dv','2023-03-05')")
    p.wait(1500)
    eq(p.js("[...document.querySelectorAll('[data-leg]')].map(x=>x.textContent)"), ['100 miles, 2 hr'] * 3)
    assert p.js("document.querySelector('#b-map .gmb').clientHeight") > 200, 'the day map has no height'
    assert '300 miles' in p.g.inner_text('#b-tot'), p.g.inner_text('#b-tot')
    p.g.click('[data-bins="1"]')
    p.g.locator('#b-n').press_sequentially('zabr', delay=30)
    p.g.click('#sgl0 [data-fni]')
    p.wait(300)
    eq(p.js("[dayDoc(bd).places.map(p=>p.n),bIns]"), [['Mosaic Canyon', 'Zabriskie Point', 'Dantes View', 'Badwater Basin'], 2])
    p.g.click('[data-bins="x"]')
    p.g.click('.bnm >> nth=2')
    p.g.locator('#fx-q').press_sequentially('golden', delay=30)
    p.g.click('.xr')
    p.wait(300)
    eq(p.js("dayDoc(bd).places.map(p=>p.n)"), ['Mosaic Canyon', 'Zabriskie Point', 'Golden Canyon', 'Badwater Basin'])
    p.js("putDay({places:[3,0,2,1].map(i=>dayDoc(bd).places[i])})")
    p.wait(300)
    p.g.click('#b-mr summary')
    p.g.click('[data-bshort]')
    p.wait(300)
    eq(p.js("dayDoc(bd).places[0].n"), 'Mosaic Canyon')
    p.g.click('#undo')
    p.wait(300)
    eq(p.js("dayDoc(bd).places[0].n"), 'Badwater Basin')
    p.g.click('[data-bnight]')
    p.wait(200)
    p.g.locator('#fx-q').press_sequentially('inn at', delay=30)
    p.g.click('.xr')
    p.wait(300)
    eq(p.js("[bd,HUB.log.e1.bed.n]"), ['2023-03-05', 'The Inn at Death Valley'], 'last night changes without leaving the day')
    p.c.close()


@check
def google_positions_stay_fresh(b):
    """A Google place's position is asked for again before Google's 30 days are up. Its ID is kept."""
    p = Person(b)
    outside(p)
    p.js(DV)
    p.js("async()=>{const e=HUB.log.e2;await hubSet('log','e2',{...e,places:[{n:'Zabriskie Point',c:'poi',lat:36.42,lon:-116.8112,g:'gZab',gt:GF.now()-27},{n:'Golden Canyon',c:'hike',lat:36.1,lon:-116.8,g:'gGolden',gt:GF.now()-2}]});window.gshift=.01;gset(GK,'K');gAuto()}")
    p.wait(500)
    p.js('gFresh()')
    p.wait(500)
    eq(p.js("[gdetails,HUB.log.e2.places.map(p=>p.lat),HUB.log.e2.places[0].gt===GF.now()]"), [['gZab'], [36.43, 36.1], True])
    p.c.close()


NPS_DATA = {'visitorcenters': [{'name': 'Furnace Creek Visitor Center', 'description': '<p>Exhibits and a film.</p>', 'latitude': '36.4617', 'longitude': '-116.8656', 'operatingHours': [{'name': 'x', 'standardHours': {d: '8:00AM - 5:00PM' for d in ('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday')}, 'exceptions': []}]}],
            'campgrounds': [{'name': 'Texas Springs Campground', 'latitude': '36.46', 'longitude': '-116.85', 'campsites': {'totalSites': '92'}, 'fees': [{'cost': '16.00'}], 'accessibility': {}, 'numberOfSitesReservable': '0'}],
            'thingstodo': [{'title': 'Sunrise at Zabriskie Point', 'shortDescription': 'Golden badlands at first light.', 'latitude': '36.42', 'longitude': '-116.811', 'activities': [], 'duration': '1 Hour', 'url': 'https://www.nps.gov/x'}]}


def park_service(p):
    p.c.route('https://developer.nps.gov/**', lambda r: r.fulfill(body=json.dumps({'total': '1', 'data': next((v for k, v in NPS_DATA.items() if k in r.request.url), [])}), content_type='application/json', headers={'access-control-allow-origin': '*'}))
    p.js("()=>{SET.nps='TESTKEY1234'}")


@check
def park_opens_over_any_page(b):
    """A park's details open over the page you're on, with live hours and campgrounds, and closing them leaves you there."""
    for phone in (False, True):
        p = Person(b, phone=phone)
        outside(p)
        geocoder(p)
        p.js(DV)
        park_service(p)
        p.js("openTrip('dv')")
        p.wait(500)
        p.g.click('#v-one [data-info=deva] >> nth=0')
        p.wait(900)
        t = p.g.inner_text('#more')
        for w in ('What to see', 'Things to do', 'Where to stay in the park', 'Visitor centers', 'Zabriskie Point', '92 sites, $16 a night', '8:00 a.m. to 5:00 p.m.', 'Golden badlands'):
            assert w in t, w
        eq(p.js("[view,$('pkd').open,$('pkd').scrollWidth-$('pkd').clientWidth<=0,document.querySelectorAll('#more .bmx').length,document.querySelectorAll('#more .smp,#pkmap,[data-kfull]').length]"), ['one', True, True, 1, 0], 'only the official map')
        p.g.click('[data-been="deva|Artists Drive"]')
        p.wait(300)
        assert p.js("Object.values(HUB.sights).some(s=>s.n==='Artists Drive'&&s.park==='deva')&&!document.querySelector('[data-been=\"deva|Artists Drive\"]')")
        p.g.fill('#pn-deva', 'Try the Racetrack')
        p.g.keyboard.press('Tab')
        p.wait(200)
        eq(p.js('HUB.parks.deva.note'), 'Try the Racetrack')
        p.g.click('#pk-x')
        p.wait(200)
        eq(p.js("[view,$('pkd').open,info]"), ['one', False, None])
        p.js("openPark('deva')")
        p.wait(300)
        p.g.go_back()
        p.wait(400)
        eq(p.js("[view,$('pkd').open]"), ['one', False], 'Back closes it too')
        p.c.close()


@check
def old_park_packs_give_back_space(b):
    """Maps saved for a single park by earlier versions are cleared. A trip's own saved maps and the official maps stay."""
    p = Person(b)
    outside(p)
    geocoder(p)
    _, pid = p.js(TRIP)
    eq(p.js("""async pid=>{const c=await caches.open(MAPC),t=[...packTiles(P[pid])][0],x='14/1/1';for(const k of [t,x]){await c.put(topoUrl(k),new Response('x'));tileHave.add(k)}await bmGet(bmOf('hosp')[0]);
      PKS={[pid]:{at:1,n:1,bytes:1},'park:hosp':{at:1,n:1,bytes:1}};packKeep();await packOld();return [Object.keys(PKS).length,tileHave.has(t),tileHave.has(x),!!await c.match(topoUrl(x)),bmHave.has(bmOf('hosp')[0].id)]}""", pid), [1, True, False, False, True])
    p.c.close()


@check
def places_are_a_living_list(b):
    """Everywhere you've been is on the Map's Places list. Names, notes and photos can be changed there, and places added, hidden and brought back."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js("hubSet('hikes','h1',{id:'h1',n:'Golden Canyon',park:'deva',date:'2023-03-05',trip:'dv',mi:3,rate:4,url:'',note:'',by:'A'})")
    p.js("()=>{M2.tab='places';go('atlas')}")
    p.wait(600)
    names = "[...document.querySelectorAll('.atls .atr b')].map(x=>x.textContent).sort()"
    eq(p.js(names), ['Alabama Hills', 'Badwater Basin', 'Dantes View', 'Golden Canyon', 'Mosaic Canyon'])
    p.g.click('.kds [data-atkd=hike]')
    eq(p.js(names), ['Golden Canyon'], 'one kind at a time')
    eq(p.js("M2.items.filter(x=>x.t==='place').map(x=>x.n)"), [], 'a hike with no spot is not on the map')
    p.g.click('.kds .chip >> nth=0')
    # Renaming changes the trip too, and the words you wrote still link
    p.g.click('.atr:has-text("Mosaic Canyon")')
    p.wait(300)
    p.g.click('.atc [data-sgopen]')
    p.g.fill('#e-n', 'Mosaic Canyon Trail')
    p.g.select_option('#e-k', 'hike')
    p.g.fill('#e-note', 'Go early')
    p.g.click('#e-save')
    p.wait(300)
    eq(p.js("(s=>[HUB.log.e2.places[0].n,HUB.log.e2.places[0].c,HUB.log.e2.places[0].q,s.doc.note])(sightList().find(s=>/Mosaic/.test(s.n)))"), ['Mosaic Canyon Trail', 'hike', 'Mosaic Canyon', 'Go early'])
    p.g.click('#undo')
    p.wait(300)
    eq(p.js("[HUB.log.e2.places[0].n,Object.keys(HUB.sights).length]"), ['Mosaic Canyon', 0])
    # A new one, with a photo of its own
    p.js("()=>{M2.sel='';atPanel()}")
    p.g.click('#sg-add')
    p.g.fill('#e-n', 'Ubehebe Crater')
    p.g.select_option('#e-park', 'deva')
    jpg = p.js("()=>{const c=document.createElement('canvas');c.width=60;c.height=40;c.getContext('2d').fillRect(0,0,60,40);return c.toDataURL('image/jpeg').split(',')[1]}")
    import base64
    p.g.set_input_files('#e-file', {'name': 'a.jpg', 'mimeType': 'image/jpeg', 'buffer': base64.b64decode(jpg)})
    p.g.wait_for_selector('#e-pics .on')
    p.g.click('#e-save')
    p.wait(500)
    eq(p.js("(s=>[s.n,s.park,!!s.doc.own,s.own.length,sgShots(s)[0].id===s.doc.pic])(sightList().find(s=>/Ubehebe/.test(s.n)))"), ['Ubehebe Crater', 'deva', True, 1, True])
    # Hiding one, and bringing it back
    p.js("()=>sgEdit(sightList().find(s=>s.n==='Dantes View'))")
    p.g.click('#e-del')
    p.wait(300)
    assert p.js("!sightList().some(s=>s.n==='Dantes View')&&HUB.log.e2.places.length===3")
    p.g.click('.atx [data-atkd="!"]')
    eq(p.js(names), ['Dantes View'])
    p.g.click('[data-unh]')
    p.g.click('#e-del')
    p.wait(300)
    assert p.js("sightList().some(s=>s.n==='Dantes View')")
    # A park's page leads to the places inside it
    p.js("()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());M2.q='Death Valley';M2.kd='';atPanel()}")
    eq(p.js(names), ['Badwater Basin', 'Dantes View', 'Golden Canyon', 'Mosaic Canyon', 'Ubehebe Crater'])
    p.c.close()


@check
def home_answers_one_question(b):
    """Home leads with the next trip and its next step. What the other person added, a day to look back on, the park of the day and the parks left follow."""
    p = Person(b)
    outside(p)
    geocoder(p)
    eq(p.js("!!document.querySelector('#h2w .bgc')"), True, 'a new site offers to start from photos')
    day, pid = p.js(TRIP)
    p.js(DV)
    p.js("()=>{gset('parks27me','Matt');hubSet('log','w1',{id:'w1',date:'2023-03-06',title:'Last light',text:'Slow drive out.',parks:['deva'],place:'',places:[],lat:null,lon:null,trip:'dv',by:'Jen',photos:[]})}")
    p.go('story')
    p.go('home')
    p.wait(300)
    t = p.g.inner_text('#h2w')
    for w in ('Desert week', 'Lately from Jen', 'Last light', 'Park of the day', 'of 64 parks'):
        assert w.lower() in t.lower(), (w, t[:600])
    eq(p.g.locator('#h2w .b.go').count(), 1, 'one main button')
    eq(p.js("isSeen(document.querySelector('.pod2 [data-info]').dataset.info)"), False, 'the park of the day is one still to see')
    one = p.g.inner_text('.pod2 h3')
    p.g.click('.pod2 [data-pod]')
    assert p.g.inner_text('.pod2 h3') != one
    p.g.click('.pod2 [data-info]')
    p.wait(300)
    eq(p.js("$('pkd').open"), True)
    p.g.click('#pk-x')
    days = set()
    for _ in range(4):
        days.add(p.js("document.querySelector('.back .bkp[data-day]').dataset.day"))
        p.g.click('.back [data-bkn]')
        p.wait(100)
    assert len(days) >= 2, days
    eq(p.js("[...document.querySelectorAll('#nav a')].map(a=>a.textContent)"), ['Home', 'Trips', 'Map', 'Story'])
    p.g.click('.news .nwr')
    p.wait(400)
    assert p.js("view!=='home'||!!openDlg()"), 'what she added opens'
    p.c.close()


@check
def sheet_and_layers_on_a_phone(b):
    """On a phone the panel has three heights, layers turn off and stay off, and another part of the country is one choice away."""
    p = Person(b, phone=True)
    outside(p)
    p.js(DV)
    p.js(ALBUM)
    p.go('atlas')
    p.wait(700)
    H = lambda: p.js("$('atp').offsetHeight/$('v-atlas').clientHeight")
    mid = H()
    assert .4 < mid < .5, mid
    box = p.g.locator('#atg').bounding_box()
    for to, ok in ((60, lambda h: h > .85), (650, lambda h: h < .2)):
        box = p.g.locator('#atg').bounding_box()
        p.g.mouse.move(box['x'] + 100, box['y'] + 10)
        p.g.mouse.down()
        p.g.mouse.move(box['x'] + 100, to, steps=6)
        p.wait(350)
        p.g.mouse.up()
        p.wait(450)
        assert ok(H()), (to, H())
    p.g.click('#atl [data-lay=parks]')
    p.wait(300)
    eq(p.js("M2.items.some(x=>x.t==='park')"), False)
    p.g.reload()
    p.wait(900)
    p.go('atlas')
    p.wait(400)
    eq(p.js("[M2.items.some(x=>x.t==='park'),M2.items.some(x=>x.t==='photo')]"), [False, True], 'the choice is kept')
    p.g.click('#atl [data-lay=parks]')
    p.wait(300)
    p.g.select_option('#at-r', 'hi')
    p.wait(300)
    eq(p.js("[ATM.reg,ATM.L.map(x=>x.n).sort()]"), ['hi', ['Haleakalā', 'Hawaiʻi Volcanoes']])
    p.c.close()


@check
def map_stories_and_favorites(b):
    """A marker shows a card, the card opens its story, and the game ranks favorites for each of you."""
    p = Person(b)
    outside(p)
    p.js(DV)
    p.js("()=>{M2.tab='places';go('atlas')}")
    p.wait(700)
    assert p.js("(a=>a.left>=$('atm').getBoundingClientRect().right-1)($('atp').getBoundingClientRect())"), 'the map, then the list'
    k = p.js("sightList().find(s=>s.n==='Badwater Basin').key")
    p.js("k=>atPick('place:'+k)", k)
    p.wait(1800)
    eq(p.g.inner_text('.atc h2'), 'Badwater Basin')
    assert p.js("(a=>a[0]>0&&a[1]>0&&a[0]<ATM.w&&a[1]<ATM.h)(ATM.at(ATM.L.find(s=>s.key===ATM.on).u))"), 'the place is in view'
    p.g.click('.atc [data-story]')
    eq(p.g.inner_text('#pst-t'), 'Badwater Basin')
    assert p.g.locator('.psv li').count() == 1 and p.g.locator('.psl li').count(), 'a visit and places close by'
    p.g.click('#pst-x')
    p.g.click('[data-atback]')
    p.g.click('[data-pgame]')
    for _ in range(6):
        p.g.click('.pgc >> nth=0')
        p.wait(650)
    eq(p.js("[HUB.picks.me.n,pgRanks()[0].L.length>=3]"), [6, True])
    p.js("""()=>{const r={};sightList().forEach((s,i)=>r[s.key]=[900+i*40,4]);return hubSet('picks','uzz',{id:'uzz',by:'Jen',n:20,r})}""")
    p.js("()=>{PG.tab='ours';pgDraw()}")
    assert 'You both love' in p.g.inner_text('#pgm-b') and 'Jen' in p.g.inner_text('#pgm-b')
    p.g.click('#pgm-x')
    # A park's card, its photos or drawing, and the way into its page
    p.js("atPick('park:'+ids.find(k=>!isSeen(k)))")
    p.wait(500)
    assert 'Not yet' in p.g.inner_text('.atc')
    p.g.click('.atc [data-info]')
    p.wait(400)
    eq(p.js("[$('pkd').open,view]"), [True, 'atlas'])
    p.c.close()


@check
def the_list_follows_the_map(b):
    """Moving the map narrows the Places list, trips show as lines, and a place with no spot can be given one, even a hike."""
    p = Person(b)
    outside(p)
    p.js(DV)
    p.js("""()=>{hubSet('hikes','h9',{id:'h9',n:'Lost Ridge Trail',park:'olym',date:'2024-05-02',trip:'',mi:3,rate:4,url:'',note:'',by:'A'});
      hubSet('log','l9',{id:'l9',date:'2024-05-03',title:'',text:'We saw Ghost Falls and Rialto.',parks:['olym'],place:'',places:[{n:'Ghost Falls',c:'poi',lat:null,lon:null},{n:'Rialto Beach',c:'beach',lat:47.92,lon:-124.64}],lat:null,lon:null,trip:'',by:'A',photos:[]});
      hubSet('sights','s9',{id:'s9',n:'Lost Cove',c:'beach',lat:null,lon:null,park:'',date:'',note:'',pic:'',own:1,by:'A'});M2.tab='places'}""")
    p.js("()=>{M2.lay.delete('parks');go('atlas')}")
    p.wait(900)
    assert p.js("ATM.R.length>0&&ATM.R.some(t=>t.runs.length)"), 'trips are drawn on the map'
    n = p.g.locator('.atls .atr').count()
    eq(n, p.js('sightList().length'))
    q = p.js("(r=>[r.x+r.width/2,r.y+r.height/2])(document.querySelector('.am.many:not([hidden])').getBoundingClientRect())")
    w0 = p.js("ATM.v.w")
    p.g.mouse.click(*q)   # a real press, so the marker has to survive it
    p.wait(1900)
    assert p.js("ATM.v.w") < w0 and 0 < p.g.locator('.atls .atr').count() < n, p.g.locator('.atls .atr').count()
    assert ' of ' in p.g.inner_text('#atb > .m')
    box = p.js("(r=>[r.x+r.width/2,r.y+r.height/2])($('atm').getBoundingClientRect())")
    p.g.mouse.move(*box)
    w0 = p.js("ATM.v.w")
    p.g.mouse.wheel(0, 200)
    p.wait(700)
    assert p.js("ATM.v.w") > w0 and p.js("scrollY") == 0, 'the wheel zooms the map, not the page'
    if p.g.locator('[data-atall]').count():
        p.g.click('[data-atall]')
    p.wait(900)
    eq(p.g.locator('.atls .atr').count(), n)
    for left in (3, 2, 1):
        assert p.g.inner_text('.atx [data-lost]').startswith(f'{left} place') if not p.js("$('lod').open") else True
        if not p.js("$('lod').open"):
            p.g.click('.atx [data-lost]')
        eq(p.g.locator('#lod-b li').count(), left)
        p.g.click('[data-lostfind] >> nth=0')
        p.js("()=>{fixSet({lat:47.8,lon:-123.9});return fixSave()}")
        p.wait(500)
    eq(p.js("[$('lod').open,lostL().length,document.querySelectorAll('.atx [data-lost]').length]"), [False, 0, 0])
    eq(p.js("sightList().filter(s=>/Lost|Ghost/.test(s.n)).map(s=>s.lat)"), [47.8] * 3)
    eq(p.js("HUB.log.l9.places[0].lat"), 47.8)
    p.c.close()


@check
def title_bar_stays_and_every_map_zooms(b):
    """The title bar holds still while you scroll, and the wheel zooms the map under the cursor on each page."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js(ALBUM)
    p.g.set_viewport_size({'width': 1300, 'height': 800})
    for v, bar in (('photos', 'gtop'),):
        p.go(v)
        p.wait(700)
        p.js("document.body.style.minHeight='4000px'")
        p.js("scrollTo(0,600)")
        p.wait(300)
        r = p.js("b=>[document.querySelector('header').getBoundingClientRect().top,document.querySelector('header').getBoundingClientRect().bottom,$(b).getBoundingClientRect().top]", bar)
        assert r[0] == 0 and abs(r[1] - r[2]) < 2, (v, r)
        p.js("document.body.style.minHeight=''")

    def wheel(sel, size):
        p.js("s=>document.querySelector(s).scrollIntoView({block:'center'})", sel)
        p.wait(400)
        q = p.js("s=>(r=>[r.x+r.width/2,r.y+r.height/2])(document.querySelector(s).getBoundingClientRect())", sel)
        p.g.mouse.move(*q)
        p.g.mouse.wheel(0, 200)
        p.wait(500)
        a = p.js(size)
        p.g.mouse.wheel(0, -200)
        p.wait(500)
        assert p.js(size) < a, (sel, a, p.js(size))
    p.js("openTrip('dv')")
    p.wait(400)
    wheel('#onmap', "MV.onmap[2]")
    p.js("()=>{const x=blank();x.name='Z';x.at=1;x.trips[0].stops=[mk(PARKS.zion)];addPlan(x);go('plan')}")
    wheel('#map', "vb[2]")
    p.js("openBuild('dv')")
    p.js("()=>{bd=bDays(tripOf(bt)).find(d=>dayDoc(d)?.places.length);render()}")
    p.wait(500)
    wheel('#b-map .dm', "(e=>e._k==='p'?(e._p||e._p0)[2]:1/(e._z||e._v).k)(document.querySelector('#b-map .dm'))")
    p.c.close()


@check
def fields_never_share_a_name(b):
    """Every box on the site has its own id, so a note typed in one window is never read from another."""
    p = Person(b)
    outside(p)
    p.js(DV)
    p.js("()=>{const x=blank();x.name='Z';x.at=1;x.trips[0].stops=[mk(PARKS.zion)];addPlan(x);go('plan')}")
    p.js("()=>select(t2().stops[0].k)")
    p.wait(200)
    p.js("()=>sgEdit(sightList().find(s=>s.n==='Badwater Basin'))")
    p.g.fill('#e-note', 'Lowest point')
    p.g.select_option('#e-k', 'hist')
    p.g.click('#e-save')
    p.wait(300)
    eq(p.js("(s=>[s.doc.note,s.c])(sightList().find(s=>s.n==='Badwater Basin'))"), ['Lowest point', 'hist'])
    eq(p.js("[t2().stops[0].n,t2().stops[0].note]"), ['Zion', ''], 'the plan is left alone')
    seen = set()
    for v in ('home', 'atlas', 'one', 'plans', 'wiz', 'plan', 'way', 'days', 'guide', 'bookings', 'photos', 'story', 'settings'):
        p.go(v)
        p.wait(120)
        seen |= set(p.js("()=>{const m={};for(const e of document.querySelectorAll('[id]'))m[e.id]=(m[e.id]||0)+1;return Object.keys(m).filter(k=>m[k]>1)}"))
    eq(seen, set())
    p.c.close()


@check
def pages_fit_every_screen(b):
    """No page runs off the side, from a small phone to a wide desktop, and the title bar stays one line on a laptop."""
    for phone, sizes in ((True, ((320, 640), (390, 844))), (False, ((768, 1024), (844, 390), (1024, 768), (1280, 720), (1920, 1080)))):
        p = Person(b, phone=phone)
        outside(p)
        geocoder(p)
        p.js(DV)
        p.js(ALBUM)
        p.js("()=>{const x=blank();x.name='Z';x.at=1;x.trips[0].stops=[mk(PARKS.zion),mk(PARKS.brca)];addPlan(x)}")
        for w, h in sizes:
            p.g.set_viewport_size({'width': w, 'height': h})
            for v in ('home', 'parks', 'trips', 'plans', 'wiz', 'plan', 'way', 'days', 'tour', 'guide', 'bookings', 'photos', 'sights', 'settings'):
                p.go(v)
                p.wait(120)
                assert p.js("document.documentElement.scrollWidth-innerWidth") <= 0, (v, w)
            p.js("openTrip('dv')")
            p.wait(150)
            assert p.js("document.documentElement.scrollWidth-innerWidth") <= 0, ('trip', w)
            if w >= 1024:
                assert p.js("document.querySelector('header').offsetHeight") < 80, w
            p.go('photos')
            p.wait(500)
            if w < 960:
                assert p.js("$('gmapw').hidden||$('gmapw').getBoundingClientRect().bottom<=$('gal').getBoundingClientRect().top+2"), ('the map sits above the photos', w)
        p.c.close()


@check
def trip_wizard_makes_an_outline(b):
    """Eight questions lead to outlines that fit the days, and the chosen one becomes a plan with something on every day."""
    for phone in (False, True):
        p = Person(b, phone=phone)
        outside(p)
        geocoder(p)
        p.go('plans')
        p.g.click('#v-plans [data-wizgo]')
        p.g.click('[data-wz="where sw"]')
        p.g.click('[data-wz=next]')
        p.g.click('[data-wz="must bibe"]')
        p.g.click('[data-wz=next]')
        p.g.click('[data-wz="when 10"]')
        p.g.click('[data-wz=next]')
        p.g.click('[data-wz="day 1"]')
        for _ in range(3):
            p.g.click('[data-wz=next]')
        p.g.click('[data-wz="like h"]')
        p.g.click('[data-wz=next]')
        p.g.click('[data-wz="sleep rv"]')
        p.g.click('[data-wz=next]')
        p.g.wait_for_selector('.wzk', timeout=30000)
        R = p.js("WZ.out.map(x=>[x.c.days,x.ks.includes('bibe'),new Set(x.ks).size===x.ks.length,x.t.start.slice(5,7)])")
        assert len(R) >= 2 and all(r[0] <= 11 and r[1] and r[2] and r[3] == '11' for r in R), R
        eq(p.js("[document.querySelectorAll('.wzo2>li').length===WZ.out[0].c.days,document.documentElement.scrollWidth-innerWidth]"), [True, 0])
        n = p.js("WZ.out[0].ks.length")
        p.js("scrollTo(0,0)")
        p.g.click('[data-wz=save]')
        p.wait(400)
        eq(p.js("[view,t2().stops.length]"), ['plan', n])
        eq(p.js("planDays(plan()).filter(d=>d.kind==='stop'&&!dayItems(d).length).length"), 0)
        p.c.close()


@check
def national_parks_show_in_gold(b):
    """The first day a trip reaches a park it gets a gold row in the stop list. The planner shows parks in gold too."""
    p = Person(b)
    outside(p)
    p.js("""()=>{hubSet('past','gp',{id:'gp',name:'Gold',start:'2024-06-01',end:'2024-06-03',parks:['olym'],url:'',note:''});
      const e=(i,d,P,parks)=>hubSet('log',i,{id:i,date:d,title:'',text:'x',parks,place:'',places:P,lat:null,lon:null,trip:'gp',by:'A',photos:[]});
      e('g1','2024-06-01',[{n:'Port Angeles',c:'town',lat:48.118,lon:-123.43},{n:'Hurricane Ridge',c:'poi',lat:47.97,lon:-123.498}],['olym']);e('g2','2024-06-02',[{n:'Hoh Rain Forest',c:'poi',lat:47.86,lon:-123.935}],['olym'])}""")
    p.js("openBuild('gp','2024-06-01')")
    p.wait(300)
    eq(p.js("[...document.querySelectorAll('.bstl>li')].map(x=>x.querySelector('.gdn,.bnm b').textContent.trim())"), ['Port Angeles', 'Olympic National Park', 'Hurricane Ridge'])
    assert 'first visit' in p.g.inner_text('.gold')
    p.js("openBuild('gp','2024-06-02')")
    p.wait(300)
    eq(p.js("[document.querySelectorAll('.gold.thin').length,document.querySelectorAll('.gold:not(.thin)').length]"), [1, 0])
    p.g.click('.gold [data-bpk]')
    eq(p.js("HUB.log.g2.parks"), [])
    p.js("()=>{const x=blank();x.name='Z';x.at=1;x.trips[0].start='2027-05-01';x.trips[0].stops=[mk(PARKS.zion)];x.trips[0].stops[0].d=2;addPlan(x);go('plan')}")
    p.wait(300)
    eq(p.js("document.querySelectorAll('.st.gpk').length"), 1)
    p.js("()=>{dk=planDays(plan()).find(d=>d.kind==='stop').id;go('days')}")
    p.wait(300)
    assert 'Zion' in p.g.inner_text('#dday .gold')
    p.c.close()


@check
def phone_tabs_all_fit(b):
    """Four sections and a + sit along the bottom of a phone, and the labels fit on small screens."""
    p = Person(b, phone=True)
    eq(p.js("[...document.querySelectorAll('#tabbar>*')].map(x=>x.textContent.trim()||x.getAttribute('aria-label'))"), ['Home', 'Trips', 'Add something', 'Map', 'Story'])
    for k, v in (('mem', 'story'), ('atlas', 'atlas'), ('trips', 'plans'), ('home', 'home')):
        p.g.click(f'#tabbar [data-tab={k}]')
        p.wait(700)
        eq(p.js("[view,document.querySelector('#tabbar [aria-current]').dataset.tab]"), [v, k])
    p.js(DV)
    p.go('story')
    p.g.click('#v-story .seg a:text("Photos")')
    p.wait(700)
    eq(p.js("[view,document.querySelector('#tabbar [aria-current]').dataset.tab]"), ['photos', 'mem'])
    for w in (430, 393, 375, 320):
        p.g.set_viewport_size({'width': w, 'height': 700})
        p.wait(150)
        eq(p.js("(L=>L.every((r,i)=>r.left>=0&&r.right<=innerWidth&&(!i||r.left>=L[i-1].right+2)))([...document.querySelectorAll('#tabbar>*')].map(x=>{const g=document.createRange();g.selectNodeContents(x.lastChild);return g.getBoundingClientRect()}))"), True, f'labels touch at {w}')
    # Nothing in the top bar sits on the name, signed in or out. Signing out is in Settings.
    clear = "()=>{const r=document.createRange(),h=document.querySelector('header h1');r.selectNodeContents(h);const f=document.querySelector('#find').getBoundingClientRect().left;return [h.querySelector('svg').getBoundingClientRect().right<=f,getComputedStyle(h).fontSize==='0px'||r.getBoundingClientRect().right<=f,document.documentElement.scrollWidth<=innerWidth]}"
    for who in ('out', 'in'):
        if who == 'in':
            p.sign_in()
        for w in (430, 390, 375, 320):
            p.g.set_viewport_size({'width': w, 'height': 700})
            p.wait(150)
            eq(p.js(clear), [True] * 3, f'top bar at {w}, signed {who}')
    eq(p.g.is_visible('#sign'), False)
    p.g.click('#gear')
    p.wait(300)
    eq(p.js('view'), 'settings')
    eq(p.g.is_visible('[data-signout]'), True)
    # Old links still land somewhere sensible
    for old, new in (('trips', 'plans'), ('parks', 'atlas'), ('sights', 'atlas'), ('log', 'plans')):
        p.js("h=>{location.hash=h}", old)
        p.wait(300)
        eq(p.js('view'), new, old)
    p.c.close()


@check
def tablets_get_their_own_tabs(b):
    """A tablet held upright has tabs along the bottom. Held sideways they run down the side, clear of the page."""
    p = Person(b, phone=True)
    for w, h, side in ((820, 1180, False), (1180, 820, True), (844, 390, True), (1366, 1024, True)):
        p.g.set_viewport_size({'width': w, 'height': h})
        p.wait(250)
        for v in ('home', 'photos', 'plans', 'parks'):
            p.go(v)
            eq(p.js("(t=>[getComputedStyle($('nav')).display,t.height>t.width,document.documentElement.scrollWidth<=innerWidth,[...document.querySelectorAll('#tabbar>*')].every(x=>{const r=x.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.height>=44})&&[...document.querySelectorAll('#tabbar>*')].every((x,i,A)=>{if(!i)return true;const a=A[i-1].getBoundingClientRect(),c=x.getBoundingClientRect();return c.top>=a.bottom-1||c.left>=a.right-1})])($('tabbar').getBoundingClientRect())"), ['none', side, True, True], f'{v} at {w}x{h}')
            if side:
                assert p.js("document.querySelector('main').getBoundingClientRect().left>=$('tabbar').getBoundingClientRect().right-1"), v
    p.c.close()


@check
def trip_rewind_tells_the_story(b):
    """A past trip plays back as one tall page: its miles, a route that draws as you scroll, its parks, photos and words, and a picture at the end."""
    for phone in (False, True):
        p = Person(b, phone=phone)
        outside(p)
        geocoder(p)
        p.js(DV)
        p.js(ALBUM)
        p.js("async()=>{await hubSet('hikes','h1',{id:'h1',n:'Golden <b>Canyon',park:'deva',date:'2023-03-05',trip:'dv',mi:3,rate:4,url:'',note:'',by:'A'});openTrip('dv')}")
        p.wait(300)
        p.g.click('#v-one [data-rewind]')
        p.wait(900)
        K = p.js("[...document.querySelectorAll('.rws')].map(s=>s.dataset.rw)")
        eq([K[0], K[-1]], ['open', 'end'])
        for k in ('miles', 'route', 'parks', 'stops', 'hikes', 'photos', 'who'):
            assert k in K, (k, K)
        eq(p.js("[$('rw-b').scrollWidth<=innerWidth,document.querySelectorAll('#rw-b b b').length]"), [True, 0])
        # The line grows with the scroll, and every stop is lit by the end
        at = "f=>{const s=document.querySelector('[data-rw=route]');$('rw-b').style.scrollSnapType='none';$('rw-b').scrollTop=s.offsetTop+(s.offsetHeight-innerHeight)*f}"
        drawn = "[...document.querySelectorAll('#rw-l path')].reduce((n,x)=>n+(x.getAttribute('d')?x.getTotalLength():0),0)"
        seen = []
        for f in (0.2, 0.6, 1):
            p.js(at, f)
            p.wait(250)
            seen.append(p.js(drawn))
        assert seen[0] < seen[1] < seen[2], seen
        eq(p.js("document.querySelectorAll('#rw-p g:not(.on)').length"), 0)
        assert p.js("$('rw-day').innerText.includes(N(tripMiles('dv')))"), 'the count ends on the trip total'
        p.js("$('rw-b').scrollTop=document.querySelector('[data-rw=miles]').offsetTop")
        p.wait(2200)
        eq(p.js("document.querySelector('[data-rw=miles] .rwn').textContent===N(tripMiles('dv'))"), True)
        # The picture is real and can be saved
        p.js("$('rw-b').scrollTop=1e6")
        p.wait(900)
        assert p.js("RW.blob&&RW.blob.type==='image/png'&&RW.blob.size>20000"), 'no picture'
        if not phone:
            with p.g.expect_download() as d:
                p.g.click('#rw-save')
            eq(d.value.suggested_filename, 'death-valley-rewind.png')
        p.g.click('#rw-x')
        p.wait(200)
        eq(p.js("[$('rwd').open,$('rw-b').children.length,view]"), [False, 0, 'one'])
        p.c.close()


@check
def story_reads_like_one(b):
    """The Story runs from the newest trip back: words from both of you, photos that open, the totals, and only the loved ones when asked."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js(ALBUM)
    p.js("""async()=>{gset('parks27me','Matt');for(const [i,by,t] of [['s1','Jen','The salt crunched.'],['s2','Matt','Hotter than the car said.']])await hubSet('duo',i,{id:i,k:'say',ref:'2023-03-05',trip:'dv',date:'2023-03-05',text:t,by})}""")
    p.go('story')
    p.wait(500)
    eq(p.js("[...document.querySelectorAll('.chd h2')].map(x=>x.textContent)"), ['Olympic', 'Death Valley'])
    t = p.g.inner_text('#v-story')
    for w in ('The salt crunched.', 'Jen', 'Hotter than the car said.', 'We walked', 'Slept at Lone Pine', 'Since 2023', '2 trips', '37 photos'):
        assert w in t, (w, t[:500])
    p.g.click('#ch-dv [data-pday] >> nth=0')
    p.wait(300)
    eq(p.js("[$('vdlg').open,GV.L.length]"), [True, 7], "that day's photos")
    p.g.click('#vlove')
    p.g.click('#vclose')
    p.g.click('[data-stl]')
    p.wait(300)
    eq(p.js("[document.querySelectorAll('#v-story .chp').length,document.querySelectorAll('#v-story [data-pday]').length]"), [1, 1], 'only the loved one')
    p.g.click('[data-stl]')
    p.g.click('#ch-dv .sdt .lk >> nth=0')
    p.wait(400)
    eq(p.js("[view,bt]"), ['build', 'dv'], 'a day opens from its name')
    for w in (1100, 1400, 1900):
        p.g.set_viewport_size({'width': w, 'height': 800})
        p.go('photos')
        p.wait(300)
        eq(p.js("""()=>{const q=s=>document.querySelector('#gtop '+s).getBoundingClientRect(),h=q('h2'),t=q('.seg'),r=q('#padd'),mid=x=>(x.top+x.bottom)/2,W=$('gtop').getBoundingClientRect();return [Math.abs(mid(h)-mid(t))<8,Math.abs(mid(h)-mid(r))<8,t.left-h.right<30&&t.left>h.right,W.right-r.right<20]}"""), [True] * 4, f'photos bar at {w}')
    p.c.close()


@check
def one_page_for_each_trip(b):
    """A trip keeps one page from idea to memory. Its days never move, and what each day shows changes as it goes by."""
    for phone in (False, True):
        p = Person(b, phone=phone)
        outside(p)
        geocoder(p)
        day, pid = p.js(TRIP)
        p.js(DV)
        p.js("()=>{const x=blank();x.name='Someday';x.at=1;x.trips[0].stops=[mk(PARKS.glac)];addPlan(x)}")
        p.go('plans')
        eq(p.js("[[...document.querySelectorAll('#v-plans .cov h3')].map(x=>x.textContent),[...document.querySelectorAll('.idr h3')].map(x=>x.textContent),[...document.querySelectorAll('.pt1 h4')].map(x=>x.textContent)]"), [['Desert week'], ['Someday'], ['Death Valley']], 'all your trips at once')
        p.g.click('#v-plans .cov .hit')
        p.wait(900)
        eq(p.js('[view,cur,phase(tripOf(tv))]'), ['one', pid, 'ahead'])
        assert 'Canyon Overlook' in p.g.inner_text('.dys')
        total = p.js("planDays(plan()).length")
        p.g.click('.dys [data-dk]:has-text("Canyon Overlook")')
        p.wait(400)
        eq(p.js("[view,document.querySelectorAll('.dstr button,.dstr a').length]"), ['days', total], 'every day is one press away')
        p.g.click('#allt')
        p.wait(700)
        eq(p.js('view'), 'one')
        # The same page on the road, and after
        p.g.clock.set_fixed_time(day + 'T10:00:00')
        p.js('render()')
        eq(p.js("[phase(tripOf(tv)),!!document.querySelector('.now'),document.querySelectorAll('.dy.td').length]"), ['now', True, 1])
        p.g.clock.set_fixed_time('2027-06-20T10:00:00')
        p.js('render()')
        assert 'Did you go?' in p.g.inner_text('#v-one')
        p.g.click('#v-one [data-took]')
        p.wait(600)
        eq(p.js("[phase(tripOf(tv)),isSeen('zion'),document.querySelectorAll('#v-one .nx1').length]"), ['done', True, 0])
        assert 'waiting for you' in p.g.inner_text('.dys')
        p.g.click('.dys .gap [data-rc]')
        p.wait(500)
        eq(p.js("$('rcd').open"), True)
        p.js("d=>rcOpen(tv,d)", day)
        p.wait(400)
        eq(p.js("[RCP.R.map(r=>[r.n,r.why]),RCP.bed?.n]"), [[['Zion', 'Your plan'], ['Canyon Overlook', 'Your plan']], 'Watchman Campground'], 'the plan is the first guess')
        p.g.click('#rc-x')
        p.js("openTrip('dv')")
        p.wait(400)
        t = p.g.inner_text('#v-one')
        assert 'We walked Mosaic Canyon.' in t and 'Slept at Lone Pine' in t, t[:500]
        p.g.click('[data-dayd="dv|2023-03-05"]')
        p.wait(400)
        eq(p.js("[view,bd]"), ['build', '2023-03-05'])
        eq(p.js('document.documentElement.scrollWidth<=innerWidth'), True)
        p.c.close()


TIMELINE = [
    {'startTime': '2023-03-04T17:10:00.000-08:00', 'endTime': '2023-03-05T08:05:00.000-08:00', 'visit': {'topCandidate': {'placeLocation': 'geo:36.606,-117.146'}}},
    {'startTime': '2023-03-05T08:40:00.000-08:00', 'endTime': '2023-03-05T11:05:00.000-08:00', 'visit': {'topCandidate': {'placeLocation': 'geo:36.571,-117.144'}}},
    # Written in Indianapolis time, as a phone back home may do. It still reads as the time in the park.
    {'startTime': '2023-03-05T15:00:00.000-05:00', 'endTime': '2023-03-05T15:30:00.000-05:00', 'visit': {'topCandidate': {'placeLocation': 'geo:36.462,-116.867'}}},
    {'startTime': '2023-03-05T17:30:00.000-08:00', 'endTime': '2023-03-06T09:00:00.000-08:00', 'visit': {'topCandidate': {'placeLocation': 'geo:36.45,-116.853'}}},
    {'startTime': '2023-04-09T09:00:00.000-04:00', 'endTime': '2023-04-09T17:00:00.000-04:00', 'visit': {'topCandidate': {'placeLocation': 'geo:39.77,-86.16'}}}]


@check
def days_fill_in_from_location(b):
    """A Google Timeline file becomes stops with local times. Only trip days are kept, only on the device, until you add them."""
    for phone in (False, True):
        p = Person(b, phone=phone)
        outside(p)
        geocoder(p)
        p.js(DV)
        before = p.js('JSON.stringify(HUB.log.e2||null)')
        p.js("openTrip('dv')")
        p.g.click('#v-one [data-omenu]')
        p.g.click('#omnd [data-trt]')
        assert 'Your Timeline' in p.g.inner_text('#trd') or p.js('TR.d')
        if not p.js("!!document.querySelector('#trd #tr-say')&&$('tr-file').offsetHeight>0"):
            p.g.click('.trm summary')
        p.g.set_input_files('#tr-f', {'name': 'location-history.json', 'mimeType': 'application/json', 'buffer': json.dumps(TIMELINE).encode()})
        p.wait(900)
        eq(p.js('Object.keys(TRL.days).sort()'), ['2023-03-04', '2023-03-05'], 'the day at home is left out')
        eq(p.js('JSON.stringify(HUB.log.e2||null)'), before, 'nothing is added by itself')
        p.js("trPick('2023-03-05')")
        p.g.wait_for_function("TR.S&&TR.S.every(r=>!r.wait)")
        eq(p.js("TR.S.filter(r=>!r.ph).map(r=>[trTime(r.a??0),!!r.bed])"), [['8:40 a.m.', False], ['12:00 p.m.', False], ['5:30 p.m.', True]])
        i = p.js("TR.S.findIndex(r=>r.a&&trTime(r.a)==='12:00 p.m.')")
        if p.js(f'!TR.S[{i}].had'):
            p.g.fill(f'#trn-{i}', 'Furnace Creek')
        j = p.js("TR.S.findIndex(r=>r.bed)")
        if p.js(f'!TR.S[{j}].had'):
            p.g.fill(f'#trn-{j}', 'The Inn at Furnace Creek')
        eq(p.js('document.documentElement.scrollWidth<=innerWidth'), True)
        p.g.click('#tr-add')
        p.wait(400)
        e = p.js("(e=>[e.places.map(x=>x.n),!!e.bed,e.out||''])(entries().find(e=>e.date==='2023-03-05'))")
        assert 'Furnace Creek' in e[0] and e[1] and '12:00 p.m. to 12:30 p.m.: Furnace Creek' in e[2], e
        # It survives a reload, and can be erased
        p.g.reload()
        p.wait(900)
        eq(p.js('Object.keys(TRL.days).length'), 2)
        p.js("()=>{stab='where';go('settings')}")
        p.g.click('#tr-clr')
        p.g.click('#qyes')
        p.wait(300)
        eq(p.js("[Object.keys(TRL.days).length,entries().some(e=>e.places.some(x=>x.n==='Furnace Creek'))]"), [0, True])
        p.c.close()


@check
def trail_files_of_every_kind(b):
    """Android and older Google exports and GPX tracks all read the same way."""
    p = Person(b)
    eq(p.js("""()=>{const one=o=>trRead(typeof o==='string'?o:JSON.stringify(o)).V.map(v=>[trTime(v[0]),v[2]]);return [
      one({semanticSegments:[{startTime:'2026-10-24T09:00:00.000-07:00',endTime:'2026-10-24T10:00:00.000-07:00',visit:{topCandidate:{placeLocation:{latLng:'47.921\u00b0, -124.638\u00b0'}}}}]}),
      one({timelineObjects:[{placeVisit:{location:{latitudeE7:479210000,longitudeE7:-1246380000,name:'Rialto Beach'},duration:{startTimestamp:'2026-10-24T16:00:00Z',endTimestamp:'2026-10-24T17:00:00Z'}}}]})]}"""), [[['9:00 a.m.', 47.921]], [['9:00 a.m.', 47.921]]])
    gpx = '<gpx><trk><trkseg>' + ''.join(f'<trkpt lat="47.9210{i % 3}" lon="-124.6380"><time>2026-10-24T16:{i:02d}:00Z</time></trkpt>' for i in range(0, 40, 5)) + '<trkpt lat="47.711" lon="-124.414"><time>2026-10-24T18:00:00Z</time></trkpt></trkseg></trk></gpx>'
    eq(p.js("g=>trStays(trRead(g).P).map(s=>[trTime(s[0]),trTime(s[1])])", gpx), [['9:00 a.m.', '9:35 a.m.']])
    eq(p.js("()=>{try{trRead('hello');return 'read'}catch{return 'refused'}}"), 'refused')
    p.c.close()


ALBUM = """async()=>{const c=document.createElement('canvas');c.width=60;c.height=40;c.getContext('2d').fillRect(0,0,60,40);const d=c.toDataURL('image/jpeg'),out=[];let n=0;
  for(const [s,lat,lon,park,date,k,trip] of [['Rialto Beach',47.921,-124.638,'olym','2024-10-24',6,'t9'],['Hoh Rain Forest',47.861,-123.935,'olym','2024-10-24',21,'t9'],['Mosaic Canyon',36.571,-117.144,'deva','2023-03-05',7,'dv'],['',null,null,'','2024-10-27',3,'t9']])
    for(let i=0;i<k;i++){const id='z'+(++n);for(const x of ['photos/','thumbs/'])await idb.put('img',x+id,{d,up:true});out.push(['pics','p'+n,{id:'p'+n,date,title:'',text:'',parks:park?[park]:[],place:s,places:s?[{n:s,c:'poi',lat,lon}]:[],lat,lon,geo:1,...(s?{}:{nl:1}),trip,by:'A',photos:[{id,cap:''}]}])}
  await hubSet('past','t9',{id:'t9',name:'Olympic',start:'2024-10-20',end:'2024-10-30',parks:['olym'],url:'',note:''});hubMany(out)}"""


@check
def photos_by_place(b):
    """Photos sit in chapters by place, beside a map whose stacks lead to them and which follows as you scroll."""
    for phone in (False, True):
        for google in (True, False):
            p = Person(b, phone=phone)
            outside(p)
            geocoder(p)
            p.c.route('https://basemap.nationalmap.gov/**', lambda r: r.abort())
            p.js(DV)
            p.js(ALBUM)
            if google:
                p.js("()=>{gset(GK,'K');gAuto()}")
            p.go('photos')
            p.wait(1500)
            eq(p.js("[...document.querySelectorAll('#gal .gl h3')].map(x=>x.textContent)"), ['Olympic National Park', 'Death Valley National Park', 'No place yet'])
            eq(p.js("document.querySelectorAll('#gal .gch,#gal .gsh,#gal .sh').length"), 0, 'names sit on the photos, never as plain text')
            eq(p.js("[!!document.querySelector('#gpm canvas'),document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('.pmb:not([hidden]) b')].reduce((n,x)=>n+ +x.textContent,0)]"), [True, 0, 34])
            assert '2 places' in p.g.inner_text('#gwhere')
            # Long sections open on request
            n = p.g.locator('#gal .gp').count()
            p.js("document.querySelector('[data-abmore]').click()")
            p.wait(300)
            assert p.g.locator('#gal .gp').count() > n
            # A stack leads to its photos, and the map moves in on that place
            p.js("[...document.querySelectorAll('.pmb')].find(x=>/Mosaic/.test(x.dataset.pm)).click()")
            p.wait(3200)
            eq(p.js("PM.on"), 'Death Valley National Park|Mosaic Canyon')
            assert 'Mosaic Canyon' in p.g.inner_text('#gwhere') and 'Death Valley' in p.g.inner_text('#gwhere')
            eq(p.js("(h=>{const t=h.getBoundingClientRect().top-abTop();return t>=-2&&(t<40||scrollY+innerHeight>=document.documentElement.scrollHeight-3&&t<innerHeight-200)})([...document.querySelectorAll('#gal [data-abs]')].find(x=>/^Death/.test(x.dataset.abs)))"), True, 'its photo lands just below the parts that stay put')
            # Back at the top, the whole map
            p.js("scrollTo(0,0)")
            p.wait(2300)
            eq(p.js("[PM.on,[...document.querySelectorAll('.pmb:not([hidden])')].length>1]"), ['', True])
            # Swiping follows the page
            eq(p.js("galSeq().length"), 37)
            p.js("document.querySelector('[data-ink=\"ph x\"]').click()")
            p.wait(200)
            eq(p.js("[$('gmapw').hidden,$('gview').hidden]"), [True, False])
            eq(p.js("[...document.querySelectorAll('#gal .gl h3')].map(x=>x.textContent)"), ['October 2024', 'March 2023'])
            p.js("$('gmshow').click()")
            p.wait(300)
            eq(p.js("[$('gmapw').hidden,document.querySelector('#gal .gl h3').textContent,$('gview').hidden]"), [False, 'Olympic National Park', True])
            p.c.close()


@check
def photos_can_be_given_a_place(b):
    """Photos with no location are chosen together and given one, which moves them to its chapter. Undo puts them back."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js(ALBUM)
    p.js("()=>{gset(GK,'K');gAuto()}")
    p.go('photos')
    p.wait(1200)
    p.js("document.querySelector('[data-abadd]').click()")
    p.wait(200)
    eq(p.js("$('gsl').disabled"), True)
    p.js("for(const b of [...document.querySelectorAll('[data-gpk]')].slice(-3))b.click()")
    p.js("$('gsl').click()")
    p.wait(300)
    p.js("FX.put({n:'Zabriskie Point',c:'poi',lat:36.42,lon:-116.8112});$('xdlg').close()")
    p.wait(500)
    eq(p.js("AB.C.map(c=>c.n+' '+c.ps.length)"), ['Death Valley National Park 10', 'Olympic National Park 27'])
    p.js("$('undo').click()")
    p.wait(400)
    eq(p.js("AB.C.map(c=>c.n+' '+c.ps.length)"), ['Olympic National Park 27', 'Death Valley National Park 7', 'No place yet 3'])
    p.c.close()


@check
def each_trip_has_its_own_book(b):
    """A trip's book style and color are chosen on its page, saved with the trip, and shown in the Trip Log."""
    a, z = Person(b, 'a@x.com'), None
    outside(a)
    geocoder(a)
    a.js(DV)
    a.js("openTrip('dv')")
    a.wait(500)
    a.g.click('#v-one [data-omenu]')
    a.g.click('#omnd [data-book]')
    eq(a.g.locator('.bko').count(), 4)
    a.g.click('[data-bks=c]')
    a.g.click('[data-bkc="4"]')
    eq(a.js("[HUB.past.dv.book,document.querySelector('.bko.on').dataset.bks,!!document.querySelector('.mkbk svg')]"), ['c4', 'c', True])
    a.g.click('#book-x')
    # A plan that was taken keeps its own too, and a bad value is ignored
    a.js("()=>{const p=plans()[0];p.status='done';save(p.id);bkT=p.id;bookSave('b1')}")
    eq(a.js("[clean(plans().find(p=>p.book)).book,clean({...plans()[0],book:'zz'}).book===undefined,tidyHub('past','x',{...HUB.past.dv,book:'<b>'}).book===undefined]"), ['b1', True, True])
    a.g.reload()
    a.wait(900)
    eq(a.js("[HUB.past.dv.book,plans().some(p=>p.book==='b1')]"), ['c4', True])
    a.c.close()


@check
def photos_are_edited_from_the_pencil(b):
    """Hovering a photo shows a pencil that changes its caption, place, trip and date, or opens the day's entry."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js(ALBUM)
    p.js("hubSet('log','e2',{...HUB.log.e2,photos:[{id:'z30',cap:''}]})")
    p.go('photos')
    p.wait(1200)
    # The mosaic has no empty spots, no overlaps, and barely crops anything
    for w in (1800, 1400, 1000, 700, 390):
        p.g.set_viewport_size({'width': w, 'height': 900})
        p.wait(400)
        got = p.js("""(()=>{const g=document.querySelector('.mos'),G=g.getBoundingClientRect(),T=[...g.querySelectorAll('.gp')].map(b=>{const r=b.getBoundingClientRect();return [r.left-G.left,r.top-G.top,r.width,r.height,+b.style.getPropertyValue('--r')]});let gap=0,over=0;
          for(let x=4;x<G.width-3;x+=11)for(let y=4;y<G.height-3;y+=11){const n=T.filter(t=>x>=t[0]-9&&x<=t[0]+t[2]+9&&y>=t[1]-9&&y<=t[1]+t[3]+9).length;if(!n)gap++;if(T.filter(t=>x>t[0]+1&&x<t[0]+t[2]-1&&y>t[1]+1&&y<t[1]+t[3]-1).length>1)over++}
          return {gap,over,crop:T.filter(t=>Math.abs(t[2]/t[3]/t[4]-1)>.03).length,small:T.filter(t=>t[2]<60||t[3]<60).length,sizes:new Set(T.map(t=>Math.round(t[2]*t[3]/9000))).size>2}})()""")
        eq(got, {'gap': 0, 'over': 0, 'crop': 0, 'small': 0, 'sizes': True}, f'the mosaic at {w}')
    # Redrawing keeps your place on the page
    p.g.set_viewport_size({'width': 1000, 'height': 500})
    p.wait(400)
    p.js('scrollTo(0,600)')
    p.wait(400)
    was = p.g.inner_text('#gwhere')
    p.js('render()')
    p.wait(300)
    eq(p.js('Math.round(scrollY)'), 600)
    eq(p.g.inner_text('#gwhere'), was, 'the caption still names what you are looking at')
    p.js('scrollTo(0,0)')
    p.g.set_viewport_size({'width': 1400, 'height': 900})
    p.wait(400)
    g = p.g.locator('.gp').first
    eq(g.locator('.gpe').evaluate('x=>getComputedStyle(x).opacity'), '0')
    g.hover()
    p.wait(300)
    eq(g.locator('.gpe').evaluate('x=>getComputedStyle(x).opacity'), '1')
    k = g.locator('.gpe').get_attribute('data-pedit').split(':')[0]
    old = p.js('k=>HUB.pics[k].place', k)
    g.locator('.gpe').click()
    p.g.fill('#ph-c', 'Low tide')
    p.g.fill('#ph-p', 'Second Beach')
    p.g.click('#ph-save')
    p.wait(300)
    eq(p.js("k=>[HUB.pics[k].photos[0].cap,HUB.pics[k].place,HUB.pics[k].lat!==null]", k), ['Low tide', 'Second Beach', True])
    p.g.click('#undo')
    p.wait(200)
    eq(p.js("k=>[HUB.pics[k].photos[0].cap,HUB.pics[k].place]", k), ['', old])
    # A photo inside an entry keeps its entry, and can have its own place
    p.js("phEdit('e2:0')")
    eq(p.js("[$('ph-ow').hidden,$('ph-e').textContent]"), [True, 'Open the entry'])
    p.g.fill('#ph-p', 'Dunes')
    p.g.click('#ph-save')
    p.wait(200)
    eq(p.js("[HUB.log.e2.photos[0].pn,picWhere(HUB.log.e2,HUB.log.e2.photos[0]).spot,HUB.log.e2.places.length]"), ['Dunes', 'Dunes', 3])
    p.js("phEdit('e2:0')")
    p.g.click('#ph-e')
    p.wait(300)
    eq(p.js("[$('phd').open,$('ldlg').open,$('l-date').value]"), [False, True, '2023-03-05'])
    p.g.click('#l-cancel')
    p.js("phEdit(allPics().find(x=>x.e.date==='2024-10-27').k)")
    p.g.click('#ph-e')
    p.wait(300)
    eq(p.js("[$('ldlg').open,$('l-date').value,$('l-trip').value]"), [True, '2024-10-27', 't9'])
    p.c.close()


@check
def one_box_takes_anything(b):
    """The + opens one box. It works out what you typed, shows you, and sends it to the right place."""
    for phone in (False, True):
        p = Person(b, phone=phone)
        outside(p)
        geocoder(p)
        p.js(DV)
        say = {'Nine days in September, Yellowstone and Grand Teton': 'plan', 'Hiked Golden Canyon yesterday, 3 miles': 'hike', 'We want to see Carlsbad Caverns someday': 'wish',
               'Watched the sun go down over the dunes. Nobody talked.': 'day', 'Kalaloch Campground\nConfirmation number: 0712345678\nArrival: July 12, 2027\nDeparture: July 15, 2027': 'book'}
        for t, k in say.items():
            eq(p.js('t=>bxRead(t).type', t), k, t[:40])
        plus = '#plusb' if phone else '#plusd'
        p.go('plans')
        p.g.click(plus)
        eq(p.g.is_disabled('#bx-go'), True, 'nothing to save yet')
        p.g.fill('#bx-t', 'Nine days in September, Yellowstone and Grand Teton, hotels, lots of hiking')
        eq(p.js("(a=>[a.must.sort(),a.days,a.when,a.sleep,a.like])(bxPlan(BX.txt).a)"), [['grte', 'yell'], 9, '8', 'hotel', ['h']])
        p.g.click('#bx-go')
        p.g.wait_for_function("view==='wiz'&&document.querySelectorAll('#v-wiz [data-wzt],#v-wiz .wzo,#v-wiz article').length>=1", timeout=20000)
        t = p.g.inner_text('#v-wiz')
        assert 'Yellowstone' in t and 'Grand Teton' in t, t[:400]
        # A journal line lands on the day you name, and can be taken back
        p.g.click(plus)
        p.g.fill('#bx-t', 'The ravens stole our lunch')
        p.g.fill('#bx-d', '2023-03-05')
        p.wait(150)
        assert 'Death Valley' in p.g.inner_text('.bxw'), 'it knows the trip'
        p.g.click('#bx-go')
        p.wait(300)
        assert p.js("HUB.log.e2.text").endswith('The ravens stole our lunch')
        p.g.click('#undo')
        p.wait(300)
        eq(p.js("HUB.log.e2.text"), 'We walked Mosaic Canyon.')
        # A hike, a place, a wish
        p.g.click(plus)
        p.g.fill('#bx-t', 'Hiked Golden Canyon, 3 miles')
        p.g.click('#bx-go')
        p.wait(200)
        eq(p.js("[$('hdlg').open,$('h-n').value,$('h-park').value]"), [True, p.js("Object.values(HIKES).flat().find(h=>/Golden Canyon/.test(h.n)).n"), 'deva'])
        p.js("$('hdlg').close()")
        p.g.click(plus)
        p.g.fill('#bx-t', 'We want to see Carlsbad Caverns someday')
        n = p.js('plans().length')
        p.g.click('#bx-go')
        p.wait(400)
        eq(p.js("[view,plan().trips[0].stops.some(s=>s.id==='cave')]"), ['one', True])
        # A photo or a file goes the same way
        p.js('bxOpen()')
        with p.g.expect_file_chooser():
            p.g.click('#bx-cam')
        p.js("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        p.js('bxOpen()')
        p.g.click('#bx-s [data-bxo=past]')
        p.wait(200)
        eq(p.js("openDlg()?.id"), 'tdlg')
        p.c.close()


@check
def pencil_shows_on_phones(b):
    """There's no hovering on a phone, so the pencil is always there and opens the editor."""
    p = Person(b, phone=True)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js(ALBUM)
    p.go('photos')
    p.wait(900)
    if not p.js("matchMedia('(hover:none)').matches"):
        p.c.close()
        return
    eq(p.js("(c=>[c.display,+c.opacity>.9])(getComputedStyle(document.querySelector('.gp .gpe')))"), ['grid', True])
    p.g.locator('.gp .gpe').first.tap()
    p.wait(300)
    eq(p.js("$('phd').open"), True)
    p.c.close()


def tiny_pdf(lines, pad=0):
    """A small real PDF holding these lines, made larger with padding when asked."""
    body = 'BT /F1 12 Tf 60 740 Td 16 TL ' + ' '.join('(' + l.replace('(', '').replace(')', '') + ') Tj T*' for l in lines) + ' ET'
    objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
            f'<</Length {len(body)}>>stream\n{body}\nendstream', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>']
    if pad:
        objs.append(f'<</Length {pad}>>stream\n' + 'x' * pad + '\nendstream')
    out, at = '%PDF-1.4\n', []
    for i, o in enumerate(objs, 1):
        at.append(len(out))
        out += f'{i} 0 obj{o}endobj\n'
    x = len(out)
    out += f'xref\n0 {len(objs) + 1}\n0000000000 65535 f \n' + ''.join(f'{a:010d} 00000 n \n' for a in at) + f'trailer<</Size {len(objs) + 1}/Root 1 0 R>>\nstartxref\n{x}\n%%EOF'
    return out.encode('latin1')


CAMP = ['Recreation.gov Reservation Confirmation', 'Order Number: 0712345678-1', 'Kalaloch Campground, Site A014, Loop A', 'Olympic National Park', 'Jul 12 - Jul 15, 2027', 'Check-in Time: 2:00 PM Check-out Time: 11:00 AM', 'Order Date: Jan 12, 2027', 'Total Paid: $72.00']


@check
def documents_are_read_on_the_device(b):
    """Common confirmations fill in a reservation, and nothing is sent anywhere to do it."""
    p = Person(b)
    outside(p)
    read = lambda t: p.js("t=>{const g=readBooking(t,'scan.pdf');return g&&[g.kind,g.name,g.start,g.end||'',g.t1||'',g.conf||'',g.cost||0,g.cancel||'',g.park||'']}", t)
    eq(read('\n'.join(CAMP)), ['Campsite', 'Kalaloch Campground, Site A014, Loop A', '2027-07-12', '2027-07-15', '14:00', '0712345678-1', 72, '', 'olym'])
    eq(read('Lake Quinault Lodge\nConfirmation Number: 48213377\nCheck-in: Friday, July 16, 2027 after 4:00 PM\nCheck-out: Sunday, July 18, 2027 by 11:00 AM\nTotal charges: $612.40\nFree cancellation until July 9, 2027\nBooked on December 30, 2026'),
       ['Lodging', 'Lake Quinault Lodge', '2027-07-16', '2027-07-18', '16:00', '48213377', 612.4, '2027-07-09', ''])
    eq(read('Southwest Airlines\nConfirmation # 3ABC7Q\nFlight 1482\nIND to SEA\nDeparts Sat, Jul 10, 2027 7:05 AM\nArrives Sat, Jul 10, 2027 11:40 AM\nTotal $418.20')[:6], ['Flight', 'Southwest Airlines 1482', '2027-07-10', '2027-07-10', '07:05', '3ABC7Q'])
    eq(read('Your Enterprise reservation\nConfirmation: 1839204455COUNT\nPick-up: 07/10/2027 12:30 PM\nReturn: 07/19/2027 10:00 AM')[:6], ['Rental car', 'Enterprise', '2027-07-10', '2027-07-19', '12:30', '1839204455COUNT'])
    eq(read('Arches National Park Timed Entry Ticket\nReservation #: 0798877665-1\nDate: May 4, 2027\nEntry window 8:00 AM to 9:00 AM')[:6], ['Permit or tour', 'Arches National Park Timed Entry Ticket', '2027-05-04', '', '08:00', '0798877665-1'])
    eq(read('Remember to ask the neighbor to water the plants'), None)
    eq(p.js("mailText('Subject: Your stay\\r\\nContent-Type: text/html\\r\\nContent-Transfer-Encoding: quoted-printable\\r\\n\\r\\n<p>Check=2Din</p><script>bad()</script><p>July 4</p>')"), {'sub': 'Your stay', 's': 'Check-in\nJuly 4'})
    p.c.close()


@check
def inbox_to_reservation(b):
    """A PDF becomes a reservation with the file attached. The other person can open it, even with no signal later."""
    a, z = Person(b, 'a@x.com'), Person(b, 'b@x.com', phone=True)
    for p in (a, z):
        outside(p)
        geocoder(p)
    a.sign_in()
    a.js("()=>{const q=plans()[0];q.name='Washington coast';q.at=Date.now();q.status='next';q.trips[0].start='2027-07-10';save(q.id)}")
    a.js("inboxOpen('')")
    a.g.set_input_files('#ib-f', {'name': 'scan.pdf', 'mimeType': 'application/pdf', 'buffer': tiny_pdf(CAMP, 1500000)})
    a.g.wait_for_selector('[data-ppadd]', timeout=15000)
    eq(a.js("Object.values(HUB.papers).map(d=>[d.name,d.type,d.n,tripName(d.trip),d.box])"), [['Kalaloch Campground, Site A014, Loop A', 'application/pdf', 3, 'Washington coast', 1]])
    a.g.click('[data-ppadd]')
    eq(a.js("[$('s-name').value,$('s-start').value,$('s-end').value,$('s-conf').value,$('s-kind').value,tripName($('s-trip').value)]"), ['Kalaloch Campground, Site A014, Loop A', '2027-07-12', '2027-07-15', '0712345678-1', 'Campsite', 'Washington coast'])
    a.g.click('#s-save')
    a.wait(300)
    eq(a.js("[paperBox().length,papersTo('s:'+Object.values(HUB.stays)[0].id).length]"), [0, 1])
    a.g.click('#ib-done')
    a.g.wait_for_function('UP.size===0&&hdirty.size===0', timeout=25000)
    eq(len([k for k in D if k.startswith('files/')]), 3)
    # The other person gets the record, and the file comes down by itself
    z.sign_in()
    z.g.wait_for_function("(async()=>(await idb.keys('img')).filter(k=>k.startsWith('files/')).length===3)()", timeout=25000)
    z.js("()=>{cur=Object.values(HUB.stays)[0].trip;ktab.v='stay';bookings.set=true;go('bookings')}")
    z.wait(400)
    z.js("import(new URL('pdf/pdf-4.10.38.js',document.baseURI).href)")
    z.g.locator('.dch').first.click()
    z.g.wait_for_selector('.pvp[data-ok]', timeout=15000)
    z.g.click('#pv-x')
    z.c.set_offline(True)
    size = z.js("(async()=>(await paperBlob(Object.values(HUB.papers)[0]))?.size)()")
    assert size > 1500000, size
    z.c.set_offline(False)
    # Deleting waits in Recently deleted, comes back whole, then goes for good
    a.js("binIt('papers',Object.keys(HUB.papers)[0],'x')")
    a.wait(300)
    a.js("binBack(binned()[0].id)")
    a.wait(300)
    eq(a.js("[Object.keys(HUB.papers).length,binned().length]"), [1, 0])
    a.js("binIt('papers',Object.keys(HUB.papers)[0],'x')")
    a.wait(200)
    a.js("binDrop(binned())")
    a.wait(3000)
    eq([k for k in D if k.startswith(('files/', 'papers/'))], [])
    a.c.close()
    z.c.close()


@check
def any_document_is_kept(b):
    """Pictures, pasted email and files the site can't show are all kept, go with a trip or a permit, turn up in search, and are in the backup."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js("()=>{const q=plans()[0];q.name='Everything';q.at=Date.now();q.status='next';save(q.id);cur=q.id;render()}")
    jpg = p.js("()=>{const c=document.createElement('canvas');c.width=90;c.height=60;c.getContext('2d').fillRect(0,0,60,40);return c.toDataURL('image/jpeg').split(',')[1]}")
    import base64
    p.go('home')
    p.js("inboxOpen('')")
    p.g.set_input_files('#ib-f', [{'name': 'IMG_1.jpg', 'mimeType': 'image/jpeg', 'buffer': base64.b64decode(jpg)}, {'name': 'boarding.pkpass', 'mimeType': 'application/vnd.apple.pkpass', 'buffer': b'PK123'}, {'name': 'page.html', 'mimeType': 'text/html', 'buffer': b'<h1>Trail notes</h1><img src=x onerror="window.bad=1"><script>window.bad=1</script>'}])
    p.g.wait_for_function('paperBox().length===3&&!IB.busy.size', timeout=15000)
    p.g.fill('#ib-x', 'Subject: Cave tour\nWild Cave Tour ticket\nConfirmation: WC88231\nDate: June 3, 2027')
    p.g.click('#ib-go')
    p.wait(500)
    eq(p.js("paperBox().length"), 4)
    p.g.click('#ib-done')
    p.wait(200)
    p.go('plans')
    assert '4 documents to sort' in p.g.inner_text('#planl')
    for name in ('page', 'boarding'):
        p.js("n=>paperOpen(Object.values(HUB.papers).find(d=>d.name===n).id)", name)
        p.wait(400)
        assert ('Trail notes' if name == 'page' else 'Save a copy') in p.g.inner_text('#pv-b')
        p.g.click('#pv-x')
    eq(p.js('window.bad'), None, 'nothing inside a document ever runs')
    # Put the pasted one with a permit, which marks it booked and fills in the number
    p.js("()=>paperEdit(Object.values(HUB.papers).find(d=>/Cave/.test(d.name)).id)")
    p.js("()=>{$('pp-trip').value=cur;$('pp-trip').dispatchEvent(new Event('change',{bubbles:true}))}")
    k = p.js("()=>[...$('pp-to').options].find(o=>o.value.startsWith('t:')).value")
    p.g.select_option('#pp-to', k)
    p.g.click('#pp-save')
    p.wait(300)
    eq(p.js("k=>plan().books[k.slice(2)]", k), {'done': True, 'ref': 'WC88231'})
    # Backup and restore
    p.js("()=>{window.got='';window.file=async(n,d)=>{window.got=Array.isArray(d)?d.join(''):d}}")
    p.js('backup()')
    p.g.wait_for_function('window.got.length>50', timeout=10000)
    n = p.js("()=>{const d=JSON.parse(got);return [Object.keys(d.hub.papers).length,Object.keys(d.img).filter(k=>k.startsWith('files/')).length]}")
    eq(n, [4, 3])
    q = Person(b)
    q.js('t=>load(t)', p.js('got'))
    q.wait(200)
    q.g.click('#bk-go')
    q.wait(900)
    eq(q.js("(async()=>[Object.keys(HUB.papers).length,(await paperBlob(Object.values(HUB.papers).find(d=>d.name==='boarding')))?.size])()"), [4, 5])
    q.c.close()
    p.c.close()


@check
def printed_trip_book(b):
    """A trip lays out as a book: the whole story in order, choices saved with the trip, and a real PDF with one picture per page."""
    import base64, re, tempfile, os
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js("""async()=>{const mk=(w,h,c)=>{const v=document.createElement('canvas');v.width=w;v.height=h;const g=v.getContext('2d');g.fillStyle=c;g.fillRect(0,0,w,h);return v.toDataURL('image/jpeg',.8)};
      const S=[[600,400],[400,600],[600,400],[700,300],[400,600],[600,400],[600,400],[500,500]],ph=[];for(let i=0;i<S.length;i++){const d=mk(...S[i],`hsl(${i*40} 50% 50%)`);for(const k of ['photos/','thumbs/'])await idb.put('img',k+'bk'+i,{d,up:true});ph.push({id:'bk'+i,cap:i?'':'First light'})}
      const e=Object.values(HUB.log).find(e=>ofTrip(e,'dv'));window.bookDay=e.date;await hubSet('log',e.id,{...e,text:'Word number '.repeat(900)+'the very end.',photos:ph})}""")
    p.js("openTrip('dv')")
    p.g.click('[data-tbook]')
    p.g.wait_for_selector('.bs.in .bs-pg canvas', timeout=20000)
    p.g.click('#bs-pr')
    p.g.wait_for_function("PB.B&&!$('pb-go').disabled", timeout=15000)
    L = p.js("PB.B.pages.map(p=>p.l)")
    eq([L[0], L[2], L[-1], len(L) % 2], ['Front cover', 'Title page', 'Back cover', 0])
    assert any('continued' in x for x in L), L
    # Every photo is in the book once, not counting the cover, and none of the words are lost
    eq(sorted(p.js("PB.B.pages.filter(p=>p.k!=='cover').flatMap(p=>p.ph.map(x=>x.id))")), [f'bk{i}' for i in range(8)])
    said = p.js("""async()=>{let s='';const o=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){s+=t+' ';return o.call(this,t,...a)};const c=document.createElement('canvas');for(let i=0;i<PB.B.pages.length;i++)await pbDraw(c,PB.B,i,.5,0);CanvasRenderingContext2D.prototype.fillText=o;return s}""")
    assert said.count('number') >= 899 and 'very end.' in said, said.count('number')
    # Choices are saved with the trip
    p.js("pbAsk(PB.B.pages.findIndex(p=>p.k==='day'),PB.B.pages.find(p=>p.k==='day').ph)")
    p.g.locator('[data-pbu^="h:"]').first.click()
    p.wait(500)
    p.g.select_option('#pb-s', 'q')
    p.wait(500)
    p.js("pbSave({c:'bk3'})")
    p.wait(700)
    eq(p.js("[(P.dv||HUB.past.dv).pb.s,(P.dv||HUB.past.dv).pb.h.length,PB.B.photos,PB.B.pages[0].im[0],PB.B.W]"), ['q', 1, 7, 'bk3', 612])
    p.g.locator('[data-pball]').click()
    p.wait(700)
    eq(p.js("PB.B.photos"), 8)
    p.g.check('#pb-b')
    p.wait(700)
    with p.g.expect_download(timeout=90000) as d:
        p.g.click('#pb-go')
    f = os.path.join(tempfile.mkdtemp(), 'b.pdf')
    d.value.save_as(f)
    raw = open(f, 'rb').read()
    n = p.js('PB.B.pages.length')
    eq([d.value.suggested_filename.endswith(' book.pdf'), raw[:8], raw.count(b'/DCTDecode'), raw.count(b'MediaBox[0 0 630 630]'), raw.count(b'/Width 2625/Height 2625')], [True, b'%PDF-1.4', n, n, n])
    # The table at the end points at every piece
    at = int(re.search(rb'startxref\n(\d+)', raw).group(1))
    for i, m in enumerate(re.findall(rb'(\d{10}) 00000 n ', raw[at:]), 1):
        assert raw[int(m):].startswith(b'%d 0 obj' % i), i
    if os.environ.get('KEEP_BOOK'):
        open(os.environ['KEEP_BOOK'], 'wb').write(raw)
    p.c.close()


@check
def official_park_maps(b):
    """Every park has the Park Service's own map. Opening one keeps it, and it opens again with no signal."""
    import base64
    p = Person(b, phone=True)
    outside(p)
    geocoder(p)
    asked = []
    jpg = base64.b64decode(p.js("()=>{const c=document.createElement('canvas');c.width=1200;c.height=900;const g=c.getContext('2d');for(let i=0;i<40;i++){g.fillStyle=`hsl(${i*9} 50% 50%)`;g.fillRect(i*30,0,30,900)}return c.toDataURL('image/jpeg').split(',')[1]}"))
    p.c.route('https://www.nps.gov/npgallery/**', lambda r: (asked.append(r.request.url), r.fulfill(body=jpg, content_type='image/jpeg', headers={'access-control-allow-origin': '*'}))[1])
    eq(p.js("[Object.keys(PARKS).filter(k=>!bmOf(k).length),BMALL.every(m=>/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(m.id)&&m.w>300&&m.h>300),new Set(BMALL.map(m=>m.id)).size===BMALL.length,Object.keys(PMAPS).length]"), [[], True, True, 63])
    p.js("openPark('mora')")
    p.g.wait_for_function("bmHave.size===1&&document.querySelector('.bmp img').naturalWidth>0", timeout=15000)
    eq(p.g.inner_text('#bm-s'), '1 of 3 saved on this device')
    p.g.click('.bmp')
    p.g.wait_for_function("!$('bm-i').hidden", timeout=8000)
    a = p.js("[BMV.s,BMV.min()]")
    assert abs(a[0] - a[1]) < 1e-9, a
    # Zooming holds the spot under the finger, and the map can't be pushed off the screen
    d = p.js("()=>{BMV.zoom(4,150,300);const a=[(150-BMV.x)/BMV.s,(300-BMV.y)/BMV.s];BMV.zoom(1.5,150,300);const b=[(150-BMV.x)/BMV.s,(300-BMV.y)/BMV.s];BMV.x=1e6;BMV.y=-1e6;BMV.draw();return [Math.hypot(a[0]-b[0],a[1]-b[1]),BMV.x<=0.01&&BMV.y+BMV.h*BMV.s>=BMV.size()[1]-1]}")
    assert d[0] < 2 and d[1], d
    p.g.click('#bm-x')
    # Saving a park for offline brings the rest of its official maps
    p.js("()=>{window.parkTiles=()=>[]}")
    p.js("bmKeep(bmOf('mora'))")
    eq(p.js("bmOf('mora').every(m=>bmHave.has(m.id))"), True)
    eq(len(asked), 3)
    # With no signal: a saved map opens, one never opened says so
    p.c.set_offline(True)
    p.js("()=>{for(const u of bmBlob.values())URL.revokeObjectURL(u);bmBlob.clear();$('pkd').close();openPark('mora')}")
    p.g.wait_for_function("document.querySelector('.bmp img').naturalWidth>0", timeout=8000)
    p.js("BMV.show('zion',0)")
    p.wait(400)
    assert "isn't saved on this device" in p.g.inner_text('#bm-n')
    p.g.click('#bm-x')
    p.c.set_offline(False)
    eq(len(asked), 3)
    # A committed trip about to start gets its parks' maps by itself
    p.js("()=>{$('pkd').close();const q=plans()[0];q.status='next';q.trips[0].start=iso(tday()+3);q.trips[0].stops=q.trips[0].stops.slice(0,2);save(q.id);window.want=bmTrip(q).flatMap(bmOf).map(m=>m.id)}")
    p.js("bmSoon()")
    eq(p.js("want.length>1&&want.every(i=>bmHave.has(i))"), True)
    p.js("bmDrop(BMALL)")
    eq(p.js("(async()=>[bmHave.size,(await (await caches.open('parks27-maps')).keys()).length])()"), [0, 0])
    p.c.close()


@check
def slideshow_plays_itself(b):
    """The trip opens as a book that turns its own pages, draws the drive, and answers to keys, presses and swipes."""
    for phone in (False, True):
        p = Person(b, phone=phone)
        outside(p)
        geocoder(p)
        p.js(DV)
        p.js("openTrip('dv')")
        p.g.click('.oact [data-tbook]')
        p.g.wait_for_selector('.bs.in .bs-pg canvas', timeout=20000)
        eq(p.js('[TBK.S.p,TBK.S.two,TBK.S.n%2]'), [0, not phone, 0])
        p.g.wait_for_function('TBK.S.p>0&&!TBK.S.busy', timeout=9000)     # opens by itself
        eq(p.js('TBK.S.play'), True)
        p.g.wait_for_selector('.bs-rt', timeout=5000)                      # and the drive starts to draw
        p.g.keyboard.press(' ')
        eq(p.js('TBK.S.play'), False)
        at = p.js('TBK.S.p')
        p.g.keyboard.press('ArrowRight')
        p.g.wait_for_function(f'TBK.S.p>{at}&&!TBK.S.busy', timeout=6000)
        p.g.keyboard.press('ArrowLeft')
        p.g.wait_for_function(f'TBK.S.p<={at + 1}&&!TBK.S.busy', timeout=6000)
        p.g.keyboard.press('End')
        p.g.wait_for_function('TBK.S.p===TBK.S.n-1', timeout=6000)
        p.g.keyboard.press('ArrowRight')
        eq(p.js('TBK.S.p===TBK.S.n-1'), True, 'stays on the last page')
        # Every page of the show can be reached and none is blank by mistake
        eq(p.js("TBK.B.pages.filter(q=>q.k==='day').length>=1&&TBK.S.pages.every(q=>q.t>=400)"), True)
        eq(p.js('document.documentElement.scrollWidth-innerWidth'), 0)
        p.g.keyboard.press('Home')
        p.g.click('#bs-x')
        p.wait(200)
        eq(p.js("[!!TBK.S,$('bkd2').open,$('bkd2').children.length]"), [False, False, 0])
        p.c.close()


@check
def book_mixes_photos_into_the_story(b):
    """A photo sits on the page that talks about its place, pieces land on the page, a print opens larger, and a page can be dragged."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js("""async()=>{const mk=c=>{const v=document.createElement('canvas');v.width=600;v.height=400;const g=v.getContext('2d');g.fillStyle=c;g.fillRect(0,0,600,400);return v.toDataURL('image/jpeg',.8)};
      for(let i=0;i<4;i++){const d=mk(`hsl(${i*80} 50% 50%)`);for(const k of ['photos/','thumbs/'])await idb.put('img',k+'sx'+i,{d,up:true})}
      const e=Object.values(HUB.log).find(e=>ofTrip(e,'dv')&&e.places.some(p=>p.n==='Badwater Basin')),n='Badwater Basin';
      await hubSet('log',e.id,{...e,text:'We were up early and packed the car in the dark. '.repeat(9)+'Then we walked out on the salt at '+n+' and it was the best hour of the day. '+'The road back was quiet. '.repeat(6),photos:[0,1,2,3].map(i=>({id:'sx'+i,cap:'',...(i===3?{pn:n}:{})}))})}""")
    p.js("openTrip('dv')")
    p.js("pbSave({de:'For Mom and Dad'})")
    p.g.click('[data-tbook]')
    p.g.wait_for_selector('.bs.in .bs-pg canvas', timeout=20000)
    p.js("()=>{clearTimeout(TBK.S.t);TBK.S.setPlay(false)}")
    assert 'A note from us' in p.js("TBK.B.pages.map(p=>p.l)")
    i = p.js("TBK.B.pages.findIndex(p=>p.k==='day'&&p.ph.some(x=>x.id==='sx3'))")
    assert i > 0, 'the tagged photo is on a story page'
    words = p.js("""async i=>{let s='';const o=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){s+=t+' ';return o.call(this,t,...a)};await pbDraw(document.createElement('canvas'),TBK.B,i,1,0);CanvasRenderingContext2D.prototype.fillText=o;return s}""", i)
    assert 'salt at' in words, 'beside the words about it'
    p.js("i=>TBK.S.jump(i)", i)
    p.wait(3000)
    assert p.g.locator('.bs-pop').count() and not p.g.locator('.bs-pop.off').count()
    p.g.locator('.bs-pop[data-ph]').first.click()
    p.g.wait_for_selector('.bs-big figure')
    p.g.keyboard.press('Escape')
    p.wait(200)
    eq(p.js("[$('bkd2').open,TBK.S.big.hidden]"), [True, True], 'Escape closes the photo, not the book')
    at, (w, h) = p.js('TBK.S.p'), p.js('[innerWidth,innerHeight]')
    for far, moved in ((.1, False), (.55, True)):
        p.g.mouse.move(w * .8, h * .6)
        p.g.mouse.down()
        p.g.mouse.move(w * (.8 - far / 2), h * .6, steps=4)
        p.g.mouse.move(w * (.8 - far), h * .6, steps=4)
        p.wait(900)
        p.g.mouse.up()
        p.wait(2500)
        eq(p.js('[TBK.S.p!==' + str(at) + ',TBK.S.busy]'), [moved, False])
    p.c.close()


@check
def shared_book_opens_for_anyone(b):
    """A shared book opens with no account, holds only its pages, needs the owner's rule first, and stops when it's turned off."""
    a = Person(b, 'a@x.com')
    outside(a)
    geocoder(a)
    ruled = []

    def rest(r):
        k = r.request.url.split('/documents/')[1].split('?')[0]
        cors = {'access-control-allow-origin': '*'}
        if not k.startswith('shared/') or not ruled:
            return r.fulfill(status=403, body='{}', content_type='application/json', headers=cors)
        v = D.get(k)
        if v is None:
            return r.fulfill(status=404, body='{}', content_type='application/json', headers=cors)
        v = json.loads(v) if isinstance(v, str) else v
        f = {n: {'stringValue': x} if isinstance(x, str) else {'integerValue': str(x)} if isinstance(x, int) else {'doubleValue': x} for n, x in v.items()}
        r.fulfill(body=json.dumps({'fields': f}), content_type='application/json', headers=cors)
    a.c.route('https://firestore.googleapis.com/v1/**', rest)
    a.js(DV)
    a.sign_in()
    a.js("openTrip('dv')")
    a.g.click('.oact [data-tbook]')
    a.g.wait_for_selector('.bs.in .bs-pg canvas', timeout=20000)
    a.g.click('#bs-sh')
    a.g.click('[data-sh="make"]')
    a.g.wait_for_selector('.shr', timeout=15000)
    assert 'allow get: if true' in a.g.inner_text('.shr')
    for _ in range(20):
        a.wait(250)
        if not any(k.startswith('shared/') for k in D):
            break
    eq([k for k in D if k.startswith('shared/')], [], 'nothing goes up before the rule is in place')
    ruled.append(1)
    a.g.click('[data-sh="make"]')
    a.g.wait_for_selector('#sh-u', timeout=60000)
    url = a.g.input_value('#sh-u')
    bid = url.split('b=')[1]
    n = a.js('TBK.B.pages.length')
    a.wait(300)
    eq(sorted(k for k in D if k.startswith('shared/')), sorted([f'shared/{bid}'] + [f'shared/{bid}_{i}' for i in range(n)]))
    meta = json.dumps(D[f'shared/{bid}'])
    assert 'x.com' not in meta and '"conf"' not in meta, meta[:300]
    # Someone else, with no account and nothing saved
    c = b.new_context(viewport={'width': 1280, 'height': 720})
    c.route('https://firestore.googleapis.com/v1/**', rest)
    g = c.new_page()
    bad = []
    g.on('pageerror', lambda e: bad.append(str(e)))
    real = url.split('/view.html')[1]
    c.route('**/firebase-config.js', lambda r: r.fulfill(body="window.FIREBASE_CONFIG={apiKey:'k',projectId:'p'}", content_type='text/javascript'))
    g.goto(f'http://localhost:{PORT}/{HERE.name}/view.html{real}')
    g.wait_for_selector('.bs.in .bs-pg img', timeout=20000)
    eq(g.title(), 'Death Valley')
    g.wait_for_selector('.bs-rt', timeout=9000)
    g.wait_for_selector('.bs-pop:not(.off) img', state='attached', timeout=30000)   # the loose pieces came along
    eq(g.locator('#bs-sh,#bs-pr').count(), 0)
    eq(bad, [])
    # Turned off, the link stops and the pages are gone
    a.g.click('[data-sh="off"]')
    a.js("$('ou-ok')?.click()") if a.js("!!$('ou-ok')") else a.g.get_by_role('button', name='Turn it off').click()
    a.g.wait_for_selector('[data-sh="make"]', timeout=75000)
    a.wait(500)
    eq([k for k in D if k.startswith('shared/')], [])
    g.reload()
    g.wait_for_function("document.getElementById('msg').textContent.includes('no longer')", timeout=9000)
    c.close()
    a.c.close()


@check
def photos_map_fits_the_window(b):
    """Beside the photos, the whole map shows without scrolling, on short and tall windows."""
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    p.js(ALBUM) if isinstance(ALBUM, str) else None
    for w, h in ((1440, 700), (1100, 620), (1920, 1000)):
        p.g.set_viewport_size({'width': w, 'height': h})
        p.go('photos')
        p.js('scrollTo(0,0)')
        p.wait(400)
        r = p.js("$('gmapw').hidden?null:(r=>[r.bottom,r.height])($('gmapw').getBoundingClientRect())")
        assert r and r[0] <= h and 280 <= r[1] <= 781, (w, h, r)
    p.c.close()


@check
def two_people_two_voices(b):
    """Each of you writes your own words. A question stays closed until you've answered it, and a plan shows what you both want."""
    a, z = Person(b, 'a@x.com'), Person(b, 'b@x.com', phone=True)
    for p, n in ((a, 'Matt'), (z, 'Jen')):
        outside(p)
        geocoder(p)
        p.js("n=>gset('parks27me',n)", n)
        p.sign_in()
    a.js(DV)
    day, pid = a.js(TRIP)
    a.g.wait_for_function('hdirty.size===0', timeout=15000)
    z.g.wait_for_function("HUB.log.e2&&plans().some(p=>p.name==='Desert week')", timeout=15000)
    a.js("openTrip('dv')")
    a.wait(300)
    a.g.fill('#v-one .ask textarea', 'Badwater at dusk')
    a.g.click('#v-one [data-askgo]')
    a.wait(400)
    assert 'Waiting for the other answer' in a.g.inner_text('#v-one .ask')
    z.g.wait_for_function("duoL('ask').length===1", timeout=15000)
    z.js("openTrip('dv')")
    z.wait(400)
    t = z.g.inner_text('#v-one .ask')
    assert 'Badwater at dusk' not in t and 'Yours opens it' in t, t
    assert 'Badwater at dusk' not in z.js("(()=>{go('home');return $('h2w').innerText})()"), 'Home gives it away'
    z.js("openTrip('dv')")
    z.wait(300)
    z.g.fill('#v-one .ask textarea', 'The first hot wind')
    z.g.click('#v-one [data-askgo]')
    z.wait(400)
    t = z.g.inner_text('#v-one .ask')
    assert 'Badwater at dusk' in t and 'The first hot wind' in t, t
    a.g.wait_for_function("document.querySelector('#v-one .ask').innerText.includes('The first hot wind')", timeout=15000)
    # Typing isn't lost when the other person saves something
    z.js("openBuild('dv','2023-03-05')")
    z.wait(300)
    # Must do and skip
    k = a.js("p=>{const s=P[p].trips[0].stops[0];return Object.keys(s.x)[0]}", pid)
    a.js("([p,i])=>{cur=p;return duoPut('mark',i,{v:1,trip:p,text:'Canyon Overlook'})}", [pid, k])
    z.g.wait_for_function("duoL('mark').length===1", timeout=15000)
    z.js("p=>{openTrip(p);const t=tripOf(p);openDay(planDays(t.plan).find(D=>dayItems(D).some(x=>x.n==='Canyon Overlook')).id)}", pid)
    z.wait(400)
    assert 'must do' in z.g.inner_text('.mk2 .mkb').lower()
    z.g.click('.mk2 [data-mk$="|1"] >> nth=0')
    z.wait(300)
    assert 'both want this' in z.g.inner_text('.mk2 .mkb')
    z.js("()=>openTrip(cur)")
    z.wait(300)
    assert '♥♥' in z.g.inner_text('.dys')
    a.g.wait_for_function("duoL('mark').length===2", timeout=15000)
    # None of it is in the records the other versions read
    eq([x for x in D if x.startswith('hub') and 'Badwater at dusk' in json.dumps(D[x]) and 'duo' not in x and 'duo' not in json.dumps(D[x])[:200]], [])
    a.c.close()
    z.c.close()


@check
def a_day_is_saved_in_a_minute(b):
    """The recap guesses a past day from its photos, keeps only what's ticked, saves, and moves to the next empty day."""
    p = Person(b, phone=True)
    outside(p)
    geocoder(p)
    p.js(ALBUM)
    p.js("gset('parks27me','Matt')")
    p.js("rcOpen('t9','2024-10-24')")
    p.g.wait_for_function("RCP&&RCP.wait===0", timeout=15000)
    p.wait(300)
    eq(p.js("RCP.R.some(r=>r.park==='olym')"), True, 'the park comes from the photos')
    names = p.js("RCP.R.filter(r=>!r.park).map(r=>r.n).sort()")
    eq(names, ['Hoh Rain Forest', 'Rialto Beach'])
    i = p.js("RCP.R.findIndex(r=>r.n==='Rialto Beach')")
    p.g.uncheck(f'[data-rci="{i}"]')
    p.g.fill('#rc-t', 'Moss on everything.')
    p.g.click('#rc-go')
    p.wait(700)
    e = p.js("(e=>[e.text,e.places.map(x=>x.n),e.parks])(tripDay('t9','2024-10-24'))")
    eq(e[0], 'Moss on everything.')
    assert 'Hoh Rain Forest' in e[1] and 'Rialto Beach' not in e[1] and e[2] == ['olym'], e
    eq(p.js("[$('rcd').open,RCP.date>'2024-10-24']"), [True, True], 'on to the next empty day')
    eq(p.js('document.documentElement.scrollWidth<=innerWidth'), True)
    p.c.close()


@check
def trips_come_from_old_photos(b):
    """A pile of photos becomes trips by date and place. Photos near home and photos with no place are left out."""
    def jpg(date, lat, lon):
        import base64, struct
        raw = base64.b64decode(JPG.split(',')[1])
        if date is None:
            return raw
        rat = lambda v: b''.join(struct.pack('>II', int(x), y) for x, y in ((abs(v), 1), (abs(v) % 1 * 60, 1), (abs(v) * 3600 % 60 * 100, 100)))
        d = (date.replace('-', ':') + ' 10:00:00').encode() + b'\0'
        # one directory of pointers, the date in the second, the place in the third
        base = 8 + 2 + 2 * 12 + 4
        exif = struct.pack('>H', 1) + struct.pack('>HHII', 0x9003, 2, 20, base + 18) + b'\0' * 4 + d
        g0 = base + len(exif)
        gps = struct.pack('>H', 4) + struct.pack('>HHI', 1, 2, 2) + (b'N' if lat >= 0 else b'S') + b'\0\0\0' + struct.pack('>HHII', 2, 5, 3, g0 + 54) + struct.pack('>HHI', 3, 2, 2) + (b'E' if lon >= 0 else b'W') + b'\0\0\0' + struct.pack('>HHII', 4, 5, 3, g0 + 78) + b'\0' * 4 + rat(lat) + rat(lon)
        t = b'MM\0*' + struct.pack('>I', 8) + struct.pack('>H', 2) + struct.pack('>HHII', 0x8769, 4, 1, base) + struct.pack('>HHII', 0x8825, 4, 1, g0) + b'\0' * 4 + exif + gps
        body = b'Exif\0\0' + t
        return raw[:2] + b'\xff\xe1' + struct.pack('>H', len(body) + 2) + body + raw[2:]
    p = Person(b)
    outside(p)
    geocoder(p)
    p.js(DV)
    F = [('2021-07-0%d' % d, 44.6 + d / 100, -110.5) for d in (1, 2, 2, 3)] + [('2021-07-04', 43.75, -110.75), ('2023-03-05', 36.25, -116.82), ('2022-05-01', 39.77, -86.16), (None, 0, 0)]
    p.js('bgOpen()')
    p.g.set_input_files('#bg-f', [{'name': f'IMG_{i}.jpg', 'mimeType': 'image/jpeg', 'buffer': jpg(*x)} for i, x in enumerate(F)])
    p.g.wait_for_function('BG.T', timeout=15000)
    p.wait(200)
    eq(p.js("BG.T.map(t=>[t.a,t.b,t.parks.sort(),t.L.length,t.join])"), [['2023-03-05', '2023-03-05', ['deva'], 1, 'dv'], ['2021-07-01', '2021-07-04', ['grte', 'yell'], 5, '']])
    eq(p.js('BG.no'), 1)
    p.g.fill('[data-bgn="1"]', 'First big one')
    p.g.click('#bg-go')
    p.g.wait_for_function("allPics().length===6&&!prepNow", timeout=20000)
    eq(p.js("(t=>[t.start,t.end,t.parks.sort()])(Object.values(HUB.past).find(t=>t.name==='First big one'))"), ['2021-07-01', '2021-07-04', ['grte', 'yell']])
    eq(p.js("[isSeen('yell'),isSeen('grte'),Object.keys(HUB.past).length]"), [True, True, 2], 'a photo from a trip you have joins it')
    p.c.close()


@check
def finish_the_map_makes_real_trips(b):
    """The parks left become trips that cover each one once, fit the days you have, and open as a plan."""
    p = Person(b)
    outside(p)
    p.js(DV)
    for when in ('best', 'year'):
        for days in (5, 10, 16):
            p.js("async([w,d])=>{FN.when=w;FN.days=d;FN.scope='low';await finMake()}", [when, days])
            r = p.js("(()=>{const L=FN.L,A=L.flatMap(x=>x.ks);return {n:A.length,u:new Set(A).size,left:finLeft().length,bad:L.filter(x=>x.days>FN.days&&x.ks.length>1).map(x=>x.n),at:L.map(x=>x.at),seen:A.filter(isSeen)}})()")
            eq([r['n'], r['u'], r['bad'], r['seen']], [r['left'], r['left'], [], []], f'{when} {days}')
            eq(r['at'], sorted(r['at']), 'in order')
            if when == 'year':
                assert r['at'][-1] <= p.js('tday()') + 400, 'not inside a year'
    p.js("async()=>{FN.when='best';FN.days=10;await finMake();M2.tab='fin';go('atlas')}")
    p.wait(700)
    x = p.js("(x=>[x.n,x.ks.slice().sort()])(FN.L[0])")
    p.g.click('.fc1 >> nth=0')
    p.wait(900)
    eq(p.js("[...ATM.ks].sort()"), x[1], 'its parks stand out on the map')
    p.g.click('[data-finp="0"]')
    p.wait(600)
    eq(p.js("[view,plan().trips[0].stops.map(s=>s.id).filter(k=>PARKS[k]).sort(),phase(tripOf(cur))]"), ['one', x[1], 'ahead'])
    p.c.close()


@check
def postcards_have_two_sides(b):
    """A photo becomes a card with your words on the back, and both sides can be saved."""
    p = Person(b)
    outside(p)
    p.js(DV)
    p.js(ALBUM)
    p.js("gset('parks27me','Matt')")
    p.js("pcOpen('z28')")
    p.wait(1200)
    eq(p.g.input_value('#pc-f'), 'Death Valley')
    blank = p.js("$('pc-2').toDataURL().length")
    p.g.fill('#pc-m', 'The salt goes on forever. So did the sandwiches.')
    p.wait(900)
    assert p.js("$('pc-c').classList.contains('flip')"), 'it turns over while you write'
    assert p.js("$('pc-2').toDataURL().length") != blank
    got = []
    p.g.on('download', lambda d: got.append(d.suggested_filename))
    p.g.click('#pc-sv')
    for _ in range(60):
        p.wait(250)
        if len(got) == 2:
            break
    eq(sorted(got), ['postcard-death-valley-back.jpg', 'postcard-death-valley-front.jpg'])
    p.c.close()


@check
def light_and_dark(b):
    """Dark follows the device or your choice, stays after a reload, and words stay readable in both."""
    p = Person(b)
    p.js(DV)
    p.js("()=>{stab='look';go('settings')}")
    p.wait(200)
    eq(p.js("[...document.querySelectorAll('#tv2set a')].map(a=>a.getAttribute('href'))"), ['../', '../next/'], 'the other two versions are one press away')
    p.g.click('[data-look=dark]')
    eq(p.js("document.documentElement.classList.contains('dk')"), True)
    p.g.reload()
    p.wait(700)
    eq(p.js("document.documentElement.classList.contains('dk')"), True)
    lum = "()=>{const L=c=>{const f=c.match(/[\\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]},s=getComputedStyle(document.body),a=L(s.color),b=L(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}"
    assert p.js(lum) > 7
    # One press in the top bar switches, on any page, and says what it will do
    p.go('home')
    eq(p.g.get_attribute('#lkt', 'aria-label'), 'Switch to light')
    p.g.click('#lkt')
    eq([p.g.get_attribute('#lkt', 'aria-label'), p.js('lookOf()'), p.js('view')], ['Switch to dark', 'light', 'home'])
    # A trip fills a phone's screen and hides the top bar, so its menu has the switch too
    p.g.set_viewport_size({'width': 390, 'height': 844})
    p.js("openTrip('dv')")
    p.wait(400)
    p.g.click('#v-one [data-omenu]')
    p.g.click('#omnd [data-look=dark]')
    p.wait(200)
    eq(p.js("[document.documentElement.classList.contains('dk'),view,!!openDlg()]"), [True, 'one', False])
    p.js("lookSet('light')")
    eq(p.js("document.documentElement.classList.contains('dk')"), False)
    assert p.js(lum) > 7
    p.c.close()


@check
def nothing_here_changes_the_other_versions(b):
    """Words, answers, hearts and must dos live in their own records. The original and the new look open the same trips beside them and leave them alone."""
    p = Person(b)
    p.js(SEED)
    p.js("""async()=>{gset('parks27me','Matt');await duoPut('say','2026-10-21',{text:'Mine alone',trip:'t1',date:'2026-10-21'});await duoPut('love','x1',{v:1});await duoPut('mark','i1',{v:-1,trip:'t1',text:'x'})}""")
    p.wait(500)
    before = p.js('[HUB.duo,HUB.log,HUB.past].map(o=>JSON.stringify(Object.values(o).sort((a,b)=>a.id<b.id?-1:1)))')
    for other in ('', 'next/'):
        if not (ROOT / other / 'index.html').exists():
            continue
        p.g.goto(f'http://127.0.0.1:{PORT}/{other}')
        p.wait(900)
        eq(p.js("[HUB.past.t1.name,HUB.log.e1.title]"), ['Coast week', 'Beach day'], other or 'original')
        p.js("hubSet('hikes','hx',{id:'hx',n:'From elsewhere',park:'olym',date:'2026-10-22',trip:'t1',mi:2,rate:0,url:'',note:'',by:'A'})")
        p.wait(400)
    p.open()
    eq(p.js('[HUB.duo,HUB.log,HUB.past].map(o=>JSON.stringify(Object.values(o).sort((a,b)=>a.id<b.id?-1:1)))'), before)
    eq(p.js("HUB.hikes.hx?.n") if (ROOT / 'index.html').exists() else 'From elsewhere', 'From elsewhere', 'an edit there shows here')
    # A backup holds them, and loading it on a new device brings them back
    p.js("()=>{window.got='';window.file=async(n,d)=>{window.got=Array.isArray(d)?d.join(''):d}}")
    p.js('backup()')
    p.g.wait_for_function('window.got.length>50', timeout=10000)
    q = Person(b)
    q.js('t=>load(t)', p.js('got'))
    q.wait(200)
    q.g.click('#bk-go')
    q.wait(900)
    eq(q.js("[duoL('say').map(x=>x.text),duoL('love').length,duoL('mark').map(x=>x.v)]"), [['Mine alone'], 1, [-1]])
    q.c.close()
    p.c.close()


@check
def your_own_place_to_stay(b):
    """A rental house goes on a day by name and address, found on the map or not, and it survives a reload."""
    p = Person(b)
    hit = {'features': []}
    p.c.route('https://photon.komoot.io/**', lambda r: r.fulfill(json=hit, headers={'access-control-allow-origin': '*'}))
    p.js("()=>{const x=blank();x.name='Desert';const s=mk(PARKS.zion);s.d=3;x.trips[0].stops=[s];x.at=1;addPlan(x);cur=x.id;dk=s.k+'_0';go('days')}")
    p.wait(500)
    bed = "()=>{const A=planDays(plan()).filter(D=>D.kind==='stop');return A.map(D=>bedOf(D)?.n||'')}"
    first = "()=>Object.values(plan().trips[0].stops[0].x||{}).filter(bed)"
    p.g.click('.night [data-own=""]')
    p.g.click('#my-save')
    assert 'name or an address' in p.g.inner_text('#my-err')
    p.g.fill('#my-n', 'The red house')
    p.g.fill('#my-a', '412 Canyon Rd, Springdale, UT')
    p.g.fill('#my-x0', 'Code is on the fridge')
    p.g.click('#my-save')
    p.wait(1200)
    eq(p.js(bed)[:2], ['The red house'] * 2)
    x = p.js(first)[0]
    eq([x['lat'], x['note']], [None, 'Address: 412 Canyon Rd, Springdale, UT\nCode is on the fridge'])
    assert '412 Canyon Rd' in p.g.inner_text('.night')
    assert '412%20Canyon' in p.g.get_attribute('.night a', 'href')
    # A near miss is not good enough for a pin, but the right house number is
    f = lambda n: {'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [-112.99, 37.19]}, 'properties': {'housenumber': n, 'street': 'Canyon Road', 'city': 'Springdale', 'state': 'Utah', 'countrycode': 'US', 'osm_key': 'place', 'osm_value': 'house'}}
    hit['features'] = [f('99')]
    p.g.click('.night [data-own]')
    eq(p.g.input_value('#my-a'), '412 Canyon Rd, Springdale, UT')
    p.g.fill('#my-a', '414 Canyon Rd, Springdale, UT')
    p.g.click('#my-save')
    p.wait(1500)
    eq(p.js(first)[0]['lat'], None, 'wrong house')
    hit['features'] = [f('416')]
    p.g.click('.night [data-own]')
    p.g.fill('#my-a', '416 Canyon Rd, Springdale, UT')
    p.g.click('#my-save')
    p.wait(1500)
    eq(p.js(first)[0]['lat'], 37.19, 'right house')
    # A second place from day 2 on leaves the first night alone
    p.js("()=>openDay(plan().trips[0].stops[0].k+'_1')")
    p.wait(400)
    p.js("()=>ownOpen('')")
    p.g.fill('#my-n', 'A friend\'s')
    p.g.click('#my-save')
    p.wait(600)
    eq(p.js(bed)[:2], ['The red house', 'A friend\'s'])
    p.wait(700)
    p.open()
    eq(p.js("()=>{const q=Object.values(P).find(p=>p.name==='Desert');return Object.values(q.trips[0].stops[0].x).map(x=>x.n).sort()}"), ['A friend\'s', 'The red house'])
    p.c.close()


@check
def stops_between_home_and_the_first_place(b):
    """Day 1 shows home, then the first place, and any number of stops go between them in driving order."""
    for phone in (False, True):
        p = Person(b, phone=phone)
        p.js("()=>{const x=blank();x.name='Washington DC';const s=mk({n:'Washington DC',lat:38.9,lon:-77.04});s.d=3;x.trips[0].stops=[s];x.at=1;addPlan(x);cur=x.id;dk=s.k+'_0';go('days')}")
        p.wait(500)
        rows = "()=>[...document.querySelectorAll('#dday .sch .itx')].map(x=>x.textContent)"
        eq(p.js(rows)[:2], ['Home', 'Washington DC'])
        y = p.js("()=>[...document.querySelectorAll('#dday h3')].map(x=>x.textContent)")
        assert y.index('Add your own activity') < y.index('Ideas near here'), y
        p.js("()=>{wayPut({n:'Wheeling',c:'town',lat:40.06,lon:-80.72});wayPut({n:'Columbus',c:'town',lat:39.96,lon:-83})}")
        p.wait(400)
        eq(p.js(rows)[:3], ['Home', 'Columbus', 'Wheeling'])
        assert p.js('()=>planDays(plan())[0].id===dk'), 'the stops left day 1'
        eq(p.js(rows)[-1], 'Washington DC', 'where the drive is heading')
        assert p.g.locator('#dw-n').count() == 1
        p.js("()=>startAt(true)")
        p.wait(300)
        p.js("()=>{const put=FX.put;fixClose();put({n:'Louisville',lat:38.25,lon:-85.76})}")
        p.wait(900)
        eq(p.js(rows)[0], 'Louisville')
        p.open()
        eq(p.js("()=>Object.values(P).find(p=>p.name==='Washington DC').trips[0].fp"), {'n': 'Louisville', 'lat': 38.25, 'lon': -85.76})
        p.c.close()


@check
def an_address_is_found(b):
    """Typing an address for your own place lists matches, and pressing one fills it in with its pin."""
    p = Person(b)
    hit = {'features': [{'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [-77.01, 38.89]}, 'properties': {'housenumber': '12', 'street': 'East Capitol Street', 'city': 'Washington', 'state': 'DC', 'countrycode': 'US', 'osm_key': 'place', 'osm_value': 'house'}}]}
    p.c.route('https://photon.komoot.io/**', lambda r: r.fulfill(json=hit, headers={'access-control-allow-origin': '*'}))
    p.js("()=>{const x=blank();const s=mk({n:'Washington DC',lat:38.9,lon:-77.04});s.d=3;x.trips[0].stops=[s];x.at=1;addPlan(x);cur=x.id;dk=s.k+'_0';go('days')}")
    p.wait(400)
    p.g.click('.night [data-own=""]')
    p.g.fill('#my-n', 'Rental')
    p.g.locator('#my-a').press_sequentially('12 East Cap', delay=20)
    p.g.click('#myd #sgl0 [data-fni]')
    eq(p.g.input_value('#my-a'), '12 East Capitol Street, Washington, DC')
    p.g.click('#my-save')
    p.wait(500)
    eq(p.js("()=>{const x=Object.values(plan().trips[0].stops[0].x)[0];return [x.n,x.lat,x.note]}"), ['Rental', 38.89, 'Address: 12 East Capitol Street, Washington, DC'])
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
