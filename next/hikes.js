// Well-known hikes at each park, chosen by hand. Distances are approximate round trips in miles.
// These are not AllTrails rankings. Each park links to its AllTrails page for current ratings and conditions.
const HIKES=Object.fromEntries(`acad>Beehive Loop|1.5|Hard;Jordan Pond Path|3.3|Easy;Ocean Path|4.4|Easy;Cadillac North Ridge|4.4|Moderate
badl>Notch Trail|1.5|Moderate;Door Trail|0.75|Easy;Saddle Pass|0.7|Hard;Castle Trail|10|Moderate
bibe>Lost Mine Trail|4.8|Moderate;Santa Elena Canyon|1.7|Moderate;Window Trail|5.6|Moderate;Emory Peak|10.5|Hard
bisc>Convoy Point Jetty Trail|0.8|Easy;Boca Chita Key loop, by boat|0.5|Easy;Elliott Key, by boat|1.5|Easy
blca>Warner Point|1.5|Moderate;Oak Flat Loop|2|Hard;Cedar Point|0.7|Easy
cave>Big Room Trail|1.25|Easy;Natural Entrance Trail|1.25|Hard;Chihuahuan Desert Nature Trail|0.5|Easy
chis>Potato Harbor|5|Moderate;Cavern Point Loop|2|Moderate;Smugglers Cove|7.5|Hard;Inspiration Point on Anacapa|1.5|Easy
chir>Echo Canyon Loop|3.3|Moderate;Heart of Rocks Loop|7.3|Hard;Sugarloaf Mountain|1.8|Moderate;Massai Point Nature Trail|0.5|Easy
cong>Boardwalk Loop|2.6|Easy;Weston Lake Loop|4.5|Easy;Oakridge Trail|7|Moderate
crla>Garfield Peak|3.6|Hard;Watchman Peak|1.6|Moderate;Mount Scott|4.4|Hard;Sun Notch|0.8|Easy
cuva>Ledges Trail|2.2|Moderate;Brandywine Gorge Loop|1.5|Moderate;Beaver Marsh on the Towpath|1.5|Easy
drto>Fort Jefferson moat wall|0.6|Easy;Bush Key shoreline, when open|1|Easy
ever>Anhinga Trail|0.8|Easy;Gumbo Limbo Trail|0.4|Easy;Shark Valley loop, by bike or on foot|15|Easy
jeff>Arch grounds and riverfront|1.5|Easy
glac>Hidden Lake Overlook|2.7|Moderate;Highline Trail to the Loop|11.8|Hard;Grinnell Glacier|10.6|Hard;Avalanche Lake|4.6|Moderate
grte>Cascade Canyon, with the boat|9|Moderate;Taggart Lake|3|Easy;Jenny Lake Loop|7.1|Moderate;Delta Lake|7.5|Hard
grba>Bristlecone Trail|2.8|Moderate;Alpine Lakes Loop|2.7|Moderate;Wheeler Peak|8.6|Hard
grsa>High Dune on First Ridge|2.5|Hard;Star Dune|7|Hard;Mosca Pass|7|Moderate;Zapata Falls, nearby|1|Moderate
grsm>Alum Cave to Mount LeConte|11|Hard;Charlies Bunion|8|Hard;Andrews Bald|3.5|Moderate;Rainbow Falls|5.4|Hard
gumo>Guadalupe Peak|8.4|Hard;Devil's Hall|3.8|Moderate;McKittrick Canyon to Pratt Cabin|4.8|Moderate;Smith Spring Loop|2.3|Moderate
hosp>Grand Promenade|0.5|Easy;Peak Trail|1.2|Moderate;Goat Rock Trail|2.2|Moderate
indu>Dune Succession Trail|1|Moderate;Cowles Bog Trail|4.7|Moderate;Mount Baldy Beach Trail|0.8|Moderate
isro>Scoville Point|4.2|Moderate;Suzy's Cave|3.8|Moderate;Mount Franklin|10|Hard
kica>Mist Falls|8|Moderate;Zumwalt Meadow|1.5|Easy;General Grant Tree|0.5|Easy;Big Baldy Ridge|4.4|Moderate
lavo>Bumpass Hell|3|Moderate;Lassen Peak|5|Hard;Kings Creek Falls|3|Moderate;Cinder Cone|4|Hard
maca>Cedar Sink|2|Moderate;Heritage Trail|0.3|Easy;Green River Bluffs|2.5|Moderate
meve>Petroglyph Point|2.4|Moderate;Point Lookout|2.2|Moderate;Spruce Canyon|2.4|Moderate;Knife Edge|2|Easy
mora>Skyline Trail|5.5|Hard;Naches Peak Loop|3.4|Moderate;Burroughs Mountain|7|Hard;Comet Falls|3.8|Moderate
neri>Long Point|3.2|Easy;Endless Wall|2.4|Moderate;Grandview Rim|3.2|Moderate;Sandstone Falls Boardwalk|0.5|Easy
noca>Maple Pass Loop|7.2|Hard;Blue Lake|4.4|Moderate;Cascade Pass|7.4|Hard;Diablo Lake Trail|7.6|Moderate
pefo>Blue Mesa|1|Moderate;Crystal Forest|0.8|Easy;Giant Logs|0.4|Easy;Long Logs|1.6|Easy
pinn>High Peaks via Condor Gulch|6|Hard;Bear Gulch Cave and Reservoir|2.2|Moderate;Balconies Cave Loop, west side|2.4|Moderate
romo>Emerald Lake|3.2|Moderate;Alberta Falls|1.6|Easy;The Loch|5.7|Moderate;Sky Pond|9|Hard
sagu>Valley View Overlook|0.8|Easy;Signal Hill Petroglyphs|0.3|Easy;Wasson Peak via King Canyon|7|Hard
sequ>Congress Trail|3|Easy;Moro Rock|0.5|Moderate;Tokopah Falls|3.4|Moderate;Crescent Meadow to Tharp's Log|1.8|Easy
shen>Old Rag|9.4|Hard;Dark Hollow Falls|1.4|Moderate;Stony Man|1.6|Easy;Hawksbill Summit|1.7|Moderate
thro>Wind Canyon|0.4|Easy;Caprock Coulee Loop|4.4|Moderate;Painted Canyon Nature Trail|0.9|Moderate;Petrified Forest Loop|10.3|Moderate
voya>Blind Ash Bay|2.5|Moderate;Oberholtzer Trail|1.7|Easy;Echo Bay Trail|2.5|Easy
whsa>Alkali Flat|5|Hard;Dune Life Nature Trail|1|Moderate;Playa Trail|0.5|Easy
wica>Rankin Ridge|1|Moderate;Wind Cave Canyon|3.6|Easy;Lookout Point and Centennial Loop|4.5|Moderate;Cold Brook Canyon|2.8|Moderate
yell>Grand Prismatic Overlook|1.6|Easy;Upper Geyser Basin and Old Faithful|4|Easy;Brink of the Lower Falls|0.7|Hard;Mount Washburn|6.4|Hard
yose>Mist Trail to Vernal and Nevada Falls|5.4|Hard;Mirror Lake|2|Easy;Sentinel Dome and Taft Point|5|Moderate;Upper Yosemite Fall|7.2|Hard
arch>Delicate Arch|3|Moderate;Devils Garden Loop|7.9|Hard;The Windows|1|Easy
brca>Queen's Garden and Navajo Loop|3|Moderate;Fairyland Loop|8|Hard;Mossy Cave|0.8|Easy
cany>Mesa Arch|0.6|Easy;Grand View Point|2|Easy;Chesler Park Loop|10|Hard
care>Hickman Bridge|1.7|Moderate;Cassidy Arch|3.4|Hard;Capitol Gorge|2|Easy
deva>Golden Canyon and Gower Gulch|4.3|Moderate;Mesquite Flat Dunes|2|Moderate;Badwater Salt Flat|1.8|Easy
grca>South Kaibab to Cedar Ridge|3|Hard;Rim Trail, any stretch|2|Easy;Shoshone Point|2.1|Easy
jotr>Hidden Valley|1|Easy;Ryan Mountain|3|Hard;Arch Rock|1.4|Easy
olym>Hall of Mosses|0.8|Easy;Hurricane Hill|3.2|Moderate;Sol Duc Falls|1.6|Easy;Rialto Beach to Hole-in-the-Wall|3.3|Easy
redw>Lady Bird Johnson Grove|1.5|Easy;Fern Canyon|1|Easy;Trillium Falls|2.7|Moderate;Tall Trees Grove|4.5|Hard
zion>Angels Landing|5.4|Hard;The Narrows, bottom up|9|Hard;Canyon Overlook|1|Moderate;Emerald Pools|3|Moderate`.split('\n').map(l=>{const [k,v]=l.split('>');return [k,v.split(';').map(h=>{const [n,m,d]=h.split('|');return {n,m:+m,d}})]}));
const ATS={acad:'maine/acadia',badl:'south-dakota/badlands',bibe:'texas/big-bend',bisc:'florida/biscayne',blca:'colorado/black-canyon-of-the-gunnison',cave:'new-mexico/carlsbad-caverns',chis:'california/channel-islands',chir:'arizona/chiricahua',cong:'south-carolina/congaree',crla:'oregon/crater-lake',cuva:'ohio/cuyahoga-valley',drto:'florida/dry-tortugas',ever:'florida/everglades',jeff:'missouri/gateway-arch',glac:'montana/glacier',grte:'wyoming/grand-teton',grba:'nevada/great-basin',grsa:'colorado/great-sand-dunes+',grsm:'tennessee/great-smoky-mountains',gumo:'texas/guadalupe-mountains',hosp:'arkansas/hot-springs',indu:'indiana/indiana-dunes',isro:'michigan/isle-royale',kica:'california/kings-canyon',lavo:'california/lassen-volcanic',maca:'kentucky/mammoth-cave',meve:'colorado/mesa-verde',mora:'washington/mount-rainier',neri:'west-virginia/new-river-gorge+',noca:'washington/north-cascades',pefo:'arizona/petrified-forest',pinn:'california/pinnacles',romo:'colorado/rocky-mountain',sagu:'arizona/saguaro',sequ:'california/sequoia',shen:'virginia/shenandoah',thro:'north-dakota/theodore-roosevelt',voya:'minnesota/voyageurs',whsa:'new-mexico/white-sands',wica:'south-dakota/wind-cave',yell:'wyoming/yellowstone',yose:'california/yosemite',arch:'utah/arches',brca:'utah/bryce-canyon',cany:'utah/canyonlands',care:'utah/capitol-reef',deva:'california/death-valley',grca:'arizona/grand-canyon',jotr:'california/joshua-tree',olym:'washington/olympic',redw:'california/redwood',zion:'utah/zion'};
const ATURL=id=>'https://www.alltrails.com/parks/us/'+(ATS[id].endsWith('=')?ATS[id].slice(0,-1):ATS[id].replace('+','')+'-national-park'+(ATS[id].endsWith('+')?'-and-preserve':''));
