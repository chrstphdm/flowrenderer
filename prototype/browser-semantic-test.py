from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
html=root.parent/'flowrenderer-demo-v0.5.1.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1500,'height':1000},device_scale_factor=1)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html.read_text());page.wait_for_selector('.node')
 def seek(n):page.locator('#seek').evaluate('(el,n)=>{el.value=n;el.dispatchEvent(new Event("input"))}',n)
 def load(i):page.select_option('#scenario',str(i))
 for i in range(16):
  load(i);seek(100000);assert page.locator('#status').inner_text()=='FIN DE TRACE',(i,page.locator('#status').inner_text())
 load(0);seek(100000);badge=page.locator('[data-rejection="2"]');assert '2 ÉCARTÉS' in badge.text_content();assert 'pas un channel' in badge.text_content();badge.click();assert 'Historique des rejets' in page.locator('#inspect').inner_text();assert page.locator('#inspect [data-group-item]').count()==2
 page.screenshot(path=str(root.parent/'flowrenderer-filter-v0.5.1.png'),full_page=False)
 load(7);seek(100000);assert '6 ÉCARTÉS' in page.locator('[data-rejection="2"]').text_content();assert page.locator('#console').inner_text()=='1\nx\n[0]\n[k:1]\ntrue'
 for i in range(4): page.locator('#minus').click()
 assert page.locator('[data-rejection="2"]').count()==1
 load(9);seek(100000);assert page.locator('#console').inner_text()=='n=1 next=2\nn=2 next=3\nn=3 next=4'
 load(5);step=page.evaluate('FlowFixtures[5].trace.events.filter(e=>e.type==="emit"&&e.node===2)[1].step+1');seek(step-1);page.locator('#next').click();assert 'Parent historique' in page.locator('#eventstrip').inner_text()
 load(12);step=page.evaluate('FlowFixtures[12].trace.events.find(e=>e.type==="emit"&&e.node===3).step+1');seek(step);assert 'Conservé' in page.locator('#eventstrip').inner_text();page.screenshot(path=str(root.parent/'flowrenderer-combine-v0.5.1.png'),full_page=False)
 assert not errors,errors
 print('OK Chromium: 16 scénarios, rejets persistants aux LOD, inspection, console view exacte, parent historique, rétention combine',flush=True)
 b.close()
