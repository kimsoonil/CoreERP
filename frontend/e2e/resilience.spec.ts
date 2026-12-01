import {test,expect,type Page} from "@playwright/test";
async function login(page:Page){await page.getByRole('textbox',{name:'아이디',exact:true}).fill('admin');await page.getByLabel(/^비밀번호/).fill(process.env.APP_ADMIN_PASSWORD!);await page.getByRole('button',{name:'로그인',exact:true}).click();await expect(page.getByRole('link',{name:'일별 집계 배치',exact:true})).toBeVisible();}
test('느린 변경·연속 클릭·실제 세션 만료 후 재로그인·이전 401 응답 경합',async({page})=>{
 await page.goto('/');await login(page);await page.getByRole('link',{name:'일별 집계 배치',exact:true}).click();
 let mutations=0;
 await page.route('**/api/batches/daily',async route=>{mutations++;const response=await route.fetch();await new Promise(r=>setTimeout(r,1200));await route.fulfill({response});});
 const button=page.getByRole('button',{name:'집계 실행',exact:true});await button.click();
 await expect(page.getByRole('button',{name:'집계 중…',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'집계 중…',exact:true}).dispatchEvent('click');
 await page.getByRole('button',{name:'집계 중…',exact:true}).dispatchEvent('click');
 await expect(page.getByRole('status')).toContainText(/집계 완료|변경 없음/);expect(mutations).toBe(1);
 await page.unroute('**/api/batches/daily');
 // Hold an old read, invalidate the real server session, then attempt a write with its stale CSRF.
 let release!:()=>void;const gate=new Promise<void>(r=>{release=r;});let held!:()=>void;const started=new Promise<void>(r=>{held=r;});
 await page.route('**/api/reports/flows?**',async route=>{held();await gate;await route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({message:'지연된 이전 세션',code:'AUTH_REQUIRED'})});});
 await page.getByRole('link',{name:'발주·입출고 통계',exact:true}).click();await started;
 const summaryReload=Promise.all([page.waitForResponse(r=>r.url().includes('/api/batches/daily/summaries?')).then(r=>r.finished()),page.waitForResponse(r=>r.url().includes('/api/batches/daily/runs?')).then(r=>r.finished())]);
 await page.getByRole('link',{name:'일별 집계 배치',exact:true}).click();await summaryReload;
 const csrf=await(await page.request.get('/api/auth/csrf')).json();
 expect((await page.request.post('/api/auth/logout',{headers:{[csrf.header]:csrf.token},data:{}})).ok()).toBeTruthy();
 const expiredWrite=page.waitForResponse(r=>r.url().endsWith('/api/batches/daily')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'집계 실행',exact:true}).click();
 expect((await expiredWrite).status()).toBe(403);
 await expect(page.getByRole('button',{name:'로그인',exact:true})).toBeVisible();
 await expect(page.getByRole('alert')).toContainText('로그인이 만료되었습니다');
 await login(page);const oldResponse=page.waitForResponse(r=>r.url().includes('/api/reports/flows?')&&r.status()===401);release();await (await oldResponse).finished();await page.unroute('**/api/reports/flows?**');
 await page.getByRole('link',{name:'업무 현황',exact:true}).click();
 await expect(page.getByRole('heading',{name:'업무 현황',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'로그인',exact:true})).toHaveCount(0);
 await page.screenshot({path:'test-results/resilience-relogin.png',animations:'disabled',fullPage:false});
});

test('휴면 중 토큰 503 대기 후 로그인 요청을 한 번만 전송한다',async({page})=>{
 let tokens=0,logins=0;
 await page.route('**/api/auth/csrf',async route=>{tokens++;if(tokens<=2)await route.fulfill({status:503,contentType:'application/json',body:'{}'});else await route.continue();});
 page.on('request',r=>{if(r.url().endsWith('/api/auth/login')&&r.method()==='POST')logins++;});
 await page.goto('/');await page.getByRole('textbox',{name:'아이디',exact:true}).fill('admin');await page.getByLabel(/^비밀번호/).fill(process.env.APP_ADMIN_PASSWORD!);
 await page.getByRole('button',{name:'로그인',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('휴면 해제');await expect(page.getByRole('button',{name:'로그인 중…',exact:true})).toBeDisabled();
 await expect(page.getByRole('heading',{name:'업무 현황',exact:true})).toBeVisible({timeout:15000});expect(logins).toBe(1);expect(tokens).toBe(4);
});
