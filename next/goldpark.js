// A national park gets its own gold row the first time a trip reaches it, in the day editor and in the planner.
const goldRow=(k,say,x='')=>`<div class="gold"><span class="gda" aria-hidden="true">${ART(k)}</span><div><button class="gdn" type="button" data-info="${k}">${E(PARKS[k].n)} <span>National Park</span></button><p>${E(say)}</p></div>${x}</div>`;
// The day a logged trip first reaches a park, and whether any earlier day or trip already had
const goldDay=(k,A)=>A.find(d=>dayDoc(d)?.parks.includes(k));
const goldNew=(k,d,trip)=>!story().some(e=>e.date<d&&e.parks.includes(k))&&!Object.values(HUB.past).some(t=>t.id!==trip&&t.start<d&&t.parks.includes(k));
// The parks for one day of the log, each with the stop it comes before. -1 is the top of the list.
function goldDayRows(e,A){
  if(!e)return [];return e.parks.filter(k=>PARKS[k]).map(k=>{const d=goldDay(k,A),j=e.places.findIndex(p=>parkAt(p)===k),x=`<button class="bx unx" type="button" data-bpk="${k}" aria-label="Remove ${E(PARKS[k].n)}">×</button>`;
    return {k,j,first:d===e.date,h:d===e.date?goldRow(k,goldNew(k,d,bt)?'Your first visit':'You reached the park today',x):`<div class="gold thin"><span aria-hidden="true">★</span><p>Still in <button class="lk" type="button" data-info="${k}">${E(PARKS[k].n)} National Park</button></p>${x}</div>`}});
}
