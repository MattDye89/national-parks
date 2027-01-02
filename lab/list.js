// key | featured/quality phrase | plain search
const LIST=`acad|Acadia National Park|Jordan Pond Bubbles Acadia autumn
badl|Badlands National Park|Badlands National Park sunset formations
bibe|Big Bend National Park|Santa Elena Canyon Big Bend
bisc|Biscayne National Park|Biscayne National Park Boca Chita lighthouse
blca|Black Canyon of the Gunnison|Painted Wall Black Canyon Gunnison
brca|Bryce Canyon|Bryce Canyon amphitheater sunrise
cany|Canyonlands|Mesa Arch sunrise Canyonlands
care|Capitol Reef|Capitol Reef Cathedral Valley Temple of the Sun
cave|Carlsbad Caverns|Carlsbad Caverns Big Room
chis|Channel Islands National Park|Anacapa Inspiration Point Channel Islands
chir|Chiricahua National Monument|Chiricahua National Monument rocks Echo Canyon
cong|Congaree National Park|Congaree cypress boardwalk Cedar Creek
crla|Crater Lake|Crater Lake Wizard Island
cuva|Cuyahoga Valley National Park|Brandywine Falls Cuyahoga Valley
drto|Dry Tortugas|Fort Jefferson Dry Tortugas aerial
ever|Everglades National Park|Everglades National Park sawgrass sunset
jeff|Gateway Arch|Gateway Arch St. Louis sunrise
glac|Glacier National Park (U.S.)|Glacier National Park Saint Mary Lake Wild Goose Island
grte|Grand Teton National Park|Grand Teton Snake River Overlook Schwabacher
grba|Great Basin National Park|Great Basin National Park bristlecone Wheeler Peak
grsa|Great Sand Dunes|Great Sand Dunes National Park dunes
grsm|Great Smoky Mountains National Park|Great Smoky Mountains sunrise ridges
gumo|Guadalupe Mountains National Park|El Capitan Guadalupe Mountains
hosp|Hot Springs National Park|Hot Springs National Park Bathhouse Row
indu|Indiana Dunes National Park|Indiana Dunes lake Michigan beach
isro|Isle Royale National Park|Isle Royale National Park shore
kica|Kings Canyon National Park|Kings Canyon National Park Rae Lakes
lavo|Lassen Volcanic National Park|Lassen Peak Manzanita Lake
maca|Mammoth Cave National Park|Mammoth Cave National Park cave
meve|Mesa Verde National Park|Cliff Palace Mesa Verde
mora|Mount Rainier National Park|Mount Rainier wildflowers Paradise Reflection Lakes
neri|New River Gorge|New River Gorge Bridge autumn
noca|North Cascades National Park|Diablo Lake North Cascades
olym|Olympic National Park|Rialto Beach Olympic National Park sunset
pefo|Petrified Forest National Park|Blue Mesa Petrified Forest
pinn|Pinnacles National Park|Pinnacles National Park rocks High Peaks
redw|Redwood National|Redwood National Park trees fog
romo|Rocky Mountain National Park|Rocky Mountain National Park Dream Lake Hallett
sagu|Saguaro National Park|Saguaro National Park sunset
sequ|Sequoia National Park|Sequoia National Park giant sequoia General Sherman
shen|Shenandoah National Park|Shenandoah National Park Skyline Drive overlook
thro|Theodore Roosevelt National Park|Theodore Roosevelt National Park bison badlands
voya|Voyageurs National Park|Voyageurs National Park lake
whsa|White Sands National|White Sands National Park dunes sunset
wica|Wind Cave National Park|Wind Cave National Park prairie bison
yell|Yellowstone National Park|Grand Prismatic Spring aerial
yose|Yosemite National Park|Yosemite Valley Tunnel View
zion|Zion National Park|Zion Canyon Watchman sunset
arch|Arches National Park|Delicate Arch sunset
deva|Death Valley National Park|Zabriskie Point sunrise
grca|Grand Canyon National Park|Grand Canyon sunset South Rim
jotr|Joshua Tree National Park|Joshua Tree National Park sunset
dena|Denali National Park|Denali Wonder Lake reflection
gaar|Gates of the Arctic|Arrigetch Peaks Gates of the Arctic
glba|Glacier Bay National Park|Margerie Glacier Glacier Bay
katm|Katmai National Park|Brooks Falls bear Katmai
kefj|Kenai Fjords National Park|Kenai Fjords Exit Glacier
kova|Kobuk Valley National Park|Great Kobuk Sand Dunes
lacl|Lake Clark National Park|Lake Clark National Park
wrst|Wrangell-St. Elias|Wrangell St Elias mountains Kennecott
hale|Haleakalā National Park|Haleakala crater sunrise
havo|Hawaii Volcanoes National Park|Kilauea lava Hawaii Volcanoes
npsa|National Park of American Samoa|National Park of American Samoa Ofu beach
viis|Virgin Islands National Park|Trunk Bay Virgin Islands National Park
r1|U.S. Route 50 in Nevada|Loneliest Road Nevada highway 50
r2|U.S. Route 163|U.S. Route 163 Monument Valley road
r3|Blue Ridge Parkway|Blue Ridge Parkway autumn Linn Cove Viaduct
r4|Utah State Route 12|Utah Scenic Byway 12 road
t1|trail blaze|white blaze tree Appalachian Trail
t2|hiking trail national park|hikers trail national park NPS
c1|campfire|campfire tent night campground
n1|Milky Way|Milky Way national park night sky
b1|American bison|bison road Yellowstone
m1|road trip|recreational vehicle desert road camping`.split('\n').map(l=>l.split('|'));
