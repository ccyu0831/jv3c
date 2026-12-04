// 部門入口共用:驗證部門密碼,通過後顯示功能清單
// 用法:<main data-dept="wh" data-ls="pw_wh">,裡面有 #gate(密碼畫面)與 #app(功能清單)
(function(){
  const URL_='https://aysqixafbevuslimnbkc.supabase.co';
  const KEY='sb_publishable__vC0NiiQFsXdvX0E_ykeYQ_MUMgmlLU';
  const m=document.querySelector('main');
  const DEPT=m.dataset.dept, LSK=m.dataset.ls;
  const $=id=>document.getElementById(id);
  const ls={get(){try{const v=localStorage.getItem(LSK);return v===null?'':JSON.parse(v)}catch(e){return ''}},
            set(v){try{v?localStorage.setItem(LSK,JSON.stringify(v)):localStorage.removeItem(LSK)}catch(e){}}};
  async function check(pw){
    const r=await fetch(URL_+'/rest/v1/rpc/dept_check',{method:'POST',
      headers:{apikey:KEY,'Content-Type':'application/json'},
      body:JSON.stringify({p_dept:DEPT,p_key:pw})});
    if(!r.ok)throw new Error('HTTP '+r.status);
    return await r.json();
  }
  function showApp(){$('gate').hidden=true;$('app').hidden=false;}
  function showGate(t){$('app').hidden=true;$('gate').hidden=false;$('gmsg').textContent=t||'';$('gpw').focus();}
  async function go(){
    const v=$('gpw').value;if(!v)return;
    $('gbtn').disabled=true;$('gmsg').textContent='';
    try{
      const r=await check(v);
      if(r==='ok'){ls.set(v);$('gpw').value='';showApp();}
      else if(r==='not_set')$('gmsg').textContent='這個分類還沒設定密碼,請到「系統管理」設定';
      else $('gmsg').textContent='密碼不對';
    }catch(e){$('gmsg').textContent='連線失敗,請確認網路';}
    $('gbtn').disabled=false;
  }
  $('gbtn').onclick=go;
  $('gpw').addEventListener('keydown',e=>{if(e.key==='Enter')go();});
  $('lock').onclick=()=>{ls.set('');showGate('');};
  (async()=>{
    const saved=ls.get();
    if(!saved){showGate('');return;}
    try{const r=await check(saved);if(r==='ok')showApp();else{ls.set('');showGate('密碼已更換,請重新輸入');}}
    catch(e){showApp();} // 沒網路時先讓人進去,各功能頁會再自己檢查
  })();
})();
