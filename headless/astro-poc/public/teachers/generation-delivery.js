/* Foreground delivery. Document bytes and object URLs belong only to this tab. */
(() => {
  'use strict';
  const chunkBytes = 49152;
  const fileLimit = 15 * 1024 * 1024;
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
  const types = {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  const unavailable = () => new Error('החיבור למסירת הקבצים בדפדפן אינו זמין. אפשר לנסות שוב.');
  const incomplete = () => new Error('הקבצים לא הגיעו בשלמותם לחלון הזה. אפשר להתחיל יצירה חדשה.');
  function validManifest(files) {
    return Array.isArray(files) && files.length===2 && new Set(files.map(x=>x?.kind)).size===2 &&
      files.every(x=>x && Object.hasOwn(types,x.kind) && Number.isSafeInteger(x.bytes) &&
        x.bytes>0 && x.bytes<=fileLimit && /^[a-f0-9]{64}$/.test(x.sha256));
  }
  function manifestKey(files) {
    return files.map(x=>x.kind+':'+x.bytes+':'+x.sha256).sort().join(',');
  }
  async function digest(bytes) {
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    return Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('');
  }
  async function open(owner, key) {
    const client = window.NoamGoogleClient;
    if (!client || !uuid.test(owner) || !uuid.test(key)) throw unavailable();
    const {data, error} = await client.auth.getSession();
    if (error || data?.session?.user?.id !== owner) throw unavailable();
    await client.realtime.setAuth(data.session.access_token);
    const channel = client.channel('teacher-delivery:'+owner+':'+key, {config:{private:true}});
    const parts = new Map();
    let id = null, closed = false, invalid = false, notify = null;

    let manifest=null, verifying=false, acknowledged=false, receiptTimer=null, receiptAttempts=0;
    function allParts(files) {
      return files.every(item=>{
        const file=parts.get(item.kind);
        return file && file.bytes.length===item.bytes && file.seen.size===Math.ceil(item.bytes/chunkBytes);
      });
    }
    async function acknowledge() {
      if (!manifest || closed || invalid || acknowledged || verifying || !allParts(manifest)) return;
      verifying=true;
      try {
        for(const entry of manifest) {
          if (await digest(parts.get(entry.kind).bytes)!==entry.sha256) {invalid=true;notify?.();return;}
        }
        if (closed || invalid) return;
        const response=await fetch('/api/teacherGeneration',{
          method:'POST', credentials:'same-origin', cache:'no-store', redirect:'error',
          signal:AbortSignal.timeout(7000), headers:{'content-type':'application/json'},
          body:JSON.stringify({action:'deliveryReceived',id,requestKey:key,artifacts:manifest}),
        });
        if (!response.ok) throw incomplete();
        acknowledged=true;
      } catch {
        if (!closed && !invalid && ++receiptAttempts<4) {
          clearTimeout(receiptTimer);receiptTimer=setTimeout(acknowledge,1000);
        }
      } finally { verifying=false; }
    }
    function receiveManifest({payload}) {
      if (closed || !payload || payload.v!==1 || payload.requestKey!==key || !uuid.test(payload.jobId) ||
          !validManifest(payload.artifacts)) return;
      if (id && id!==payload.jobId || manifest && manifestKey(manifest)!==manifestKey(payload.artifacts)) {
        invalid=true;notify?.();return;
      }
      id=payload.jobId;
      manifest=payload.artifacts.map(({kind,bytes,sha256})=>({kind,bytes,sha256}));
      void acknowledge();
    }
    function receive({payload}) {
      if (closed || !payload || payload.v !== 1 || payload.requestKey !== key || !uuid.test(payload.jobId) ||
          !Object.hasOwn(types,payload.kind)) return;
      const {size, index, data} = payload;
      if (id && id !== payload.jobId) { invalid = true; notify?.(); return; }
      if (!Number.isSafeInteger(size) || size < 1 || size > fileLimit ||
          !Number.isSafeInteger(index) || index < 0 || index >= Math.ceil(size/chunkBytes)) return;
      const length = Math.min(chunkBytes, size - index*chunkBytes);
      if (typeof data !== 'string' || data.length !== Math.ceil(length/3)*4) return;
      let decoded;
      try { decoded = atob(data); } catch { return; }
      if (decoded.length !== length) return;
      id = payload.jobId;
      let file = parts.get(payload.kind);
      if (!file) { file={bytes:new Uint8Array(size), seen:new Set()}; parts.set(payload.kind,file); }
      if (file.bytes.length !== size) { invalid = true; notify?.(); return; }
      if (file.seen.has(index)) {
        for (let n=0; n<length; n++) {
          if (file.bytes[index*chunkBytes+n]!==decoded.charCodeAt(n)) { invalid=true; notify?.(); break; }
        }
        return;
      }
      for (let n=0; n<length; n++) file.bytes[index*chunkBytes+n]=decoded.charCodeAt(n);
      file.seen.add(index);
      notify?.();void acknowledge();
    }
    function close() {
      if (closed) return;
      closed=true;clearTimeout(receiptTimer);
      notify?.();
      parts.clear();
      void client.removeChannel(channel).catch(()=>{});
    }
    try {
      await new Promise((resolve,reject) => {
        const timer = setTimeout(()=>reject(unavailable()),12000);
        channel.on('broadcast',{event:'worksheet-chunk'},receive)
          .on('broadcast',{event:'worksheet-manifest'},receiveManifest).subscribe(status => {
          if (status === 'SUBSCRIBED') { clearTimeout(timer); resolve(); }
          if (['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)) { clearTimeout(timer); reject(unavailable()); }
        });
      });
    } catch (error) { close(); throw error; }

    async function finish(job, title) {
      try {
        const result=job.result, checks=result?.checks;
        const reviewed=Array.isArray(checks) && checks.length>0 && (
          result.automatedChecksPassed===true && checks.every(c=>c?.status==='PASS') ||
          result.automatedChecksPassed===false && result.authoringProfile==='general-skill-source/v1' &&
          result.renderingChecksPassed===true && result.humanReviewRequired===true &&
          checks.every(c=>c?.status==='PASS' || c?.status==='REVIEW')
        );
        if (!reviewed) throw incomplete();
        const declared = result.artifacts;
        if (job.delivery_mode !== 'browser-v1' || job.status !== 'needs_review' || job.request_key !== key ||
            !uuid.test(job.id) || !validManifest(declared) || !manifest || manifestKey(declared)!==manifestKey(manifest)) throw incomplete();
        await new Promise((resolve,reject) => {
          const timer=setTimeout(()=>reject(incomplete()),8000);
          notify=()=>{
            if (closed || invalid || (id && id!==job.id)) { clearTimeout(timer); reject(incomplete()); }
            else if (allParts(declared)) {
              clearTimeout(timer); resolve();
            }
          };
          notify();
        });
        const files=[];
        for (const item of declared) {
          const bytes=parts.get(item.kind).bytes;
          const hash=await digest(bytes);
          if (closed || invalid || hash !== item.sha256) throw incomplete();
          files.push({name:title+'.'+item.kind,blob:new Blob([bytes],{type:types[item.kind]})});
        }
        return files;
      } finally { notify=null; close(); }
    }
    return {key, close, finish};
  }
  window.NoamWorksheetDelivery = Object.freeze({open});
})();
