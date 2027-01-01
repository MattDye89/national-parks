// How long to stay at each park. Each line is park, low, typical, high and how many guides cover it.
// These are the middle values from six published guides, most by people who have visited nearly all the parks.
const STAYSRC=[['Travel Noire','https://travelnoire.com/how-long-to-spend-at-each-national-park'],['A Life of Adventures','https://alifeofadventures.com/blog/how-long-to-spend-at-each-national-park/'],['545 Travel','https://www.545travel.com/national-park-times/'],['See You On Trails','https://seeyouontrails.com/how-many-days'],['Cre8Travel','https://www.cre8travel.com/product-static/articles/every-national-park-at-a-glance/'],['Flannels or Flip Flops','https://www.flannelsorflipflops.com/us-national-parks-list/']];
const REC=Object.fromEntries(`acad 2 3 4 6
arch 1 2 2 6
badl 1 1 2 6
bibe 3 3 4 6
bisc 1 1 2 6
blca 1 1 1 6
brca 1 2 2 6
cany 1 2 3 6
care 1 2 2 6
cave 1 1 1 6
chir 1 1 1 1
chis 1 2 2 6
cong 1 1 1 6
crla 1 2 2 6
cuva 1 2 2 6
dena 3 3 4 6
deva 2 2 3 6
drto 1 2 2 6
ever 1 2 2 6
gaar 4 4 5 6
glac 3 4 5 6
glba 2 3 3 6
grba 2 2 2 5
grca 2 3 4 6
grsa 1 2 2 6
grsm 2 3 4 6
grte 2 3 4 6
gumo 1 2 3 6
hale 2 2 2 6
havo 2 2 2 6
hosp 1 1 2 6
indu 1 2 2 6
isro 3 4 5 6
jeff 1 1 1 6
jotr 1 2 3 6
katm 2 3 4 6
kefj 2 2 2 6
kica 2 2 3 6
kova 2 3 4 4
lacl 2 3 3 5
lavo 2 2 3 6
maca 1 1 2 6
meve 1 2 2 6
mora 2 3 3 6
neri 2 2 2 6
noca 2 3 4 6
npsa 5 5 5 5
olym 3 3 5 6
pefo 1 1 1 6
pinn 1 2 2 6
redw 2 3 3 6
romo 2 3 4 6
sagu 1 2 2 6
sequ 2 2 2 6
shen 2 2 2 6
thro 2 2 2 6
viis 3 4 5 6
voya 2 3 4 6
whsa 1 1 1 6
wica 1 1 1 6
wrst 3 3 4 6
yell 4 5 5 6
yose 3 3 4 6
zion 2 3 4 6`.split('\n').map(l=>{const [k,a,b,c,n]=l.split(' ');return [k,{lo:+a,d:+b,hi:+c,n:+n}]}));
const recDays=id=>REC[id]?.d||0,recSay=id=>{const r=REC[id];return !r?'':r.lo===r.hi?`${r.lo} ${r.lo===1?'day':'days'}`:`${r.lo} to ${r.hi} days`};
