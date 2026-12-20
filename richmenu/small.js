const fs=require('fs');const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});
const d='data:image/png;base64,'+fs.readFileSync('richmenu-100.png').toString('base64');
await p.setContent(`<html><body style="margin:0;background:#f1ede6"><img src="${d}" style="position:absolute;bottom:0;left:0;width:390px"></body></html>`);
await p.waitForTimeout(500);await p.screenshot({path:'/tmp/claude-0/s/122863791935/scratchpad/rm_phone.png'});await b.close();})();
