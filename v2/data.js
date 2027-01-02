// Parks: id | name | lat | lon (driving gateway where the park needs a boat) | season Jan..Dec: 3 best, 2 good, 1 poor, 0 closed or severe
const PARKS=Object.fromEntries(`acad|Acadia|44.35|-68.21|000123333310
badl|Badlands|43.75|-102|111233223321
bibe|Big Bend|29.27|-103.3|333211111233
bisc|Biscayne|25.46|-80.33|333321111123
blca|Black Canyon of the Gunnison|38.55|-107.69|001233333310
cave|Carlsbad Caverns|32.18|-104.44|223332223332
chis|Channel Islands|34.25|-119.27|112333223321
chir|Chiricahua|32.01|-109.34|223332123332
cong|Congaree|33.79|-80.78|223332112332
crla|Crater Lake|42.9|-122.14|000012333200
cuva|Cuyahoga Valley|41.26|-81.56|111233223321
drto|Dry Tortugas|24.56|-81.8|223332211122
ever|Everglades|25.39|-80.6|333321111123
jeff|Gateway Arch|38.62|-90.18|112333223321
glac|Glacier|48.7|-113.72|000012333100
grte|Grand Teton|43.75|-110.7|111123333201
grba|Great Basin|39.01|-114.22|000112333210
grsa|Great Sand Dunes|37.73|-105.51|111233223321
grsm|Great Smoky Mountains|35.61|-83.43|112333223321
gumo|Guadalupe Mountains|31.89|-104.86|223332223332
hosp|Hot Springs|34.51|-93.05|223332112332
indu|Indiana Dunes|41.65|-87.05|011123333310
isro|Isle Royale|47.47|-87.89|000012233000
kica|Kings Canyon|36.74|-118.96|000123333210
lavo|Lassen Volcanic|40.49|-121.51|000002333200
maca|Mammoth Cave|37.19|-86.1|223333333332
meve|Mesa Verde|37.23|-108.46|000133333310
mora|Mount Rainier|46.79|-121.73|000001333100
neri|New River Gorge|37.97|-81.08|112333223321
noca|North Cascades|48.67|-121.24|000012333200
pefo|Petrified Forest|34.97|-109.78|123332223321
pinn|Pinnacles|36.49|-121.15|233331001232
romo|Rocky Mountain|40.36|-105.6|000013333200
sagu|Saguaro|32.25|-111|333310001233
sequ|Sequoia|36.57|-118.77|000123333210
shen|Shenandoah|38.53|-78.43|001233223310
thro|Theodore Roosevelt|46.98|-103.54|000123233210
voya|Voyageurs|48.45|-92.85|000012333100
whsa|White Sands|32.78|-106.17|223331112332
wica|Wind Cave|43.56|-103.48|111233333321
yell|Yellowstone|44.6|-110.5|000023333200
yose|Yosemite|37.75|-119.59|000133223310
arch|Arches|38.73|-109.59|223331112332
brca|Bryce Canyon|37.6|-112.17|111233333321
cany|Canyonlands|38.46|-109.82|223331112332
care|Capitol Reef|38.29|-111.26|112332223321
deva|Death Valley|36.46|-116.87|333200000123
grca|Grand Canyon|36.06|-112.14|112332223321
jotr|Joshua Tree|33.87|-115.9|333310001233
olym|Olympic|47.97|-123.5|111122333211
redw|Redwood|41.3|-124|111223333211
zion|Zion|37.2|-112.98|112332223321`.split('\n').map(l=>{const [id,n,lat,lon,s]=l.split('|');return [id,{id,n,lat:+lat,lon:+lon,s}]}));
const SEEN=['arch','brca','cany','care','deva','grca','jotr','olym','redw','zion'];
const TODO=Object.keys(PARKS).filter(k=>!SEEN.includes(k));
const PTS={home:{id:'home',n:'Indianapolis',lat:39.77,lon:-86.16},sea:{id:'sea',n:'Seattle airport',lat:47.45,lon:-122.31},slc:{id:'slc',n:'Salt Lake City airport',lat:40.79,lon:-111.98}};

// Estimated road miles and hours for the planned legs. Any other pair is estimated from distance.
const LEGS=Object.fromEntries(`home-jeff 245 3.75,jeff-hosp 400 6.5,hosp-pefo 1110 16,pefo-sagu 250 4.75,sagu-chir 120 2,chir-whsa 240 4.25,whsa-cave 165 3,cave-gumo 40 .75,gumo-bibe 255 4.5,bibe-bisc 1700 25,bisc-ever 25 .6,ever-drto 155 3.5,drto-cong 800 12.5,cong-home 640 10,home-indu 160 2.75,indu-isro 460 8.5,isro-voya 390 7.5,voya-thro 520 8.5,thro-wica 260 4.5,wica-badl 110 2,badl-grte 570 9.5,grte-yell 60 1.5,yell-glac 400 7.5,glac-noca 490 9.5,noca-mora 220 4.5,mora-crla 370 7,crla-lavo 230 4.5,lavo-pinn 340 6,pinn-chis 260 4.5,chis-sequ 200 4,sequ-kica 45 1.5,kica-yose 150 3.5,yose-grba 390 8,grba-meve 450 8,meve-blca 150 4,blca-grsa 215 4.25,grsa-romo 270 5,romo-home 1110 17,romo-jeff 900 13.5,home-cuva 300 4.75,cuva-acad 960 15,acad-shen 800 13,shen-neri 190 3.75,neri-grsm 285 5,grsm-maca 230 4.25,maca-home 205 3.25,maca-hosp 440 7,cong-grsm 260 4.5,home-hosp 650 10,hosp-bibe 800 12.5,gumo-whsa 185 3.25,pefo-jeff 1275 18.5,home-neri 370 6,shen-grsm 370 6,grsa-meve 210 4,blca-home 1350 21,home-badl 1070 16,wica-grte 480 8.5,glac-thro 500 9,thro-home 1180 17.5,voya-home 850 13.5,sea-noca 120 2.5,grba-slc 235 3.75,acad-home 1200 19,cong-bisc 600 9,drto-home 1330 20,cuva-indu 290 4.5,bibe-drto 1830 27,bibe-ever 1700 25,bisc-drto 130 3,ever-cong 690 10.5,hosp-drto 1290 20,hosp-bisc 1170 17.5,hosp-ever 1180 17.5,gumo-bisc 1900 28,cave-bisc 1900 28,cave-drto 2030 30,isro-home 640 11,isro-cuva 720 12.5,isro-acad 1250 22`.split(',').map(l=>{const [k,m,h]=l.split(' ');return [k,[+m,+h]]}));

// Options. Each stop is park:days, with +n for full driving days before arrival. ret = days used getting home (0 = same day as the last stop).
const T=(name,start,stops,ret,x={})=>({name,start,stops,ret,...x});
const WEST1='indu:1 isro:3+2 voya:3 thro:2+1 wica:2 badl:2 grte:4+1 yell:4 glac:5 noca:4 mora:3 crla:3 lavo:3 pinn:2 chis:2 sequ:2 kica:1 yose:4 grba:4 meve:3 blca:2 grsa:2 romo:4';
const PRE=[
{id:'one',name:'One trip',trips:[T('The whole country','2027-04-03','maca:1 hosp:2 pefo:1+2 sagu:3 chir:2 whsa:2 cave:2 gumo:1 bibe:4 bisc:1+4 ever:3 drto:4 cong:1+2 grsm:4 neri:3 shen:4 acad:4+2 cuva:2+2 indu:3 isro:3+2 voya:3 thro:2+1 wica:2 badl:3 grte:4+1 yell:5 glac:7 noca:4 mora:4 crla:3 lavo:3 pinn:1 chis:2 sequ:2 kica:1 yose:4 grba:4 meve:3 blca:2 grsa:2 romo:4 jeff:1+2',0)]},
{id:'two',name:'Two trips',trips:[T('South and East','2027-03-06','maca:1 hosp:2 pefo:1+2 sagu:3 chir:2 whsa:2 cave:2 gumo:1 bibe:4 bisc:1+4 ever:3 drto:4 cong:1+2 grsm:4 neri:3 shen:4 acad:4+2 cuva:2+2',1),T('North and West','2027-06-19',WEST1+' jeff:1+2',0)]},
{id:'three',name:'Three trips',trips:[T('Southern loop','2027-03-06','jeff:1 hosp:2 pefo:1+2 sagu:3 chir:2 whsa:2 cave:2 gumo:1 bibe:4 bisc:1+4 ever:3 drto:4 cong:1+2',2),T('Grand western loop','2027-06-19',WEST1,3),T('Eastern fall loop','2027-10-09','cuva:2 acad:4+2 shen:3+2 neri:3 grsm:4 maca:3',0)]},
{id:'eight',name:'Eight trips',trips:[T('Southwest','2027-02-27','hosp:2 bibe:3+1 gumo:1 cave:1 whsa:1 chir:2 sagu:1 pefo:2 jeff:1+1',0),T('Appalachians','2027-04-17','neri:2 shen:2 grsm:3 maca:2',0),T('Colorado','2027-06-05','romo:3+1 grsa:2 meve:1 blca:2',3),T('Northern Rockies','2027-07-10','badl:2+1 wica:1 grte:3 yell:3 glac:4 thro:1',2),T('Lake Superior','2027-08-14','indu:1 isro:2+1 voya:3',2),T('Pacific','2027-09-11','noca:2 mora:2 crla:2 lavo:2 pinn:2 chis:1 sequ:1 kica:1 yose:2 grba:2',1,{from:'sea',to:'slc'}),T('Acadia','2027-10-09','cuva:1 acad:3+2',3),T('Florida','2027-12-04','cong:2 bisc:1+1 ever:2 drto:2',3)]}
].map((p,o)=>({id:p.id,name:p.name,order:o,trips:p.trips.map((t,i)=>({k:p.id+i,name:t.name,start:t.start,ret:t.ret,from:t.from||'home',to:t.to||'home',stops:t.stops.split(' ').map(s=>{const [,id,d,x]=s.match(/(\w+):(\d+)(?:\+(\d+))?/);return {k:p.id+i+id,id,n:PARKS[id].n,lat:PARKS[id].lat,lon:PARKS[id].lon,d:+d,t:+(x||0),note:''}})}))}));
