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
const photo=(i,l)=>inp(i,'📷 '+l,'type="file" accept="image/*" capture="environment"');
async function img(i){const f=$(i)?.files[0];if(!f)return'';const b=await createImageBitmap(f),k=Math.min(1,1000/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.6)}
function login(){$('v').innerHTML=inp('kod','Kod kierowcy lub managera','type="password"')+btn('Wejdź','connect()')}
async function connect(){cfg={kod:$('kod').value.trim()};status('Łączę…');try{const l=await api({a:'listy'});if(!l.rola)throw Error('Serwer ma starą wersję Code.gs. Wdróż nową wersję.');lists=l;cfg.rola=l.rola;put('cfg',cfg);put('lists',l);status();home()}catch(e){cfg=null;status(e.message)}}
function wyloguj(){cfg=null;put('cfg',null);status();login()}
async function odswiez(){try{lists=await api({a:'listy'});put('lists',lists)}catch(e){}}
function home(){if(cfg.rola=='manager'){$('v').innerHTML=btn('Wyniki, zdjęcia i mapa','report()')+btn('Samochody, kierowcy i ustawienia','edit()')+btn('Wyloguj','wyloguj()');return}
$('v').innerHTML=(shift?`<p><b>${esc(shift.auto)}</b>: ${esc(shift.k1)} + ${esc(shift.k2)}<br>Sprawdź, czy GPSLogger jest włączony.</p>`+btn('Zmiana wagi',"ask('waga')")+btn('Tankowanie',"ask('tank')")+btn('Zamiana za kierownicą',"ask('zamiana')")+btn('Koniec zmiany',"ask('koniec')"):btn('Start zmiany',"ask('start')"))+btn('Wyloguj','wyloguj()')}
function ask(t){let h='';const m=get('mem',{});
if(t=='start')h=sel('auto','Auto',lists.auta,m.auto)+sel('k1','Kierowca 1',lists.kierowcy,m.k1)+sel('k2','Kierowca 2',['Brak',...lists.kierowcy],m.k2);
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
const POLA={rejestracja:'Rejestracja',marka:'Marka i model',zabudowa:'Zabudowa (plandeka/blaszak)',bak:'Bak (l)',masa:'Masa własna (kg)',ladownosc:'Ładowność (kg)'};
const karta=a=>`<fieldset>${Object.entries(POLA).map(([k,l])=>`<label>${l}<input data-k="${k}" value="${esc(a[k])}"></label>`).join('')}<button onclick="this.parentNode.remove()">Usuń auto</button></fieldset>`;
async function edit(){status('Pobieram…');try{const d=await api({a:'dane'});status();$('v').innerHTML=btn('Wróć','home()')+'<h3>Auta</h3><div id="auta">'+d.auta.map(karta).join('')+'</div>'+btn('Dodaj auto','dodaj()')+'<h3>Kierowcy (jeden w linii)</h3><textarea id="kier" rows="8" style="width:100%;font:inherit">'+esc(d.kierowcy.join('\n'))+'</textarea>'+'<h3>Kody i ustawienia</h3>'+[['kodK','Kod kierowcy'],['kodM','Kod managera'],['vref','Prędkość w normie (km/h)'],['vmax','Próg szybkiej jazdy (km/h)']].map(([k,l])=>`<label>${l}<input id="${k}" value="${esc(d.ust[k])}"></label>`).join('')+btn('Zapisz zmiany','zapisz()')}catch(e){status(e.message);alert(e.message)}}
function dodaj(){$('auta').insertAdjacentHTML('beforeend',karta({}))}
async function zapisz(){const auta=[...document.querySelectorAll('fieldset')].map(f=>Object.fromEntries([...f.querySelectorAll('input')].map(i=>[i.dataset.k,i.value.trim()]))).filter(a=>a.rejestracja);
const kierowcy=$('kier').value.split('\n').map(x=>x.trim()).filter(Boolean);
const ust={kodK:$('kodK').value.trim(),kodM:$('kodM').value.trim(),vref:$('vref').value,vmax:$('vmax').value};
try{await api({a:'zapisz',auta,kierowcy,ust});cfg.kod=ust.kodM;put('cfg',cfg);home();status('Zapisano.')}catch(e){status(e.message);alert(e.message)}}
async function report(){status('Liczę…');try{const{zdarzenia:z,wyniki,pozycje}=await api({a:'raport'}),agg={};status();
wyniki.filter(w=>w.pokrycie>=90&&w.pokrycie<=110&&w.norma>0).forEach(w=>{const a=agg[w.auto+': '+w.para]??={l:0,n:0};a.l+=w.zuzycie;a.n+=w.norma});
const tab=(h,b)=>'<table><tr>'+h.map(x=>`<th>${x}`).join('')+b.map(r=>'<tr>'+r.map(c=>`<td>${c}`).join('')).join('')+'</table>';
const link=u=>/^https:/.test(u)?`<a href="${esc(u)}" target="_blank">zdjęcie</a>`:'';
$('v').innerHTML=btn('Wróć','home()')+'<h3>Ranking (waga, góry, wiatr; im niżej, tym lepiej)</h3>'+tab(['Auto i załoga','zużycie/norma'],Object.entries(agg).sort((a,b)=>a[1].l/a[1].n-b[1].l/b[1].n).map(([p,a])=>[esc(p),(a.l/a.n).toFixed(2)]))+'<h3>Zmiany</h3>'+tab(['Auto','Załoga','km','Zużycie l','Norma l','GPS %','Szybka jazda %'],wyniki.map(w=>[esc(w.auto),esc(w.para),w.km,w.zuzycie.toFixed(1),w.norma.toFixed(1),w.pokrycie.toFixed(0)+(w.blad?' błąd pogody':''),w.v110.toFixed(0)]))+'<h3>Ostatnia pozycja</h3>'+tab(['Kierowca','Czas','Mapa'],pozycje.map(p=>[esc(p.kierowca),new Date(p.t*1000).toLocaleString('pl'),`<a target="_blank" href="https://maps.google.com/?q=${+p.lat},${+p.lon}">pokaż</a>`]))+'<h3>Zdarzenia</h3>'+tab(['Czas','Typ','Auto','Załoga','Waga','Litry','Licznik','Zdjęcia'],z.slice().reverse().map(e=>[esc(String(e.czas).slice(0,16)),esc(e.typ),esc(e.auto),esc(e.k1+' + '+e.k2),esc(e.waga),esc(e.litry),esc(e.licznik),link(e.foto1)+' '+link(e.foto2)]))}catch(e){status(e.message);alert(e.message)}}
onerror=m=>status(m);addEventListener('online',flush);
navigator.serviceWorker?.register('sw.js');
if(cfg?.rola){home();flush();odswiez().then(()=>{if(!$('kod')&&!document.querySelector('select,input'))home()})}else login();
