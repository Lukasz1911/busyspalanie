const $=i=>document.getElementById(i),get=(k,d)=>JSON.parse(localStorage.getItem(k))??d,put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const SERWER='https://script.google.com/macros/s/AKfycbw3HLOkknjWE0iAfEmn81-2vgCuu2oWdFpfsa7SrorT5Bvoq_OZZZ-bAqN7xPFjk4Yk/exec';
let cfg=get('cfg'),lists=get('lists',{auta:[],kierowcy:[]}),shift=get('shift'),queue=get('q',[]),busy;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const api=b=>fetch(SERWER,{method:'POST',body:JSON.stringify({...b,kod:cfg.kod})}).then(r=>r.json()).then(j=>{if(j.error)throw Error(j.error);return j});
function status(m){$('s').textContent=(m||'')+(queue.length?' Czeka na wysłanie: '+queue.length:'')}
async function flush(){if(busy||!cfg)return;busy=1;try{while(queue.length){await api(queue[0]);queue.shift();put('q',queue)}status('Wysłane.')}catch(e){status('Brak wysyłki: '+e.message+'.')}busy=0}
function send(b){queue.push(b);try{put('q',queue)}catch(e){queue.pop();alert('Brak miejsca. Połącz z internetem.');return false}status();flush();return true}
const inp=(i,l,x='type="number" step="any"')=>`<label>${l}<input id="${i}" ${x}></label>`;
const sel=(i,l,o,c)=>`<label>${l}<select id="${i}">${o.map(x=>`<option ${x==c?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
const btn=(t,f)=>`<button onclick="${f}">${t}</button>`;
const photo=(i,l)=>`<label class="f">📷 ${l}<input id="${i}" type="file" accept="image/*" capture="environment" onchange="podglad(this)"><img alt="" hidden></label>`;
function podglad(i){const f=i.files[0],g=i.nextElementSibling;if(f){g.src=URL.createObjectURL(f);g.hidden=false}}
async function img(i){const f=$(i)?.files[0];if(!f)return'';const b=await createImageBitmap(f),k=Math.min(1,1000/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.6)}
function login(){$('v').innerHTML=inp('kod','Twój kod','type="password"')+btn('Wejdź','connect()')}
async function connect(){cfg={kod:$('kod').value.trim()};status('Łączę…');try{const l=await api({a:'listy'});if(!l.rola)throw Error('Serwer ma starą wersję Code.gs. Wdróż nową wersję.');lists=l;cfg.rola=l.rola;put('cfg',cfg);put('lists',l);status();home()}catch(e){cfg=null;status(e.message)}}
function wyloguj(){cfg=null;put('cfg',null);status();login()}
async function odswiez(){try{lists=await api({a:'listy'});put('lists',lists)}catch(e){}}
function home(){if(cfg.rola=='manager')return panel();
$('v').innerHTML=`<p>${esc(lists.ja)}</p>`+(shift?`<p><b>${esc(shift.auto)}</b>: ${esc(shift.k1)} + ${esc(shift.k2)}<br>Sprawdź, czy GPSLogger jest włączony.</p>`+btn('Zmiana wagi',"ask('waga')")+btn('Tankowanie',"ask('tank')")+btn('Zamiana za kierownicą',"ask('zamiana')")+btn('Koniec zmiany',"ask('koniec')"):btn('Start zmiany',"ask('start')"))+btn('Wyloguj','wyloguj()')}
function ask(t){let h='';const m=get('mem',{});
if(t=='start')h=sel('auto','Auto',lists.auta,m.auto)+sel('k1','Kierowca',[lists.ja])+sel('k2','Kierowca 2',['Brak',...lists.kierowcy.filter(x=>x!=lists.ja)],m.k2);
if(t=='start'||t=='waga')h+=inp('waga','Waga ładunku (kg)');
if(t=='start'||t=='koniec')h+=inp('licznik','Licznik (km)')+photo('foto1','Zdjęcie licznika')+photo('foto2','Zdjęcie komputera');
if(t=='koniec')h+=inp('l100','Średnie spalanie z komputera (l/100)');
if(t=='tank')h=photo('foto1','Zdjęcie paragonu')+inp('litry','Litry')+inp('kwota','Kwota')+sel('kraj','Kraj',['Polska','Niemcy','Czechy','Słowacja','Austria','Węgry','Francja','Inny'])+sel('waluta','Waluta',['PLN','EUR','CZK','HUF'])+sel('platnosc','Płatność',['Karta paliwowa','Karta firmowa','Gotówka','Własne'])+'<label><input type="checkbox" id="pelna"> Do pełna</label>';
if(t=='zamiana')h=sel('k1','Teraz prowadzi',[shift.k1,shift.k2]);
$('v').innerHTML=h+btn('Zapisz',`save('${t}')`)+btn('Anuluj','home()')}
async function save(t){const need={start:['waga','licznik','foto1'],waga:['waga'],tank:['litry','foto1'],koniec:['licznik','l100','foto1','foto2'],zamiana:[]}[t];
if(need.some(i=>!$(i).value))return status('Uzupełnij wymagane pola i zdjęcia.');
const e={id:Date.now()+'-'+Math.random().toString(36).slice(2),czas:new Date().toISOString(),typ:t};
for(const i of['auto','k1','k2','waga','litry','kwota','waluta','platnosc','kraj','licznik','l100'])if($(i))e[i]=$(i).value;
if($('pelna'))e.pelna=$('pelna').checked?'tak':'nie';e.foto1=await img('foto1');e.foto2=await img('foto2');
const s=t=='start'?{zmiana:e.id,auto:e.auto,k1:e.k1,k2:e.k2}:shift;
Object.assign(e,{zmiana:s.zmiana,auto:s.auto,k1:e.k1||s.k1,k2:e.k2||s.k2});
if(!send({a:'zdarzenie',e}))return;
if(t=='start'){shift=s;put('mem',{auto:s.auto,k1:s.k1,k2:s.k2});}
if(t=='koniec')shift=null;
put('shift',shift);home()}
let D,tab='Wyniki';
const TABS=['Wyniki','Trasy','Kierowcy','Samochody','Zmiany','Ustawienia'];
const AUTA=[['rejestracja','Rejestracja'],['marka','Marka i model'],['zabudowa','Zabudowa'],['bak','Bak l'],['masa','Masa kg'],['ladownosc','Ładowność kg']];
async function panel(){status('Pobieram…');try{const[d,r]=await Promise.all([api({a:'dane'}),api({a:'raport'})]);D={...r,...d,raportK:r.kierowcy};D.kierowcy.forEach(k=>k.kod||=nowyKod());status(D.wer==17?'':'UWAGA: serwer Google ma starą wersję Code.gs. Wdróż Nową wersję, inaczej usuwanie i poprawianie nie zadziała.');show(tab)}catch(e){status(e.message);$('v').innerHTML=btn('Spróbuj ponownie','panel()')+btn('Wyloguj','wyloguj()')}}
const nowyKod=()=>String(100000+Math.floor(Math.random()*900000));
const HELP={'Poz.':'Miejsce w rankingu. 1 to najlepsza ocena jazdy.','Kierowca':'Imię i nazwisko kierowcy. Zmiana z dwiema osobami liczy się obu.','Auto':'Numer rejestracyjny busa.','Zmiany':'Liczba zmian (przejazdów od Start do Koniec) uwzględnionych w wyniku.','km':'Przejechany dystans według liczników (stan końcowy minus początkowy).','l/100':'Średnie spalanie z komputera pokładowego wpisane przez kierowcę, bez korekty na warunki.','l/100 km':'Średnie spalanie na 100 km z komputera pokładowego, bez korekty na warunki.',
'Ocena':'Ocena jazdy 0-100. Porównuje zmianę z typową jazdą tego busa po uwzględnieniu ładunku, gór, wiatru i pogody, z odjęciem za szybką jazdę. Zielony od 85, żółty od 70, czerwony poniżej. Wymaga co najmniej 2 poprawnych zmian tego busa.',
'Wiatr czołowy m/s':'Średni wiatr w twarz (dodatni) lub w plecy (ujemny) w metrach na sekundę. Na trasie tam i z powrotem wartości się znoszą.','Wiatr czoł. m/s':'Średni wiatr w twarz (dodatni) lub w plecy (ujemny) w metrach na sekundę, liczony względem kierunku jazdy w każdym punkcie.','Wiatr śr. m/s':'Średnia prędkość wiatru bez względu na kierunek, w metrach na sekundę.',
'Szybka jazda %':'Jaki procent trasy kierowca jechał szybciej niż próg szybkiej jazdy z Ustawień.','Szybka %':'Jaki procent trasy kierowca jechał szybciej niż próg szybkiej jazdy z Ustawień.',
'Data':'Czas zakończenia zmiany.','Załoga':'Kierowcy na zmianie.','Zużycie l':'Litry zużyte na zmianie: średnie spalanie z komputera razy przejechane kilometry.','Norma l':'Ile paliwa powinna zużyć ta trasa według modelu: z górami, wiatrem, ładunkiem, temperaturą, opadami i spokojną jazdą. Model nie jest jeszcze skalibrowany, więc patrz na stosunek do zużycia.',
'Temp. °C':'Średnia temperatura powietrza na trasie.','Opady %':'Jaki procent trasy padał deszcz lub śnieg.','Opady':'Jaki procent trasy padał deszcz lub śnieg.','Śnieg %':'Jaki procent trasy padał śnieg lub mokry śnieg. Zwiększa opór toczenia.','Ładunek kg':'Średni ładunek na trasie w kilogramach, z uwzględnieniem zmian wagi w trakcie jazdy.',
'Podjazdy m':'Suma wzniesień pokonanych w górę, w metrach.','Zjazdy m':'Suma wysokości pokonanych w dół, w metrach.','Nadwyżka (prędkość) l':'Szacunek, ile litrów więcej kosztowała jazda szybsza niż prędkość odniesienia z Ustawień.','Postój min':'Czas postoju z włączonym silnikiem w minutach.','GPS %':'Jaki procent trasy pokrywa zapis GPS względem liczników. Do oceny potrzeba 85-110%.',
'Wpływ warunków na normę':'O ile procent warunki zwiększyły (plus) lub zmniejszyły (minus) normę paliwa: wiatr, góry, opady i śnieg, mróz, ładunek. Każdy czynnik liczony osobno, więc nie sumują się dokładnie.','Opis stylu jazdy':'Krótki opis tego, na co kierowca miał wpływ: prędkość, postoje, ostre manewry.','Stan':'Czy zmianę udało się ocenić i dlaczego nie. Podaje przyczynę błędu lub braku oceny.',
'Trasa':'Ta sama trasa: start i koniec w promieniu około 10 km. Kliknij, aby zobaczyć na mapie.','Różnica od średniej':'O ile procent kierowca spalił mniej (minus, zielony) lub więcej (plus) niż średnia na tej trasie, po korekcie na warunki i historię busa.','l/100 km mniej/więcej':'Ta sama różnica w litrach na 100 km.',
'Imię i nazwisko':'Jak kierowca jest zapisany w wynikach. Zmiana nazwy nie przenosi starej historii.','Kod logowania':'Osobisty kod kierowcy do logowania i do adresu w GPSLoggerze. Musi być unikalny, min. 4 znaki.','Rejestracja':'Numer rejestracyjny busa.','Marka i model':'Marka i model busa.','Zabudowa':'plandeka lub blaszak. Plandeka ma większy opór powietrza.','Bak l':'Pojemność baku w litrach.','Masa kg':'Masa własna pustego busa w kilogramach. Ważna dla obliczenia normy.','Ładowność kg':'Maksymalny ładunek w kilogramach.',
'Czas':'Kiedy kierowca zapisał wpis.','Typ':'Rodzaj wpisu: start, waga, tank, zamiana, koniec.','Kierowca 1':'Pierwszy kierowca zmiany.','Kierowca 2':'Drugi kierowca zmiany lub Brak.','Waga':'Waga ładunku w kilogramach.','Litry':'Zatankowane litry.','Kwota':'Kwota z paragonu.','Licznik':'Stan licznika w kilometrach.','Zdjęcia':'Zdjęcia licznika, komputera lub paragonu.',
'Km':'Kilometr trasy od początku zmiany.','Wysokość m':'Wysokość nad poziomem morza w metrach.','Nachylenie %':'Nachylenie drogi. Dodatnie to pod górę, ujemne to z góry.','Prędkość km/h':'Prędkość z GPS w tym punkcie.','Opad mm':'Opad w mm na godzinę w tym punkcie.','Norma narast. l':'Ile paliwa według modelu zeszło od początku zmiany do tego punktu.'};
const table=(h,rows)=>'<div class="t"><table><thead><tr>'+h.map((x,i)=>`<th data-h="${esc(HELP[x]||'')}" onclick="sortuj(this,${i})">${x}`).join('')+'</thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>`<td>${c}`).join('')).join('')+'</tbody></table></div>';
const val=td=>td.querySelector('input')?.value??td.textContent;
function sortuj(th,i){const t=th.closest('table').tBodies[0];th.dir=th.dir=='a'?'d':'a';[...t.rows].sort((a,b)=>val(a.cells[i]).localeCompare(val(b.cells[i]),'pl',{numeric:true})*(th.dir=='a'?1:-1)).forEach(r=>t.append(r))}
function szukaj(q){q=q.toLowerCase();document.querySelectorAll('tbody tr').forEach(r=>r.hidden=![...r.cells].some(c=>val(c).toLowerCase().includes(q)))}
const med=a=>{a=[...a].sort((x,y)=>x-y);return a[Math.floor(a.length/2)]};
function ocen(){const ok=w=>w.pokrycie>=85&&w.pokrycie<=110&&w.norma>0,base={};
[...new Set(D.wyniki.map(w=>String(w.auto)))].forEach(a=>{const r=D.wyniki.filter(w=>String(w.auto)==a&&ok(w)).map(w=>w.zuzycie/w.norma);if(r.length>=2)base[a]=med(r)});
D.wyniki.forEach(w=>{w.ocena=null;const b=base[String(w.auto)];if(ok(w)&&b){w.rel=w.zuzycie/w.norma/b;w.ocena=Math.round(Math.max(0,Math.min(100,100-Math.max(0,w.rel-1)*400-Math.max(0,w.v110-10)*.5)))}})}
const opis=w=>{if(w.ocena==null)return'';const p=[];if(w.nadwyzkaV>0.3)p.push(`prędkość ok. +${w.nadwyzkaV.toFixed(1)} l`);if(w.postoj>10)p.push(`postoje ${Math.round(w.postoj)} min`);if(w.dt>0&&w.dt<=15&&w.ostre>5)p.push(`${Math.round(w.ostre)} ostrych manewrów/100 km`);return p.join(', ')||'bez wyraźnych błędów'};
const stan=w=>w.blad?(w.blad.startsWith('liczenie')?esc(w.blad):'Błąd: '+esc(w.blad)):!(w.norma>0)?'brak punktów GPS w czasie zmiany':w.pokrycie<85||w.pokrycie>110?'GPS pokrywa '+Math.round(w.pokrycie)+'% trasy (potrzeba 85-110%), sprawdź licznik':w.ocena==null?'za mało zmian tego auta (min. 2)':w.dt>15?'OK (GPS co '+Math.round(w.dt)+' s, bez analizy ostrych manewrów)':'OK';
const an=w=>{try{return JSON.parse(w.analiza)}catch(e){return null}},znak=x=>(x>0?'+':'')+x.toFixed(1)+'%';
const wplyw=w=>{const a=an(w);if(!a)return'';const p=[['wiatr',a.e.wiatr],['góry',a.e.gory],['opady i śnieg',a.e.opad],['mróz',a.e.mroz],['ładunek',a.e.ladunek]].filter(x=>Math.abs(x[1])>=0.5).map(x=>x[0]+' '+znak(x[1]));return p.length?p.join(', '):'bez większego wpływu'};
const warunki=w=>{const a=an(w);if(!a)return'';const u=a.u;return`wiatr czołowy (>3 m/s) na ${u.czolowy}% trasy, w plecy na ${u.plecy}%; podjazdy (>3%) ${u.podjazd}%, zjazdy ${u.zjazd}%, płasko ${u.plasko}%; śnieg ${u.snieg}%, deszcz ${u.deszcz}%, mróz ${u.mroz}%; jazda z ładunkiem ${u.ladunek}%`};
const kol=o=>o==null?'–':`<span class="${o>=85?'g':o>=70?'y':'r'}">${o}</span>`;
const avg=(a,f)=>a.length?a.reduce((t,x)=>t+f(x),0)/a.length:null,f1=x=>x==null?'–':x.toFixed(1);
function stat(nazwy,pasuje){const r=nazwy.map(n=>{const w=D.wyniki.filter(x=>pasuje(x,n)),o=w.filter(x=>x.ocena!=null),km=w.reduce((t,x)=>t+x.km,0);
return{n,z:w.length,km,l:km?w.reduce((t,x)=>t+x.zuzycie,0)/km*100:null,o:avg(o,x=>x.ocena),wi:avg(w.filter(x=>x.norma>0),x=>x.wiatr),v:avg(w.filter(x=>x.norma>0),x=>x.v110)}}).sort((a,b)=>(b.o??-1)-(a.o??-1));
return r.map((x,i)=>[x.o==null?'–':i+1,esc(x.n),x.z,x.km,f1(x.l),kol(x.o==null?null:Math.round(x.o)),f1(x.wi),f1(x.v)])}
const pole=(k,v)=>`<input data-k="${k}" value="${esc(v)}">`;
const usun='<button class="x" onclick="this.closest(\'tr\').remove()">Usuń</button>';
const wierszK=k=>[pole('imie',k.imie),pole('kod',k.kod),usun],wierszA=a=>[...AUTA.map(([k])=>pole(k,a[k])),usun];
const cell=(a,b)=>Math.round(a*10)/10+','+Math.round(b*10)/10;
function trasy(){ocen();const g={};D.wyniki.filter(w=>w.ocena!=null&&w.lat0).forEach(w=>(g[cell(w.lat0,w.lon0)+'>'+cell(w.lat1,w.lon1)]??=[]).push(w));
const L=Object.values(g).filter(a=>new Set(a.flatMap(w=>w.k)).size>1);let rows=[];
L.forEach((a,n)=>{const m=avg(a,w=>w.rel),l100=a.reduce((t,w)=>t+w.zuzycie,0)/a.reduce((t,w)=>t+w.km,0)*100,w0=a[0],lnk=`<a target="_blank" href="https://www.google.com/maps/dir/${w0.lat0},${w0.lon0}/${w0.lat1},${w0.lon1}">Trasa ${n+1}</a>`;
[...new Set(a.flatMap(w=>w.k))].map(d=>{const s=a.filter(w=>w.k.includes(d)),r=avg(s,w=>w.rel),dp=(r/m-1)*100;return{d,s,dp,dl:dp/100*l100}}).sort((x,y)=>x.dp-y.dp).forEach((x,i)=>rows.push([lnk,i+1,esc(x.d),x.s.length,f1(avg(x.s,w=>w.zuzycie/w.km*100)),Math.round(avg(x.s,w=>w.ladunek)),f1(avg(x.s,w=>w.wiatr)),f1(avg(x.s,w=>w.temp)),Math.round(avg(x.s,w=>w.opad))+'%',f1(avg(x.s,w=>w.v110)),`<span class="${x.dp<=0?'g':x.dp<=5?'y':'r'}">${x.dp>0?'+':''}${x.dp.toFixed(1)}%</span>`,(x.dl>0?'+':'')+x.dl.toFixed(2)]))});
return '<p>Te same trasy (start i koniec w promieniu ok. 10 km) przejechane przez co najmniej dwóch kierowców. Wynik uwzględnia ładunek, wiatr, górki, temperaturę, opady i historię spalania danego busa. Zielony: oszczędniej niż średnia na tej trasie.</p>'+(rows.length?table(['Trasa','Poz.','Kierowca','Zmiany','l/100 km','Ładunek kg','Wiatr czoł. m/s','Temp. °C','Opady','Szybka jazda %','Różnica od średniej','l/100 km mniej/więcej'],rows):'<p>Brak danych: potrzebne są co najmniej dwie poprawne zmiany tego samego busa na tej samej trasie przez różnych kierowców.</p>')}
function show(t){tab=t;let h='';const nagl=['Zmiany','km','l/100','Zużycie/norma'];
ocen();const hh=['Poz.','','Zmiany','km','l/100','Ocena','Wiatr czołowy m/s','Szybka jazda %'];
if(t=='Wyniki')h='<p>Ocena 0-100 porównuje zmianę z typową jazdą tego auta (min. 2 poprawne zmiany). Zielony od 85, żółty od 70.</p>'+'<h3>Kierowcy</h3>'+table(hh.map((x,i)=>i==1?'Kierowca':x),stat(D.raportK,(x,n)=>x.k.includes(n)))+'<h3>Samochody</h3>'+table(hh.map((x,i)=>i==1?'Auto':x),stat(D.auta.map(a=>String(a.rejestracja)),(x,n)=>String(x.auto)==n))+'<h3>Zmiany</h3>'+table(['Data','Auto','Załoga','km','Zużycie l','Norma l','Wiatr czoł. m/s','Temp. °C','Opady %','Śnieg %','Ładunek kg','Wiatr śr. m/s','Podjazdy m','Zjazdy m','Szybka %','Nadwyżka (prędkość) l','Postój min','GPS %','Ocena','Wpływ warunków na normę','Opis stylu jazdy','Stan',''],D.wyniki.slice().reverse().map(w=>[esc(new Date(w.data*1000).toLocaleString('pl')),esc(w.auto),esc(w.para),w.km,w.zuzycie.toFixed(1),w.norma.toFixed(1),f1(w.wiatr),f1(w.temp),Math.round(w.opad||0),Math.round(w.snieg||0),Math.round(w.ladunek||0),f1(w.wiatrV),Math.round(w.podjazd),Math.round(w.zjazd||0),w.v110.toFixed(0),f1(w.nadwyzkaV),Math.round(w.postoj||0),w.pokrycie.toFixed(0),kol(w.ocena),esc(wplyw(w)),esc(opis(w)),stan(w),`<button onclick="podgladZ('${w.zmiana}')">Podgląd</button><button class="x" onclick="usunZ('${w.zmiana}')">Usuń</button>`]));
if(0)h='<h3>Kierowcy</h3>'+table(['Kierowca',...nagl],stat(D.raportK,(x,n)=>x.k.includes(n)))+'<h3>Samochody</h3>'+table(['Auto',...nagl],stat(D.auta.map(a=>String(a.rejestracja)),(x,n)=>String(x.auto)==n));
if(t=='Trasy')h=trasy();
if(t=='Kierowcy')h=table(['Imię i nazwisko','Kod logowania','',],D.kierowcy.map(wierszK));
if(t=='Samochody')h=table([...AUTA.map(x=>x[1]),''],D.auta.map(wierszA));
if(t=='Kierowcy'||t=='Samochody')h=btn('+ Dodaj','dodaj()')+h+btn('Zapisz zmiany','zapisz()');
if(t=='Zmiany'){const link=u=>/^https:/.test(u)?`<a href="${esc(u)}" target="_blank">zdjęcie</a>`:'';
h='<p>Popraw wartość i kliknij Zapisz przy wierszu albo usuń wpis.</p>'+table(['Czas','Typ','Auto','Kierowca 1','Kierowca 2','Waga','Litry','Kwota','Licznik','l/100','Zdjęcia',''],D.zdarzenia.slice(-500).reverse().map(e=>[esc(new Date(e.czas).toLocaleString('pl')),esc(e.typ),...['auto','k1','k2','waga','litry','kwota','licznik','l100'].map(k=>pole(k,e[k])),link(e.foto1)+' '+link(e.foto2),`<button onclick="zapEv(this,'${esc(e.id)}')">Zapisz</button><button class="x" onclick="usunEv('${esc(e.id)}')">Usuń</button>`]))+'<h3>Ostatnie pozycje</h3>'+table(['Kierowca','Czas','Mapa'],D.pozycje.map(p=>[esc(p.kierowca),new Date(p.t*1000).toLocaleString('pl'),`<a target="_blank" href="https://maps.google.com/?q=${+p.lat},${+p.lon}">pokaż</a>`]))}
if(t=='Ustawienia')h=btn('Test pobierania pogody i wysokości','diag()')+'<pre id="diagout" style="white-space:pre-wrap;user-select:text"></pre>'+[['kodM','Kod managera'],['vref','Prędkość w normie (km/h)'],['vmax','Próg szybkiej jazdy (km/h)']].map(([k,l])=>`<label>${l}<input id="${k}" value="${k=='apikey'?'':esc(D.ust[k])}" ${k=='apikey'?'type=password placeholder="'+(D.ust.maKlucz?'klucz zapisany':'brak klucza')+'"':''}></label>`).join('')+btn('Zapisz zmiany','zapisz()');
$('v').innerHTML='<nav>'+TABS.map(x=>`<button class="${x==t?'on':''}" onclick="show('${x}')">${x}</button>`).join('')+'<button onclick="panel()">Odśwież</button><button onclick="wyloguj()">Wyloguj</button></nav>'+(t!='Ustawienia'?'<input placeholder="Szukaj…" oninput="szukaj(this.value)">':'')+h}
async function akcja(b,t){if(t&&!confirm(t))return;try{await api(b);await panel();status('Zapisano.')}catch(e){status(e.message);alert(e.message)}}
const zapEv=(b,id)=>akcja({a:'edytuj',id,p:Object.fromEntries([...b.closest('tr').querySelectorAll('input')].map(i=>[i.dataset.k,i.value.trim()]))});
const usunEv=id=>akcja({a:'usun',id},'Usunąć ten wpis?'),usunZ=z=>akcja({a:'usunzmiane',zmiana:z},'Usunąć całą zmianę (start, tankowania, koniec)?');
async function diag(){status('Testuję…');try{$('diagout').textContent=JSON.stringify(await api({a:'diag'}),null,1);status()}catch(e){status(e.message)}}
const spark=(a,t,u)=>{if(!a.length)return'';const mn=Math.min(...a),mx=Math.max(...a),W=640,Hh=110,sx=i=>i/(a.length-1||1)*W,sy=v=>Hh-4-(v-mn)/((mx-mn)||1)*(Hh-8);
return`<h4>${t} (${u}): min ${mn.toFixed(1)}, max ${mx.toFixed(1)}</h4><svg viewBox="0 0 ${W} ${Hh}" style="width:100%;max-width:700px;background:#f3f4f6;border-radius:8px"><polyline fill="none" stroke="#1d4ed8" stroke-width="2" points="${a.map((v,i)=>sx(i).toFixed(1)+','+sy(v).toFixed(1)).join(' ')}"/></svg>`};
async function podgladZ(z){status('Liczę odcinki…');try{const r=await api({a:'podglad',zmiana:z}),s=r.seg;status();
$('v').innerHTML=btn('Wróć','panel()')+analizaBox(z)+`<h3>Podgląd zmiany: norma ${r.norma.toFixed(1)} l, każdy punkt GPS liczony osobno</h3><p>Wiatr: dodatni to wiatr czołowy, ujemny to wiatr w plecy.</p>`+spark(s.map(x=>x.h),'Wysokość','m')+spark(s.map(x=>x.sl),'Nachylenie (dodatnie: pod górę)','%')+spark(s.map(x=>x.v),'Prędkość','km/h')+spark(s.map(x=>x.hw),'Wiatr czołowy','m/s')+spark(s.map(x=>x.kg),'Ładunek','kg')+spark(s.map(x=>x.T),'Temperatura','°C')+spark(s.map(x=>x.l),'Norma paliwa narastająco','l')+
table(['Km','Wysokość m','Nachylenie %','Prędkość km/h','Wiatr czoł. m/s','Temp. °C','Opad mm','Ładunek kg','Norma narast. l'],s.filter((_,i)=>i%Math.ceil(s.length/40)==0).map(x=>[x.km,x.h,x.sl,x.v,x.hw,x.T,x.pr,x.kg,x.l]))}catch(e){status(e.message);alert(e.message)}}
async function opisAI(z){const w=D.wyniki.find(x=>x.zmiana==z)||{},d=$('opisai');d.hidden=false;d.textContent='AI analizuje…';try{const r=await api({a:'opisAI',zmiana:z,rel:w.rel?+w.rel.toFixed(2):null,ocena:w.ocena});d.textContent=r.tekst}catch(e){d.textContent=e.message}}
function analizaBox(z){const w=D.wyniki.find(x=>x.zmiana==z)||{},a=an(w);if(!a)return'';
return`<div style="background:#eef2ff;border-radius:8px;padding:12px;margin:8px 0;line-height:1.5"><b>Warunki na trasie</b> (udział długości): ${warunki(w)}.<br><b>Wpływ warunków na normę paliwa</b> (szacunek modelu): ${wplyw(w)}. Norma ${w.norma.toFixed(1)} l, zużycie ${w.zuzycie.toFixed(1)} l.<br><b>Styl jazdy</b>: ${w.nadwyzkaV>0.3?`prędkość powyżej normy zwiększyła zużycie o ok. ${w.nadwyzkaV.toFixed(1)} l (${a.sp}% normy)`:'prędkość w normie'}${w.postoj>10?`, postoje ${Math.round(w.postoj)} min`:''}${w.ocena!=null?`. Ocena ${w.ocena}/100 względem typowej jazdy tego busa.`:'.'}</div>`}
function dodaj(){const r=document.querySelector('tbody').insertRow(0);(tab=='Kierowcy'?wierszK({kod:nowyKod()}):wierszA({})).forEach(c=>r.insertCell().innerHTML=c)}
async function zapisz(){const czytaj=()=>[...document.querySelectorAll('tbody tr')].map(r=>Object.fromEntries([...r.querySelectorAll('input')].map(i=>[i.dataset.k,i.value.trim()])));
const b={a:'zapisz'};if(tab=='Kierowcy')b.kierowcy=czytaj().filter(k=>k.imie);if(tab=='Samochody')b.auta=czytaj().filter(a=>a.rejestracja);
if(tab=='Ustawienia')b.ust={kodM:$('kodM').value.trim(),vref:$('vref').value,vmax:$('vmax').value};
try{await api(b);if(b.ust){cfg.kod=b.ust.kodM;put('cfg',cfg)}await panel();status('Zapisano.')}catch(e){status(e.message);alert(e.message)}}
onerror=m=>status(m);addEventListener('online',flush);
navigator.serviceWorker?.register('sw.js');
if(cfg?.rola){home();flush();odswiez().then(()=>{if(!$('kod')&&!document.querySelector('select,input'))home()})}else login();

const tip=document.body.appendChild(Object.assign(document.createElement('div'),{id:'tip'}));let tt;
function pokaz(th,x,y){const h=th&&th.dataset.h;if(!h){tip.style.display='none';return}tip.textContent=h;tip.style.display='block';tip.style.left=Math.max(8,Math.min(x,innerWidth-300))+'px';tip.style.top=(y+18)+'px';clearTimeout(tt);tt=setTimeout(()=>tip.style.display='none',6000)}
document.addEventListener('mouseover',e=>pokaz(e.target.closest('th[data-h]'),e.clientX,e.clientY));
document.addEventListener('mouseout',e=>{if(e.target.closest('th[data-h]'))tip.style.display='none'});
document.addEventListener('click',e=>{const t=e.target.closest('th[data-h]');if(t)pokaz(t,e.clientX,e.clientY)});
