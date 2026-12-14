/* もぐマップ：ブースに置く「スタンプラリーのQR」の紙（A4・1店1枚）
   使い方：MoguPop.print([{name:'お店の名前', url:'QRにするURL'}, ...])
   主催者ページ・お店アプリ・スタンプ版で同じ紙を印刷します。qrcode.js が先に読み込まれている必要があります。 */
(function(){
  // 印刷するQRはぜんぶ「シンプル版（メインのお客様アプリ）」を開く。
  // LINEのQR読み取りで開いても、いつものブラウザで開くようにする（スタンプ帳が別にならないように）
  const APP=new URL('../', document.currentScript ? document.currentScript.src : location.href).href; // …/simple/
  const IMG=APP+'img/top.jpg';
  function stampUrl(shopId, code){
    return `${APP}?nfc=${encodeURIComponent(shopId)}&c=${encodeURIComponent(code)}&openExternalBrowser=1`;
  }
  const esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  function qrSvg(text){const q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:8,margin:1,scalable:true})}

  const CSS=`
#popArea{display:none}
@media print{
  @page{size:A4 portrait;margin:0}
  html,body{background:#fff!important}
  body.popping>*:not(#popArea){display:none!important}
  body.popping #popArea{display:block!important}
}
#popArea .pp{width:210mm;height:296mm;box-sizing:border-box;padding:10mm 14mm 9mm;page-break-after:always;break-after:page;display:flex;flex-direction:column;align-items:center;
  font-family:"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif;color:#2b2b2b;text-align:center;-webkit-print-color-adjust:exact;print-color-adjust:exact;
  background:#fffaf2;border:0;position:relative;overflow:hidden}
#popArea .pp:last-child{page-break-after:auto;break-after:auto}
#popArea .rib{background:#d9577f;color:#fff;font-weight:900;font-size:21pt;letter-spacing:.08em;border-radius:99mm;padding:2.5mm 12mm;margin-top:1mm}
#popArea .top{height:34mm;margin:4mm 0 2mm;border-radius:6mm}
#popArea .name{font-size:30pt;font-weight:900;color:#2f7480;line-height:1.25;margin:1mm 0 4mm;max-width:180mm;word-break:break-all}
#popArea .name.long{font-size:22pt}
#popArea .qr{width:112mm;height:112mm;padding:5mm;background:#fff;border:2.2mm solid #d9577f;border-radius:8mm;box-sizing:content-box}
#popArea .qr svg{width:100%;height:100%;display:block}
#popArea .say{font-size:28pt;font-weight:900;margin:6mm 0 4mm;color:#d9577f;line-height:1.2}
#popArea .say small{display:block;font-size:14pt;color:#2b2b2b;margin-top:1.5mm}
#popArea .steps{display:flex;gap:4mm;width:182mm}
#popArea .steps div{flex:1;background:#fff;border:.7mm solid #f0dcc8;border-radius:5mm;padding:3mm 2mm;font-size:14pt;font-weight:800;line-height:1.35}
#popArea .steps b{display:block;font-size:24pt;line-height:1.1}
#popArea .foot{margin-top:auto;font-size:15pt;font-weight:900;background:#fff3c9;border-radius:4mm;padding:2.5mm 8mm}
#popArea .tiny{font-size:9.5pt;color:#777;margin-top:2mm}
`;
  function ensure(){
    if(!document.getElementById('popCss')){const st=document.createElement('style');st.id='popCss';st.textContent=CSS;document.head.appendChild(st)}
    let a=document.getElementById('popArea');if(!a){a=document.createElement('div');a.id='popArea';document.body.appendChild(a)}
    return a;
  }
  function page(s){
    return `<section class="pp">
      <div class="rib">🎯 もぐマップ スタンプラリー</div>
      <img class="top" src="${IMG}" alt="">
      <div class="name${String(s.name).length>14?' long':''}">${esc(s.name)}</div>
      <div class="qr">${qrSvg(s.url)}</div>
      <div class="say">📱 スマホのカメラで うつすだけ！<small>読み取ると、その場でスタンプが押されます</small></div>
      <div class="steps">
        <div><b>①</b>スマホの<br>カメラをひらく</div>
        <div><b>②</b>このQRを<br>うつす</div>
        <div><b>③</b>出てきた文字を<br>タップ → スタンプ！</div>
      </div>
      <div class="foot">🎁 3つ集めると景品！　1つのお店で1人1回</div>
      <div class="tiny">はじめての方は、お名前を入れるとそのままスタンプが押されます。このQRの写真をSNSなどにのせないでください。</div>
    </section>`;
  }
  async function print(list){
    list=(list||[]).filter(s=>s&&s.url);if(!list.length)return alert('印刷できるQRがありません');
    const a=ensure();a.innerHTML=list.map(page).join('');
    // イラストの読み込みを待ってから印刷（来なくても3秒で進む）
    await Promise.race([Promise.all([...a.querySelectorAll('img')].map(im=>im.complete?1:new Promise(r=>{im.onload=im.onerror=r}))),new Promise(r=>setTimeout(r,3000))]);
    document.body.classList.add('popping');
    const done=()=>{document.body.classList.remove('popping');window.removeEventListener('afterprint',done)};
    window.addEventListener('afterprint',done);
    window.print();
    setTimeout(done,60000);
  }
  window.MoguPop={print,stampUrl};
})();
