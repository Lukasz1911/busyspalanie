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
const TABS=['Wyniki','Kierowcy','Samochody','Zmiany','Ustawienia'];
const AUTA=[['rejestracja','Rejestracja'],['marka','Marka i model'],['zabudowa','Zabudowa'],['bak','Bak l'],['masa','Masa kg'],['ladownosc','Ładowność kg']];
async function panel(){status('Pobieram…');try{const[d,r]=await Promise.all([api({a:'dane'}),api({a:'raport'})]);D={...r,...d,raportK:r.kierowcy};D.kierowcy.forEach(k=>k.kod||=nowyKod());status();show(tab)}catch(e){status(e.message);$('v').innerHTML=btn('Spróbuj ponownie','panel()')+btn('Wyloguj','wyloguj()')}}
const nowyKod=()=>String(100000+Math.floor(Math.random()*900000));
const table=(h,rows)=>'<div class="t"><table><thead><tr>'+h.map((x,i)=>`<th onclick="sortuj(this,${i})">${x}`).join('')+'</thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>`<td>${c}`).join('')).join('')+'</tbody></table></div>';
const val=td=>td.querySelector('input')?.value??td.textContent;
function sortuj(th,i){const t=th.closest('table').tBodies[0];th.dir=th.dir=='a'?'d':'a';[...t.rows].sort((a,b)=>val(a.cells[i]).localeCompare(val(b.cells[i]),'pl',{numeric:true})*(th.dir=='a'?1:-1)).forEach(r=>t.append(r))}
function szukaj(q){q=q.toLowerCase();document.querySelectorAll('tbody tr').forEach(r=>r.hidden=![...r.cells].some(c=>val(c).toLowerCase().includes(q)))}
function stat(nazwy,pasuje){return nazwy.map(n=>{const w=D.wyniki.filter(x=>pasuje(x,n)),ok=w.filter(x=>x.pokrycie>=90&&x.pokrycie<=110&&x.norma>0),s=(a,f)=>a.reduce((t,x)=>t+f(x),0),km=s(w,x=>x.km),i=ok.length?s(ok,x=>x.zuzycie)/s(ok,x=>x.norma):0;
return[esc(n),w.length,km,km?(s(w,x=>x.zuzycie)/km*100).toFixed(1):'–',i?`<span class="${i<=1.05?'g':i<=1.1?'y':'r'}">${i.toFixed(2)}</span>`:'brak danych']})}
const pole=(k,v)=>`<input data-k="${k}" value="${esc(v)}">`;
const usun='<button class="x" onclick="this.closest(\'tr\').remove()">Usuń</button>';
const wierszK=k=>[pole('imie',k.imie),pole('kod',k.kod),usun],wierszA=a=>[...AUTA.map(([k])=>pole(k,a[k])),usun];
function show(t){tab=t;let h='';const nagl=['Zmiany','km','l/100','Zużycie/norma'];
if(t=='Wyniki')h='<h3>Kierowcy</h3>'+table(['Kierowca',...nagl],stat(D.raportK,(x,n)=>x.k.includes(n)))+'<h3>Samochody</h3>'+table(['Auto',...nagl],stat(D.auta.map(a=>String(a.rejestracja)),(x,n)=>String(x.auto)==n));
if(t=='Kierowcy')h=table(['Imię i nazwisko','Kod logowania','',],D.kierowcy.map(wierszK));
if(t=='Samochody')h=table([...AUTA.map(x=>x[1]),''],D.auta.map(wierszA));
if(t=='Kierowcy'||t=='Samochody')h=btn('+ Dodaj','dodaj()')+h+btn('Zapisz zmiany','zapisz()');
if(t=='Zmiany'){const link=u=>/^https:/.test(u)?`<a href="${esc(u)}" target="_blank">zdjęcie</a>`:'';
h=table(['Czas','Typ','Auto','Załoga','Waga','Litry','Licznik','Zdjęcia'],D.zdarzenia.slice(-500).reverse().map(e=>[esc(new Date(e.czas).toLocaleString('pl')),esc(e.typ),esc(e.auto),esc(e.k1+' + '+e.k2),esc(e.waga),esc(e.litry),esc(e.licznik),link(e.foto1)+' '+link(e.foto2)]))+'<h3>Ostatnie pozycje</h3>'+table(['Kierowca','Czas','Mapa'],D.pozycje.map(p=>[esc(p.kierowca),new Date(p.t*1000).toLocaleString('pl'),`<a target="_blank" href="https://maps.google.com/?q=${+p.lat},${+p.lon}">pokaż</a>`]))}
if(t=='Ustawienia')h=[['kodM','Kod managera'],['vref','Prędkość w normie (km/h)'],['vmax','Próg szybkiej jazdy (km/h)']].map(([k,l])=>`<label>${l}<input id="${k}" value="${esc(D.ust[k])}"></label>`).join('')+btn('Zapisz zmiany','zapisz()');
$('v').innerHTML='<nav>'+TABS.map(x=>`<button class="${x==t?'on':''}" onclick="show('${x}')">${x}</button>`).join('')+'<button onclick="panel()">Odśwież</button><button onclick="wyloguj()">Wyloguj</button></nav>'+(t!='Ustawienia'?'<input placeholder="Szukaj…" oninput="szukaj(this.value)">':'')+h}
function dodaj(){const r=document.querySelector('tbody').insertRow(0);(tab=='Kierowcy'?wierszK({kod:nowyKod()}):wierszA({})).forEach(c=>r.insertCell().innerHTML=c)}
async function zapisz(){const czytaj=()=>[...document.querySelectorAll('tbody tr')].map(r=>Object.fromEntries([...r.querySelectorAll('input')].map(i=>[i.dataset.k,i.value.trim()])));
const b={a:'zapisz'};if(tab=='Kierowcy')b.kierowcy=czytaj().filter(k=>k.imie);if(tab=='Samochody')b.auta=czytaj().filter(a=>a.rejestracja);
if(tab=='Ustawienia')b.ust={kodM:$('kodM').value.trim(),vref:$('vref').value,vmax:$('vmax').value};
try{await api(b);if(b.ust){cfg.kod=b.ust.kodM;put('cfg',cfg)}await panel();status('Zapisano.')}catch(e){status(e.message);alert(e.message)}}
onerror=m=>status(m);addEventListener('online',flush);
navigator.serviceWorker?.register('sw.js');
if(cfg?.rola){home();flush();odswiez().then(()=>{if(!$('kod')&&!document.querySelector('select,input'))home()})}else login();
