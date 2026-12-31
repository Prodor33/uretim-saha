// Elle yazılan her alanın içine küçük bir mikrofon koyar: basınca söylenen o alana yazılır (isim, sayı, tarih, saat, uzun yazı).
// Açılır listelere ve şifre alanlarına konmaz. Telefon desteklemiyorsa simge çıkmaz, klavyenin kendi mikrofonu kalır.
let dinleyen=null;
const SES=(()=>{
const BIR={bir:1,iki:2,üç:3,dört:4,beş:5,altı:6,yedi:7,sekiz:8,dokuz:9},ON={on:10,yirmi:20,otuz:30,kırk:40,elli:50,altmış:60,yetmiş:70,seksen:80,doksan:90};
const AY=['ocak','şubat','mart','nisan','mayıs','haziran','temmuz','ağustos','eylül','ekim','kasım','aralık'];
const kucuk=s=>s.toLocaleLowerCase('tr'),iki=n=>String(n).padStart(2,'0');
// "on iki sekiz iki bin yirmi altı" -> "12 8 2026"
function rakam(s){const c=[];let t=0,k=0,v=false;const bos=()=>{if(v)c.push(String(t+k));t=k=0;v=false};
  for(const w of s.split(/\s+/)){if(!w)continue;
    if(BIR[w]){if(v&&k%10)bos();k+=BIR[w];v=true}
    else if(ON[w]){if(v&&k%100)bos();k+=ON[w];v=true}
    else if(w=='yüz'){if(k>9)bos();k=(k||1)*100;v=true}
    else if(w=='bin'){if(t)bos();t=(k||1)*1000;k=0;v=true}
    else{bos();c.push(w=='sıfır'?'0':w)}}
  bos();return c.join(' ').replace(/(^| )0 (\d)(?= |$)/g,'$10$2')}
const duz=s=>rakam(kucuk(s).replace(/['’]\p{L}+/gu,'').replace(/ nokta /g,'.').replace(/(\d{1,3}) bin(?: (\d{1,3})(?!\d))?/g,(_,a,b)=>a*1000+ +(b||0)).replace(/[,;!?]+(?= |$)/g,' '));
const gunYaz=d=>`${d.getFullYear()}-${iki(d.getMonth()+1)}-${iki(d.getDate())}`;
function tarih(s,tek,simdi){
  const gun=n=>{const d=new Date(simdi);d.setDate(d.getDate()+n);return gunYaz(d)};let m;
  for(const[r,n]of[[/evvelsi gün|evvelki gün|önceki gün/,-2],[/bugün/,0],[/dün/,-1],[/yarın/,1]])if(m=r.exec(s))return[gun(n),s.replace(m[0],' ')];
  const yap=(g,a,y)=>{g=+g;a=+a;let e=y?+y:simdi.getFullYear();const kur=()=>new Date(e,a-1,g);let d=kur();if(!y&&d-simdi>180*864e5){e--;d=kur()}return a>=1&&a<=12&&d.getMonth()==a-1&&d.getDate()==g?gunYaz(d):null};
  const dene=(r,f)=>{const x=r.exec(s);if(!x)return;const t=f(x);return t&&[t,s.replace(x[0],' ')]};
  return dene(new RegExp(`(\\d{1,2})[. ]*(${AY.join('|')})\\p{L}*(?: ((?:19|20)\\d\\d))?`,'u'),x=>yap(x[1],AY.indexOf(x[2])+1,x[3]))
    ||dene(/(\d{1,2})[.\/\- ]+(\d{1,2})[.\/\- ]+((?:19|20)\d\d)/,x=>yap(x[1],x[2],x[3]))
    ||dene(/(\d\d)(\d\d)((?:19|20)\d\d)/,x=>yap(x[1],x[2],x[3]))
    ||tek&&(dene(/^\D*(\d{1,2})[.\/\- ]+(\d{1,2})\D*$/,x=>yap(x[1],x[2]))||dene(/^\D*(\d{1,2})\D*$/,x=>yap(x[1],simdi.getMonth()+1)))||[null,s]}
function saat(s){let m,h,d=0;
  if(m=/(\d{1,2}) (?:(\d{1,2})|çeyrek) (var|geç)/.exec(s)){h=+m[1];d=m[2]?+m[2]:15;if(m[3]=='var'){h=(h+23)%24;d=60-d}}
  else if(m=/(\d{1,2}) (?:buçuk|yarım)/.exec(s)){h=+m[1];d=30}
  else if(m=/(\d{1,2})[:. ]+(\d\d)(?!\d)/.exec(s)||/(\d{1,2})(\d\d)(?!\d)/.exec(s)){h=+m[1];d=+m[2]}
  else if(m=/(\d{1,2})/.exec(s))h=+m[1];else return null;
  if(h<12&&(/akşam|öğleden sonra|ikindi/.test(s)||/gece/.test(s)&&h>=7||/öğle/.test(s)&&h<=5))h+=12;
  return h<24&&d<60?iki(h)+':'+iki(d):null}
// Alanın türüne göre söyleneni alana yazılacak değere çevirir. Anlaşılmazsa null
function cevir(tip,soz,o={}){const simdi=o.simdi||new Date,s=duz(' '+soz+' ');
  const an=()=>gunYaz(simdi)+'T'+iki(simdi.getHours())+':'+iki(simdi.getMinutes()),hemen=/şimdi|şu an/.test(s);
  if(tip=='date')return hemen?gunYaz(simdi):tarih(s,true,simdi)[0];
  if(tip=='time')return hemen?an().slice(11):saat(s);
  if(tip=='datetime-local'){if(hemen)return an();const[g,k]=tarih(s,false,simdi),t=saat(k),[eg,et]=(o.eski||'').split('T');return g||t?(g||eg||gunYaz(simdi))+'T'+(t||et||an().slice(11)):null}
  if(tip=='month'){const f=n=>gunYaz(new Date(simdi.getFullYear(),simdi.getMonth()+n,1)).slice(0,7);if(/bu ay/.test(s))return f(0);if(/geçen ay/.test(s))return f(-1);
    const a=AY.findIndex(x=>s.includes(x)),y=/(?:19|20)\d\d/.exec(s),n=/(\d{1,2})[.\/\- ]+(?:19|20)\d\d/.exec(s),v=a>=0?a+1:n?+n[1]:0;if(v<1||v>12)return null;let e=y?+y[0]:simdi.getFullYear();if(!y&&v>simdi.getMonth()+1)e--;return e+'-'+iki(v)}
  if(tip=='sayi'){const t=s.replace(/(\d+) buçuk/g,'$1,5').replace(/yarım/g,'0,5'),oku=x=>+x.replace(',','.'),a=/(\d+(?:[.,]\d+)?) saat/.exec(t);
    if(o.dakika&&a){const k=/(\d+) (?:dakika|dk)/.exec(t.slice(a.index+a[0].length));return String(Math.round(oku(a[1])*60+(k?+k[1]:0)))}
    const m=/\d[\d.,]*/.exec(t);return m?m[0].replace(/[.,]$/,''):null}
  let t=soz.trim().replace(/\s+/g,' ');if(!t)return null;if(tip!='uzun')t=t.replace(/[.]$/,'');
  if(tip=='kod'){const u=t.toLocaleUpperCase('tr').replace(/İ/g,'I').replace(/KANAT/g,'KN').replace(/KASA/g,'KS').replace(/PERVAZ/g,'PV').replace(/ (TIRE|EKSI) /g,'-'),m=/^([A-Z]) ?([A-Z])[ -]*(\d{3,6})[ -]+(\d{3,4})[ -]*(KN|KS|PV)[ -]*(\d)/.exec(u);return m?`${m[1]}${m[2]}${m[3]}-${m[4]}-${m[5]}${m[6]}`:u.replace(/ /g,'')}
  if(tip=='ara')return/^[\d ]+$/.test(s.trim())?s.replace(/ /g,''):t;
  if(tip=='isim'){const l=(o.oneri||[]).find(x=>kucuk(x)==kucuk(t));return l||t.split(' ').map(w=>w.charAt(0).toLocaleUpperCase('tr')+w.slice(1)).join(' ')}
  return t.charAt(0).toLocaleUpperCase('tr')+t.slice(1)}
const birlestir=l=>{let s='';for(const x of l){const m=x.trim();if(!m)continue;s=s&&kucuk(m).startsWith(kucuk(s))?m:s?s+' '+m:m}return s};// Android aynı sözü büyüterek yeniden yollayabiliyor
const tipi=e=>e.tagName=='TEXTAREA'?'uzun':['date','time','datetime-local','month'].includes(e.type)?e.type:e.inputMode=='decimal'||e.inputMode=='numeric'||e.type=='number'?'sayi':e.type=='search'?'ara':e.autocapitalize=='characters'?'kod':e.autocomplete=='name'||/^(yapan\d*|isteyen|teknisyen)$/.test(e.name)?'isim':['text',''].includes(e.type)?'yazi':null;
const ORNEK={date:'"12 Ağustos 2026" gibi',time:'"sekiz buçuk" gibi','datetime-local':'"dün saat 14.30" gibi',month:'"Ağustos 2026" gibi',sayi:'yalnız sayıyı'};
return{cevir,birlestir,tipi,ORNEK}})();
(()=>{const T=window.SpeechRecognition||window.webkitSpeechRecognition;if(!T)return;
const st=document.createElement('style');st.textContent=`.mk{display:block;position:relative}.mk>input,.mk>textarea{padding-right:46px}.mk>button{position:absolute;top:2px;right:2px;width:44px;height:48px;min-height:0;padding:0;background:none;color:var(--soft,#5b5b5b);border-radius:4px;display:grid;place-content:center}.mk>button svg{width:20px;height:20px;display:block}.mk>button.dinler{background:var(--bad,#a52a14);color:#fff}.mk>p{margin:4px 0 0;font-size:15px;color:var(--soft,#5b5b5b)}.mk>p.bad{color:var(--bad,#a52a14)}`;document.head.append(st);
const SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22"/></svg>';
function tak(e){if(e.dataset.mk||e.readOnly)return;const tip=SES.tipi(e);if(!tip||e.type=='password')return;e.dataset.mk=1;
  const odak=document.activeElement==e,k=document.createElement('span'),b=document.createElement('button'),p=document.createElement('p');k.className='mk';e.before(k);b.type='button';b.innerHTML=SVG;p.hidden=true;p.setAttribute('role','status');k.append(e,b,p);if(odak)e.focus();
  const ad=(e.labels?.[0]?.firstChild?.textContent||e.getAttribute('aria-label')||'').trim(),etiket=()=>b.setAttribute('aria-label',(r?'Dinlemeyi bitir':'Söyleyerek doldur')+(ad?': '+ad:''));
  const de=(t='',kotu)=>{p.textContent=t;p.hidden=!t;p.className=kotu?'bad':''};let r=null;etiket();
  b.onclick=()=>{if(r){r.stop();return}dinleyen?.stop();de('Dinliyor...');const uzun=tip=='uzun',on=uzun&&e.value?e.value.replace(/\s*$/,' '):'',eski=e.value;let soz='',yazildi=false,hata='';
    r=dinleyen=new T;r.lang='tr-TR';r.continuous=uzun;r.interimResults=true;
    r.onresult=x=>{if(!e.isConnected){r?.abort();return}soz=SES.birlestir([...x.results].map(q=>q[0].transcript));if(!soz)return;
      const v=SES.cevir(tip,soz,{eski,dakika:/^(sure|duran_dk)$/.test(e.name),oneri:[...e.list?.options||[]].map(q=>q.value)});if(v==null){de('Duyulan: '+soz);return}
      yazildi=true;e.value=on?on+soz:v;if(e.maxLength>0&&e.value.length>e.maxLength)e.value=e.value.slice(0,e.maxLength);de('Dinliyor...');e.dispatchEvent(new Event('input',{bubbles:true}))};
    r.onerror=x=>{if(x.error=='aborted')return;hata=x.error=='no-speech'?'Ses duyulmadı, yeniden deneyin.':x.error=='not-allowed'?'Mikrofon izni yok. Telefonun ayarlarından bu site için izin verin.':x.error=='network'?'İnternet yok, yazıya çevrilemedi.':'Bu telefonda çalışmadı. Klavyedeki mikrofonu kullanın.'};
    const bit=()=>{if(dinleyen==r)dinleyen=null;r=null;b.classList.remove('dinler');etiket();if(yazildi){de();e.dispatchEvent(new Event('change',{bubbles:true}))}else if(hata)de(hata,true);else if(soz)de(`Anlaşılmadı: "${soz}". ${SES.ORNEK[tip]||'Yeniden'} söyleyin.`,true);else de()};r.onend=bit;
    b.classList.add('dinler');etiket();try{r.start()}catch{hata='Bu telefonda çalışmadı. Klavyedeki mikrofonu kullanın.';bit()}};
  k.kapat=()=>r?.abort()}
const SEC='input,textarea',tara=n=>{if(n.nodeType!=1)return;if(n.matches(SEC))tak(n);n.querySelectorAll(SEC).forEach(tak)};
tara(document.body);new MutationObserver(l=>{for(const x of l){x.addedNodes.forEach(tara);x.removedNodes.forEach(n=>{if(n.nodeType==1&&!n.isConnected)[...(n.matches('.mk')?[n]:[]),...n.querySelectorAll('.mk')].forEach(k=>k.kapat?.())})}}).observe(document.body,{childList:true,subtree:true})})();
