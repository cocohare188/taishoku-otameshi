(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../data/rules.js'), require('./engine.js'));
  else { root.Demo = factory(root.RULES, root.Engine); root.Demo.mount(document.getElementById('app')); }
})(typeof window !== 'undefined' ? window : globalThis, function (rules, engine) {
  'use strict';
  const constraints = {
    retireYear:[2026,2028,'退職する年は2026〜2028年から選んでください。'],
    retireMonth:[1,12,'退職する月は1〜12月から選んでください。'],
    age:[18,75,'年齢を18〜75歳の数字で入れてください（例：55）。'],
    income:[0,Number.MAX_SAFE_INTEGER,'お給料を数字で入れてください（例：4500000）']
  };
  function validate(key, value) {
    const [min,max,message] = constraints[key];
    if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(message);
  }
  function demoEstimate({retireYear,retireMonth,age,income}) {
    const input = {retireYear,retireMonth,age,income};
    Object.keys(constraints).forEach(key => validate(key,input[key]));
    const year = retireYear + 1;
    const socialPaid = Math.floor(income * rules.estimates.socialRate) + engine.nenkinMonths({...input,targetYear:retireYear}).total;
    const tax = engine.juminzeiAnnual({income,yearOfIncome:retireYear,socialPaid,spouseDeduction:false,dependents:{general:0,special:0,elderly:0}});
    const pension = engine.nenkinMonths({...input,targetYear:year});
    return {year,socialPaid,tax,pension,total:tax.total+pension.total};
  }
  const NOTE_URL = 'https://note.com/joyous_swan6/n/nfdc0e429a059';
  const money = value => value.toLocaleString('ja-JP') + '円';
  function mount(root) {
    if (!root) return;
    const el = (tag,text,cls) => {
      const node = document.createElement(tag);
      if (text != null) node.textContent = text;
      if (cls) node.className = cls;
      return node;
    };
    const button = (label,action,cls='secondary') => {
      const node = el('button',label,cls); node.type='button'; node.addEventListener('click',action); return node;
    };
    const focusTitle = () => { const title=root.querySelector('h2'); title.tabIndex=-1; title.focus(); };
    const blank={retireYear:'2026',retireMonth:'',age:'',income:''};
    // ゲームから来た人には、登録した内容を先に入れておく。
    let step=0, draft={...blank}, game=(window.Handoff&&window.Handoff.data)||null, gameKeys=new Set();
    const inRange=(key,value)=>{try{validate(key,value);return true;}catch(_){return false;}};
    if(game) {
      game={...game,usedMonth:game.retireMonth};
      const from={retireYear:game.retireYear,retireMonth:game.retireMonth,age:game.age,income:game.pay==null?null:game.pay*game.retireMonth};
      if(!inRange('retireYear',from.retireYear)) from.retireYear=from.retireMonth=from.income=null;
      for(const [key,value] of Object.entries(from)) if(value!=null&&inRange(key,value)) {draft[key]=String(value);gameKeys.add(key);}
    }
    const questions = [
      ['📅 退職するのは、いつごろですか？',['retireYear','retireMonth']],
      ['🎂 退職するとき、何歳ですか？',['age']],
      ['💴 辞める年の、1月から退職日までのお給料は合計いくらですか？',['income']]
    ];
    function renderQuestion(focus=true) {
      root.replaceChildren();
      const progressBox=el('div',null,'progress-area'), label=el('label','質問 '+(step+1)+' / 3'); label.htmlFor='progress';
      const progress=el('progress'); progress.id='progress'; progress.max=3; progress.value=step+1;
      progressBox.append(label,progress);
      const form=el('form',null,'panel'); form.noValidate=true; form.autocomplete='off';
      const [title,keys]=questions[step]; form.append(el('h2',title));
      if(step===2) { const help=el('p','税金や保険料が引かれる前の金額です。ボーナスも入れます。退職金は入れません。例：4500000','hint'); help.id='income-help'; form.append(help); }
      if(keys.some(key=>gameKeys.has(key))) form.append(el('p',step===2?'🎮 ゲームで登録した月給 × '+draft.retireMonth+'か月分を入れてあります。ボーナスがある方は足してください。':'🎮 ゲームで登録した内容を入れてあります。ちがうときは直してください。','notice'));
      const error=el('p','','error'); error.id='input-error'; error.setAttribute('role','alert');
      const fields={};
      for(const key of keys) {
        const field=el('div',null,'field'), label=el('label',({retireYear:'年',retireMonth:'月',age:'年齢（歳）',income:'お給料の合計（円）'})[key]); label.htmlFor=key;
        let input;
        if(key==='retireYear'||key==='retireMonth') {
          input=el('select'); const empty=el('option','選んでください'); empty.value=''; input.append(empty);
          const [min,max]=constraints[key]; for(let n=min;n<=max;n++) { const option=el('option',n+(key==='retireYear'?'年':'月')); option.value=n; input.append(option); }
        } else { input=el('input'); input.type='text'; input.inputMode='numeric'; input.maxLength=20; }
        input.id=key; input.name=key; input.required=true; input.value=draft[key]; input.setAttribute('aria-describedby',(key==='income'?'income-help ':'')+'input-error');
        input.addEventListener('input',()=>{draft[key]=input.value; input.removeAttribute('aria-invalid'); error.textContent='';});
        field.append(label,input); fields[key]=input; form.append(field);
      }
      form.append(error);
      const next=el('button',step===2?'目安を見てみる':'次へ','primary'); next.type='submit'; form.append(next);
      if(step>0) form.append(button('前の質問へ',()=>{step--;renderQuestion();},'back'));
      form.addEventListener('submit',event=>{
        event.preventDefault();
        for(const key of keys) {
          draft[key]=fields[key].value;
          const normalized=draft[key].trim().replace(/[０-９]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0xfee0)).replace(/[,，]/g,'');
          const value=/^\d+$/.test(normalized)?Number(normalized):NaN;
          try { validate(key,value); } catch(err) { error.textContent=err.message; fields[key].setAttribute('aria-invalid','true'); fields[key].focus(); return; }
        }
        // 退職月を直したら、月給から出したお給料の合計も合わせる（自分で書きかえた後は触らない）。
        if(step===0&&gameKeys.has('income')&&draft.income===String(game.pay*game.usedMonth)) draft.income=String(game.pay*Number(draft.retireMonth));
        if(step===0&&game) game.usedMonth=Number(draft.retireMonth);
        if(step<2) {step++;renderQuestion();} else {
          const input=Object.fromEntries(Object.entries(draft).map(([key,value])=>[key,Number(value.trim().replace(/[０-９]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0xfee0)).replace(/[,，]/g,''))]));
          renderResults(input,demoEstimate(input));
        }
      });
      root.append(progressBox,form); if(focus) focusTitle();
    }
    function card(title,tone) {
      const section=el('section',null,'panel result-card tone-'+tone); section.append(el('h2',title)); return section;
    }
    function locked(title,tone,description,kind) {
      const section=card('🔒 '+title,tone); section.append(el('p',description),el('p','見本です。完全版で表示されます。','hint'));
      const graphic=el('div'); graphic.setAttribute('role','img'); graphic.setAttribute('aria-label',title+'の見本。完全版で表示されます');
      const sample=el('div',null,'locked-sample'); sample.setAttribute('aria-hidden','true');
      if(kind==='health') {
        for(const name of ['国民健康保険','任意継続','家族の扶養']) { const row=el('div',null,'sample-row'); row.append(el('span',name+' ◯◯,◯◯◯円'),el('div',null,'sample-bar')); sample.append(row); }
        sample.append(el('span','いちばん安い ✓','badge likely'));
      } else if(kind==='calendar') {
        sample.classList.add('sample-calendar'); for(let m=1;m<=12;m++) { const cell=el('div',null,'calendar-month'); cell.append(el('strong',m+'月'),el('span','◯◯,◯◯◯円')); sample.append(cell); }
      } else sample.append(el('p','退職金 ◯◯,◯◯◯円 → 税金 ◯◯,◯◯◯円','amount'),el('p','受け取るとき → 手取り ◯◯,◯◯◯円'));
      graphic.append(sample); section.append(graphic); return section;
    }
    function renderResults(input,result) {
      root.replaceChildren(el('h2','翌年の目安が出ました'));
      const tax=card('🍊 住民税','tax');
      tax.append(el('p',result.year+'年6月から払う住民税（1年分）の目安'),el('p',money(result.tax.total),'amount headline-total'));
      const table=el('table'); table.append(el('caption','4回に分けて払う場合の目安'));
      const head=el('thead'), header=el('tr'); for(const label of ['払う月','金額']) {const th=el('th',label);th.scope='col';header.append(th);} head.append(header);table.append(head);
      const body=el('tbody'); result.tax.installments.forEach((amount,i)=>{const row=el('tr'),month=el('th',(i===3?result.year+1:result.year)+'年'+[6,8,10,1][i]+'月');month.scope='row';row.append(month,el('td',money(amount)));body.append(row);}); table.append(body);
      tax.append(table,el('p','住民税は、前の年の収入で決まります。収入が減ったあとに、働いていたころの収入をもとにした請求が届きます。'),el('p','退職後に払う健康保険料の控除は入れていません（完全版で反映します）。','hint'));
      const pension=card('🪙 国民年金','pension'); pension.append(el('p',result.year+'年の国民年金'),el('p',money(result.pension.total),'amount headline-total'));
      for(const band of result.pension.bands) pension.append(el('p',band.fiscalYear+'年度'+(band.estimated?'（推計）':'')+'：月'+money(band.monthly)+' × '+band.months+'か月'));
      if(input.age>=60) pension.append(el('p','60歳以上なので国民年金はかかりません'));
      if(result.pension.bands.some(band=>band.estimated)) pension.append(el('p','保険料が公表されていない年度は、直近の公表額を使った推計です。実際の保険料は年金事務所で確認してください。','hint'));
      const subtotal=el('section',null,'panel'); subtotal.append(el('h2','ここまでの小計'),el('p','住民税と国民年金だけで、翌年は約'+money(result.total),'headline-total'),el('p','住民税は翌年6月からの1年分（翌々年1月分を含む）、年金は翌年1〜12月分の合計です。翌年中に実際に払う総額とは異なります。','hint'));
      const notes=el('div',null,'demo-notes'); notes.append(el('p','ひとり暮らし・扶養なし・会社員だった人として計算しています。'),el('p','給与から引かれた社会保険料は給与の15%で見積もり、退職後その年の国民年金を加えています。月末に退職し、しばらく再就職しない前提です。','hint'),el('p','年齢は退職から12か月ごとに1歳加えて計算します。誕生月によって年金の対象月数は変わります。住民税は東京23区などの非課税基準と、収録済みの給与所得控除での概算です。','hint'));
      const guide=el('section',null,'panel demo-guide'); guide.append(el('h2','翌年の負担には、まだ健康保険料が入っていません'),el('p','健康保険は、選び方で金額が変わります。完全版では、お住まいの地域や家族の状況まで入れて、どれがいちばん安いかを比べられます。'));
      const list=el('ul',null,'demo-checks'); for(const text of ['健康保険3つの比べっこ','月ごとの支払いカレンダー','退職金の税金と、引かれるタイミング','家族（配偶者・子ども）や会社都合退職の軽減も反映','窓口でそのまま使える質問文のコピー']) list.append(el('li','✓ '+text));
      const link=el('a','noteの記事で完全版を使う ↗','note-link'); link.href=NOTE_URL; link.target='_blank'; link.rel='noopener';
      guide.append(list,el('p','完全版は、この記事の続き（有料部分）で使えます。','notice'),link,el('p','記事「退職後のリスクを最小限に抑える退職方法」（note）が開きます。','hint'));
      root.append(tax,pension,subtotal,notes,locked('健康保険の比べっこ','health','国民健康保険・任意継続・家族の扶養。どれがいちばん安いかを比べます。','health'),locked('退職金の税金','other','退職金から引かれる税金と、いつ引かれるか','tax'),locked('いつ払う？カレンダー','other','1〜12月、いつ・いくら払うかを月ごとに','calendar'),guide,button('もう一度入力する',()=>{step=0;renderQuestion();},'secondary demo-restart'));
      focusTitle();
    }
    renderQuestion(false);
  }
  return {demoEstimate,mount};
});
