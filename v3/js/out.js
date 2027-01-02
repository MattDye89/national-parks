// Things that leave the app: calendar files, GPS files, printed pages.
import {DAY,save,fileName,iso,toD} from './lib/util.js';
const esc=s=>String(s||'').replace(/\\/g,'\\\\').replace(/[,;]/g,m=>'\\'+m).replace(/\n/g,'\\n'),z=n=>String(n).padStart(2,'0');
// Events as [{d: day, h: hour or nothing for all day, t: title, n: note, e: last day}]
export function ics(L,name){const now=new Date().toISOString().replace(/[-:]|\.\d+/g,''),ymd=d=>iso(d).replace(/-/g,'');const fold=s=>s.replace(/(.{70})/g,'$1\r\n ');
  const B=L.map((x,i)=>['BEGIN:VEVENT',`UID:wayside-${ymd(x.d)}-${i}-${Math.random().toString(36).slice(2,8)}`,'DTSTAMP:'+now,...(x.h!=null?[`DTSTART:${ymd(x.d)}T${z(Math.floor(x.h))}${z(Math.round(x.h%1*60))}00`,`DTEND:${ymd(x.d)}T${z(Math.floor(x.h)+1)}0000`]:[`DTSTART;VALUE=DATE:${ymd(x.d)}`,`DTEND;VALUE=DATE:${ymd((x.e??x.d)+1)}`]),fold('SUMMARY:'+esc(x.t)),...(x.n?[fold('DESCRIPTION:'+esc(x.n))]:[]),...(x.h!=null?['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Reminder','TRIGGER:-PT30M','END:VALARM']:[]),'END:VEVENT'].join('\r\n'));
  save(fileName(name)+'.ics',new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Wayside//EN','CALSCALE:GREGORIAN',...B,'END:VCALENDAR',''].join('\r\n')],{type:'text/calendar'}))}
const X=s=>String(s||'').replace(/[<>&"]/g,c=>'&#'+c.charCodeAt(0)+';');
// A route for a GPS unit or another map app
export const gpx=(name,lines,pts)=>save(fileName(name)+'.gpx',new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Wayside" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${X(name)}</name></metadata>${pts.map(p=>`<wpt lat="${p.lat}" lon="${p.lon}"><name>${X(p.n)}</name></wpt>`).join('')}<trk><name>${X(name)}</name>${lines.map(l=>`<trkseg>${l.map(q=>`<trkpt lat="${q[1]}" lon="${q[0]}"/>`).join('')}</trkseg>`).join('')}</trk></gpx>`],{type:'application/gpx+xml'}));
