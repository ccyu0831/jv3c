// 尾牙遊戲共用：資料庫連線、即時狀態、音效
const PARTY_URL='https://aysqixafbevuslimnbkc.supabase.co';
const PARTY_KEY='sb_publishable__vC0NiiQFsXdvX0E_ykeYQ_MUMgmlLU';
const sb=supabase.createClient(PARTY_URL,PARTY_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},
          set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
async function rpc(fn,args){const{data,error}=await sb.rpc(fn,args||{});if(error)throw error;return data}

// 伺服器時間校正（各裝置時鐘可能差好幾秒）
let skew=0;
async function syncClock(){try{const t0=Date.now();const s=await rpc('party_now');const t1=Date.now();skew=(t0+t1)/2-Date.parse(s)}catch(e){}}
const srvNow=()=>Date.now()-skew;
const leftMs=(st,sec)=>Date.parse(st.started_at)+sec*1000-srvNow();

// 即時監看遊戲狀態：Realtime 推送 + 每 3 秒補抓一次
function watchState(cb){
  let last='';
  const ap=st=>{if(!st)return;const k=st.updated_at+'|'+st.round+'|'+st.phase+'|'+st.game;if(k===last)return;last=k;cb(st)};
  const poll=async()=>{try{const{data}=await sb.from('party_state').select('*').eq('id',1).single();ap(data)}catch(e){}};
  sb.channel('party_state').on('postgres_changes',{event:'UPDATE',schema:'public',table:'party_state'},p=>ap(p.new)).subscribe();
  poll();setInterval(poll,3000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
  return {poll,seen:st=>{last=st.updated_at+'|'+st.round+'|'+st.phase+'|'+st.game}};
}

// 音效（網頁即時產生，不用音檔）
let AC=null,muted=ls.get('party_mute',false);
const ac=()=>{if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state=='suspended')AC.resume().catch(()=>{});return AC};
document.addEventListener('pointerdown',ac,{capture:true});
function tone(f,d,o={}){const a=AC;if(!a||muted||a.state!='running')return;const{type='sine',v=.2,at=0,to=0}=o,t=a.currentTime+at,os=a.createOscillator(),g=a.createGain();os.type=type;os.frequency.setValueAtTime(f,t);if(to)os.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d);os.connect(g);g.connect(a.destination);os.start(t);os.stop(t+d+.05)}
function noise(d,o={}){const a=AC;if(!a||muted||a.state!='running')return;const{v=.15,at=0,f=1200}=o,t=a.currentTime+at,n=Math.ceil(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*(1-i/n);const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();s.buffer=b;fl.type='bandpass';fl.frequency.value=f;g.gain.value=v;s.connect(fl);fl.connect(g);g.connect(a.destination);s.start(t)}
const rnd=(a,b)=>a+Math.random()*(b-a);
const SFX={
  pop:(v=.12)=>tone(620,.12,{type:'triangle',v,to:980}),
  join:()=>{tone(660,.12,{type:'triangle',v:.18});tone(990,.3,{type:'triangle',v:.18,at:.1})},
  tick:()=>tone(1250,.05,{type:'square',v:.07}),
  buzz:()=>{tone(150,.7,{type:'sawtooth',v:.16});tone(155,.7,{type:'sawtooth',v:.12})},
  go:()=>{tone(392,.15,{type:'triangle',v:.15});tone(587,.25,{type:'triangle',v:.15,at:.1})},
  ding:()=>{[880,1318].forEach((f,i)=>tone(f,.9,{v:.16,at:i*.09}))},
  fanfare:()=>{[523,659,784].forEach((f,i)=>tone(f,.16,{type:'triangle',v:.17,at:i*.13}));[523,659,784,1047].forEach(f=>tone(f,1.1,{type:'triangle',v:.1,at:.42}))},
  drum:(d=1.2)=>{const n=Math.round(d/.045);for(let i=0;i<n;i++)noise(.06,{v:.05+.15*i/n,at:i*.045,f:280})},
  beep:hi=>tone(hi?1046:523,hi?.6:.22,{type:'square',v:.1}),
  roll:()=>tone(rnd(520,900),.04,{type:'square',v:.06}),
  rise:p=>tone(380+p*900,.03,{type:'square',v:.05}),
  ball:()=>{tone(180,.18,{v:.25,to:520});tone(1046,.35,{v:.1,at:.15})},
  bingo:()=>{noise(.6,{v:.12,f:2500});SFX.fanfare()},
  tap:()=>noise(.04,{v:.12,f:3000})
};
const C4=['linear-gradient(135deg,#ff3b5c,#c4103a)','linear-gradient(135deg,#2f8bff,#1745c9)','linear-gradient(135deg,#ffb800,#e07a00)','linear-gradient(135deg,#19dc82,#079a57)'],SH=['▲','◆','●','■'];
const TCOL=['#ff3b5c','#2f8bff','#ffb800','#19dc82','#b44dff','#ff7a1a','#00d5e8','#ff4fc3','#9be22d','#6c7bff','#ffd60a','#2de0b0'];
const errMsg=e=>{const m=(e&&e.message)||String(e);return m.includes('denied')?'密碼不對':m.includes('Failed to fetch')?'連線失敗，請確認網路':m};
