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
 for i in range(7):
  page.select_option('#scenario',str(i));seek(100000);assert page.locator('#status').inner_text()=='FIN DE TRACE';page.locator('#prev').click();page.locator('#minus').click();page.locator('#fit').click();assert page.locator('#status').inner_text()=='REJEU'
 page.select_option('#scenario','6');seek(120);assert page.locator('[data-edge="1"]').get_attribute('data-pending')=='120'
 for i in range(4): page.locator('#minus').click()
 assert page.locator('#graph').get_attribute('data-lod')=='overview'
 assert page.locator('.token[data-kind="group"]').count()==1
 assert page.locator('.token[data-kind="group"]').get_attribute('data-count')=='120'
 page.locator('.token[data-kind="group"]').click();assert page.locator('#inspect [data-group-item]').count()==15
 page.locator('#group-next').click();assert page.locator('#inspect [data-group-item]').first.get_attribute('data-group-item')=='16'
 page.locator('#inspect [data-group-item]').first.click();assert 'Élément #16' in page.locator('#inspect').inner_text()
 page.locator('#clearfocus').click();page.locator('#fit').click();seek(510)
 page.locator('.node[data-kind="map"]').first.click();assert page.locator('.node[data-direction="upstream"]').count()>0;assert page.locator('.node[data-direction="downstream"]').count()>0
 assert page.locator('.node[opacity="0.35"]').count()>0
 page.screenshot(path=str(root.parent/'flowrenderer-dependances-v0.5.1.png'),full_page=True)
 page.locator('#clearfocus').click();seek(420)
 page.locator('#fit').click();page.locator('#minus').click();page.locator('#minus').click()
 page.screenshot(path=str(root.parent/'flowrenderer-global-v0.5.1.png'),full_page=True)
 page.select_option('#scenario','2');seek(6)
 for i in range(3):page.locator('#plus').click()
 assert page.locator('#graph').get_attribute('data-lod')=='detail'
 assert page.locator('[data-queue="3:0"]').count()==1
 page.locator('#next').click();assert page.locator('#eventstrip .event-token').count()==3
 page.wait_for_timeout(450)
 page.locator('#eventstrip .event-token').last.click();assert page.locator('#inspect [data-parent]').count()==2
 page.screenshot(path=str(root.parent/'flowrenderer-detail-v0.5.1.png'),full_page=True)
 assert not errors,errors
 print('OK Chromium: 7 scénarios, LOD, 120 jetons, pagination, dépendances, join et navigation',flush=True)
 b.close()
