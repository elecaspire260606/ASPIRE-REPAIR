// Admin-only health view. Refresh is explicit; opening ordinary pages does not scan data.
async function refreshSystemHealth326_(button) {
  const panel=document.getElementById('systemHealth326');
  if(!panel)return;
  panel.hidden=false;panel.textContent='正在取得最近的系統檢查結果…';
  if(button)button.disabled=true;
  try{
    const result=await callApi({action:'getHealthSnapshot326'},20000);
    if(!result||!result.success)throw Error(result?.message||'暫時無法取得系統狀態');
    renderSystemHealth326_(panel,result);
  }catch(error){panel.textContent=error.message||'暫時無法取得系統狀態，請稍後重試';}
  finally{if(button)button.disabled=false;}
}
function renderSystemHealth326_(panel,data) {
  panel.replaceChildren();
  const paragraph=text=>{const node=document.createElement('p');node.textContent=text;panel.append(node);return node;};
  const number=value=>typeof value==='number'&&Number.isFinite(value)?value.toLocaleString('zh-TW'):'尚未取得';
  const size=value=>typeof value==='number'&&Number.isFinite(value)?(value/1024).toFixed(1)+' KB':'尚未取得';
  const time=value=>value&&!Number.isNaN(new Date(value).getTime())?new Date(value).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}):'尚未取樣';
  if(!data.enabled){paragraph('系統監測尚未啟用；這不代表系統發生故障。');return;}
  paragraph('最近檢查：'+time(data.sampledAt)+(data.stale?'（資料較舊）':''));
  if(!data.ready)paragraph('尚未完成首次取樣，暫時無法判斷完整狀態。');
  const capacity=data.capacity||{},metrics=data.metrics||{},notifications=data.notifications||{};
  const fields=[['主表資料列',number(capacity.mainRows)],['封存資料列',number(capacity.archiveRows)],
    ['試算表已配置儲存格',number(capacity.allocatedCells)],['系統設定及暫存',size(capacity.propertiesBytes)],
    ['今日已記錄請求',number(metrics.requests)],['今日失敗請求',number(metrics.failures)],
    ['今日 5 秒以上請求',number(metrics.slow)],['今日最長請求',typeof metrics.maxMs==='number'?(metrics.maxMs/1000).toFixed(1)+' 秒':'尚未取得']];
  const list=document.createElement('dl');list.className='health-grid326';
  for(const [label,value] of fields){const group=document.createElement('div'),term=document.createElement('dt'),description=document.createElement('dd');term.textContent=label;description.textContent=value;group.append(term,description);list.append(group);}panel.append(list);
  paragraph('通知儲存：'+(!notifications.configured?'尚未設定':notifications.ready?'已啟用獨立儲存':'設定／移轉尚未完成'));
  if(notifications.configured){
    paragraph((notifications.partial?'通知抽樣（非全部）：':'通知狀態：')+'待處理 '+number(notifications.pending)+'、待核對 '+number(notifications.attention)+'、結果不明 '+number(notifications.uncertain)+'、格式異常 '+number(notifications.malformed));
    paragraph('通知資料時間：'+time(notifications.sampledAt)+(notifications.approximate?'（分批取樣估計）':''));
    paragraph('通知試算表已配置儲存格：'+number(notifications.allocatedCells));
  }
  const messages={
    HEALTH_STALE:'檢查結果較舊，請確認背景維護是否正常執行。',
    PROPERTIES_USAGE_HIGH:'系統設定及暫存空間偏高，請安排檢查。',
    CELL_ALLOCATION_HIGH:'案件或通知試算表的儲存格數偏高，請安排容量檢查。',
    REQUEST_FAILURES:'近期有請求失敗，請確認案件是否已完成儲存。',
    SLOW_REQUESTS:'近期有 5 秒以上的操作，請檢查執行紀錄。',
    NOTIFICATION_ATTENTION:'有通知需要人工核對，系統不會盲目重寄。',
    NOTIFICATION_UNCERTAIN:'有通知寄送結果不明，請先確認是否已寄出。',
    NOTIFICATION_MALFORMED:'有通知資料格式異常，原內容已保留。',
    NOTIFICATION_NOT_READY:'通知儲存尚未就緒，請完成設定與移轉檢查。',
    NOTIFICATION_DELAYED:'有通知等待超過一小時，請確認背景寄送是否正常。',
    NOTIFICATION_PARTIAL:'通知資料尚未完成全部取樣，目前只顯示已取得的部分。',
    NOTIFICATION_ESTIMATE:'通知數量來自分批取樣，期間狀態可能變更，請以個別紀錄核對。',
    NOTIFICATION_SUMMARY_STALE:'通知摘要超過兩小時未更新，請確認背景維護。',
    NOTIFICATION_MONITOR_UNAVAILABLE:'暫時無法取得通知狀態，不能據此判斷通知已全部完成。',
    METRIC_DATA_INVALID:'監測紀錄格式異常，請管理員檢查。',
    HEALTH_NOT_SAMPLED:'尚未完成首次健康取樣。',
    HEALTH_UNAVAILABLE:'最近一次健康取樣未完成，請確認背景維護狀態。',
    HISTORY_WRITE_FAILED:'最新檢查結果的歷史紀錄尚未保存，請檢查維護執行紀錄。',
    SAMPLING_SLOW:'健康取樣花費較久，請檢查背景執行紀錄。'
  };
  const warnings=Array.isArray(data.warningCodes)?data.warningCodes:[];
  if(warnings.length){const box=document.createElement('ul');for(const code of [...new Set(warnings)]){const item=document.createElement('li');item.textContent=messages[code]||'有項目需要管理員檢查，請查看後端診斷。';box.append(item);}panel.append(box);}
  paragraph('這是已記錄請求與最近取樣的結果；空白項目不代表零，也不代表所有功能都已通過檢查。').className='health-note326';
}
let handoffReviewRequest326_=0;
async function loadHandoffReview326_(button) {
  const box=document.getElementById('handoffReviewResult326'),caseId=document.getElementById('handoffCaseId326').value.trim(),request=++handoffReviewRequest326_;
  if(!caseId){box.textContent='請輸入案件編號';return;}
  if(button)button.disabled=true;box.textContent='正在查詢轉交狀態…';
  try{
    const result=await callApi({action:'getHandoffStatus326',caseId},20000);
    if(request!==handoffReviewRequest326_)return;
    if(!result?.success)throw Error(result?.message||'暫時無法取得轉交狀態');
    renderHandoffReview326_(box,result.handoff);
  }catch(error){if(request===handoffReviewRequest326_)box.textContent=error.message||'狀態尚未確認，請稍後再查詢';}
  finally{if(button)button.disabled=false;}
}
function renderHandoffReview326_(box,record) {
  box.replaceChildren();
  const addText=text=>{const p=document.createElement('p');p.textContent=text;box.append(p);};
  if(!record?.hasRecord){addText('目前沒有這件案件的新版轉交紀錄。');return;}
  const labels={prepared:'已保存，尚未寄送',sending:'寄送中，尚未取得結果',sent:'已確認寄出，案件待完成轉交',committing:'正在確認案件儲存結果',committed:'已完成轉交',uncertain:'寄送結果不明，需人工核對',attention:'需要人工核對',cancelled:'已取消',released:'已解除轉交保護'};
  addText('案件：'+record.caseId+'｜'+(labels[record.state]||'狀態待確認'));
  const reasons={case_changed_after_preparation:'轉交保存後，案件內容已變更，請先核對。',case_archived_after_preparation:'案件已移至封存，請先核對目前狀態。',case_changed_before_send:'寄送前發現案件內容已變更，尚未寄送。',mail_result_unknown:'未取得明確的寄送結果，請向收件人或執行紀錄確認。',legacy_sent_record:'找到舊版寄送紀錄，請先核對是否已完成轉交。',manual_release_preserved_case:'已解除轉交保護，保留目前案件內容。',manual_confirmed_not_sent:'已記錄確認未寄出，需另按寄送按鈕才會寄出。'};
  if(record.reason)addText(reasons[record.reason]||'這筆轉交需要核對，請參照目前狀態處理。');
  if(record.contentChanged===true)addText('案件內容已變更，系統不會以舊內容覆蓋。');
  const decisions=Array.isArray(record.allowedDecisions)?record.allowedDecisions:[];
  if(!decisions.length&&!record.canResume){addText('目前沒有可執行的人工核對操作。');return;}
  const form=document.createElement('div');form.className='health-review-form326';
  const actorLabel=document.createElement('label'),actor=document.createElement('input');actorLabel.textContent='核對人員';actor.maxLength=80;actorLabel.append(actor);
  const evidenceLabel=document.createElement('label'),evidence=document.createElement('textarea');evidenceLabel.textContent='核對依據';evidence.maxLength=1000;evidence.placeholder='例如：已向收件人確認收到，或已核對執行紀錄確認未寄出';evidenceLabel.append(evidence);form.append(actorLabel,evidenceLabel);box.append(form);
  const actions=document.createElement('div');actions.className='health-review-actions326';
  const labelsByDecision={confirm_sent:'記錄已確認寄出',confirm_not_sent:'記錄已確認未寄出',release:'解除保護，保留目前案件'};
  for(const decision of decisions){
    if(!labelsByDecision[decision])continue;
    const button=document.createElement('button');button.type='button';button.className='dash-utility-btn';button.textContent=labelsByDecision[decision];
    button.onclick=async()=>{
      if(!actor.value.trim()||evidence.value.trim().length<5){showToast('請填寫核對人員及至少 5 字的核對依據');return;}
      if(!confirm('確定'+labelsByDecision[decision]+'？\n這項記錄必須根據實際核對結果，不能用猜測代替。'))return;
      const buttons=Array.from(actions.querySelectorAll('button'));buttons.forEach(b=>b.disabled=true);
      try{
        const reply=await callApi({action:'resolveHandoff326',caseId:record.caseId,operationId:record.operationId,expectedStoreRevision:record.storeRevision,actor:actor.value.trim(),evidence:evidence.value.trim(),decision},30000);
        if(!reply?.success)throw Error(reply?.message||'核對結果尚未保存');
        if(reply.case)applyServerCasePatch_(reply.case,reply.version);
        showToast(reply.message||'核對結果已保存；系統不會因此自動重寄');
        document.getElementById('handoffCaseId326').value=record.caseId;
        await loadHandoffReview326_();
      }catch(error){showToast(error.message||'核對結果待確認，請重新查詢狀態');}
      finally{buttons.forEach(b=>b.disabled=false);}
    };
    actions.append(button);
  }
  if(record.canResume){
    const button=document.createElement('button');button.type='button';button.className='dash-utility-btn';
    const sends=record.state==='prepared';button.textContent=sends?'確認寄送總務通知':'完成案件轉交';
    button.onclick=async()=>{
      if(!confirm(sends?'確定使用已保存的轉交內容寄送總務通知？\n若先前結果不明，請先核對並確認未寄出。':'確認已寄送的通知並完成案件轉交？系統不會重寄這封信。'))return;
      const buttons=Array.from(actions.querySelectorAll('button'));buttons.forEach(b=>b.disabled=true);
      try{
        const reply=await callApi({action:'handoffGeneralAffairs',caseId:record.caseId,operationId:record.operationId,resume:true},60000);
        if(!reply?.success)throw Error(reply?.message||'轉交結果尚待確認');
        if(reply.case)applyServerCasePatch_(reply.case,reply.version);
        showToast(reply.message||'轉交結果已確認');
      }catch(error){showToast(error.message||'結果待確認，請先查詢狀態');}
      finally{buttons.forEach(b=>b.disabled=false);document.getElementById('handoffCaseId326').value=record.caseId;await loadHandoffReview326_();}
    };actions.append(button);
  }
  box.append(actions);
}
let notificationReviewRequest326_=0;
async function loadNotificationReviews326_(type,button) {
  const box=document.getElementById('notificationReviewResult326'),request=++notificationReviewRequest326_;
  if(button)button.disabled=true;
  box.textContent='正在查詢通知…';
  try {
    const result=await callApi({action:'inspectNotificationReviews326',type,limit:20},30000);
    if(request!==notificationReviewRequest326_)return;
    if(!result?.success)throw Error(result?.message||'無法取得通知紀錄');
    box.replaceChildren();
    const note=document.createElement('p');note.textContent=(type==='teams'?'Teams':'營運')+'通知：這是本次查到的部分紀錄，可再次按「查看下一批」繼續查詢。';box.append(note);
    const items=Array.isArray(result.items)?result.items:[];
    if(!items.length){const empty=document.createElement('p');empty.textContent='這一批沒有待核對項目。';box.append(empty);}
    for(const record of items){const card=document.createElement('div');card.className='health-notice-card326';box.append(card);renderNotificationReviewItem326_(card,record);}
  }catch(error){if(request===notificationReviewRequest326_)box.textContent=error.message||'查詢失敗，請稍後重試';}
  finally{if(button)button.disabled=false;}
}
function renderNotificationReviewItem326_(card,record) {
  card.replaceChildren();
  const labels={attention:'需要核對',uncertain:'寄送結果不明',reviewed_not_sent:'已確認未寄出，尚未重新排入',corrupt:'紀錄格式異常，請管理員檢查',ready:'已排入背景寄送',sent:'已確認寄出',sending:'寄送中'};
  const title=document.createElement('p');title.textContent='案件 '+record.caseId+'｜'+(labels[record.state]||'狀態待確認');card.append(title);
  if(!['attention','uncertain','reviewed_not_sent'].includes(record.state)||!Number.isSafeInteger(record.revision))return;
  const form=document.createElement('div');form.className='health-review-form326';
  const actorLabel=document.createElement('label'),actor=document.createElement('input');actorLabel.textContent='核對人員';actor.maxLength=80;actorLabel.append(actor);
  const evidenceLabel=document.createElement('label'),evidence=document.createElement('textarea');evidenceLabel.textContent='核對依據';evidence.maxLength=1000;evidence.placeholder='請填寫已核對的收件或執行紀錄';evidenceLabel.append(evidence);form.append(actorLabel,evidenceLabel);card.append(form);
  const actions=document.createElement('div');actions.className='health-review-actions326';card.append(actions);
  const decisions=record.state==='reviewed_not_sent'&&record.canResume?['resume']:record.state==='reviewed_not_sent'?[]:['confirm_sent','confirm_not_sent'];
  const names={confirm_sent:'記錄已確認寄出',confirm_not_sent:'記錄已確認未寄出',resume:'重新排入背景寄送'};
  for(const decision of decisions){
    const button=document.createElement('button');button.type='button';button.className='dash-utility-btn';button.textContent=names[decision];actions.append(button);
    button.onclick=async()=>{
      if(!actor.value.trim()||evidence.value.trim().length<5){showToast('請填寫核對人員及至少 5 字的核對依據');return;}
      if(!confirm('確定'+names[decision]+'？'+(decision==='resume'?'\n背景程序將依保存的內容寄送通知。':'\n這次只記錄核對結果，不會重新寄送。')))return;
      const buttons=Array.from(actions.querySelectorAll('button'));buttons.forEach(b=>b.disabled=true);
      try{
        const reply=await callApi({action:decision==='resume'?'resumeReviewedNotification326':'resolveNotificationReview326',type:record.type,caseId:record.caseId,expectedRevision:record.revision,actor:actor.value.trim(),evidence:evidence.value.trim(),decision},30000);
        if(!reply?.success)throw Error(reply?.message||'結果尚未確認');
        renderNotificationReviewItem326_(card,reply.review);
        showToast(reply.queued?'已重新排入背景寄送':'核對結果已保存');
      }catch(error){
        const note=document.createElement('p');note.textContent=(error.message||'結果尚未確認')+'；請重新查詢這筆通知，確認結果後再操作。';card.append(note);
        // Keep the stale controls disabled. A failed acknowledgement can mean
        // the decision succeeded; only a fresh revision may be acted on.
      }
    };
  }
}
