import {test,expect} from "@playwright/test";
test("installed Svelte view follows external cursor and preserves console prefix",async({page})=>{
 const errors:string[]=[];page.on("pageerror",e=>errors.push(String(e)));
 await page.goto("/");await page.getByLabel("Detail",{exact:true}).selectOption("detail");
 await expect(page.locator(".svelte-flow__node")).toHaveCount(3);
 await expect(page.locator(".svelte-flow__edge")).toHaveCount(2);
 await expect(page.getByTestId("console")).toHaveText("");
 const first=await page.locator(".svelte-flow__node").first().getAttribute("style");
 await page.getByRole("button",{name:"Next",exact:true}).click();
 await expect(page.getByTestId("console")).toHaveText("start");
 await page.getByRole("button",{name:"Next",exact:true}).click();
 await expect(page.getByTestId("cursor")).toHaveText("2/9");
 await expect(page.locator(".svelte-flow__edge").first()).toHaveAttribute("aria-label","Channel 0, 1 pending, open");
 await expect(page.getByText("Open · 1",{exact:true})).toBeVisible();
 const chip=page.locator("[data-channel-id=\"0\"] [data-token-key=\"0:0\"]");
 await expect(chip).toBeVisible();await expect(chip).toHaveAttribute("data-kind","number");
 await chip.click();await expect(page.getByTestId("selection")).toHaveText("Item 0 · 0:0 · 7");
 await expect(page.locator(".svelte-flow__node").first()).toHaveAttribute("style",first!);
 await page.getByRole("button",{name:"Next",exact:true}).click();
 await expect(chip).toHaveCount(0);
 await expect(page.locator(".svelte-flow__node [data-token-key=\"0:0\"]")).toBeVisible();
 for(let i=0;i<3;i++)await page.getByRole("button",{name:"Next",exact:true}).click();
 await expect(page.getByTestId("console")).toHaveText("start\nvalue: 7\nobserved");
 await page.getByRole("button",{name:"Reset",exact:true}).click();
 await expect(page.locator("[data-token-key]")).toHaveCount(0);
 await expect(page.getByTestId("console")).toHaveText("");
 await page.getByText("Workflow details").click();
 await page.getByRole("button",{name:"of · line 2",exact:true}).click();
 await expect(page.getByTestId("selection")).toHaveText("Operator 0");
 expect(errors).toEqual([]);
});

test("imported values are bounded, escaped and kept as separate fork occurrences",async({page})=>{
 const errors:string[]=[];page.on("pageerror",e=>errors.push(String(e)));
 await page.goto("/");await page.getByLabel("Detail",{exact:true}).selectOption("detail");
 const values=[{path:"/tmp/read.fastq"},"<img src=x onerror=alert(1)>",[1,2],{map:[["a",7]]},true,null];
 const trace={schemaVersion:2,truncated:false,graph:{nodes:[{id:0,kind:"of",line:1,column:1},{id:1,kind:"view",line:2,column:1},{id:2,kind:"view",line:3,column:1}],edges:[{id:0,from:0,to:1,port:0,output:0,name:null},{id:1,from:0,to:2,port:0,output:0,name:null}]},events:values.map((data,item)=>({step:item,type:"emit",node:0,output:0,item,parents:[],value:{text:JSON.stringify(data),data}}))};
 await page.locator('input[type="file"]').setInputFiles({name:"fork.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({trace,stdout:[],viewLines:[]}))});
 await expect(page.getByTestId("cursor")).toHaveText("0/6");
 for(let i=0;i<6;i++)await page.getByRole("button",{name:"Next",exact:true}).click();
 await expect(page.locator("[data-channel-id=\"0\"] [data-token-key]")).toHaveCount(3);
 await expect(page.locator("[data-channel-id=\"1\"] [data-token-key]")).toHaveCount(3);
 await expect(page.locator("[data-channel-id=\"0\"]")).toContainText("+3 more");
 await expect(page.locator("[data-channel-id=\"0\"] [data-token-key=\"0:0\"]")).toHaveAttribute("data-kind","file");
 await expect(page.locator("[data-channel-id=\"1\"] [data-token-key=\"0:1\"]")).toHaveAttribute("data-kind","file");
 await expect(page.locator("[data-channel-id=\"0\"] [data-token-key=\"2:0\"]")).toHaveAttribute("data-kind","array");
 await expect(page.locator("[data-channel-id] img")).toHaveCount(0);
 await expect(page.locator("[data-channel-id=\"0\"] [data-token-key=\"1:0\"]")).toHaveAttribute("title",/onerror=alert/);
 await page.getByRole("button",{name:"Reset",exact:true}).click();
 await expect(page.locator("[data-channel-id] [data-token-key]")).toHaveCount(0);
 expect(errors).toEqual([]);
});

test("recorded motion follows explicit forward steps, not rewind, scrub or reduced motion",async({page})=>{
 await page.emulateMedia({reducedMotion:"no-preference"});await page.goto("/");await page.getByLabel("Detail",{exact:true}).selectOption("detail");
 await expect(page.locator(".svelte-flow__node")).toHaveCount(3);
 const next=page.getByRole("button",{name:"Next",exact:true});
 await next.click();await expect(page.locator("[data-motion-direction]")).toHaveCount(0);
 await next.click();await expect(page.locator('[data-motion-direction="emit"][data-motion-item="0"]')).toHaveCount(1);
 await expect(page.locator('[data-motion-direction="emit"] animateMotion')).toHaveAttribute("keyPoints","0;0.5");
 await next.click();await expect(page.locator('[data-motion-direction="deliver"][data-motion-item="0"]')).toHaveCount(1);
 await expect(page.locator('[data-motion-direction="deliver"] animateMotion')).toHaveAttribute("keyPoints","0.5;1");
 await next.click();await expect(page.locator('[data-event-kind="derive"]')).toContainText("#0");
 await expect(page.locator('[data-event-kind="derive"]')).toContainText("no longer waiting");
 await page.getByRole("button",{name:"Previous",exact:true}).click();
 await expect(page.locator("[data-motion-direction]")).toHaveCount(0);
 await page.locator('input[type="range"]').evaluate((el:HTMLInputElement)=>{el.value="4";el.dispatchEvent(new Event("input",{bubbles:true}));});
 await expect(page.getByTestId("cursor")).toHaveText("4/9");await expect(page.locator("[data-motion-direction]")).toHaveCount(0);
 await page.getByRole("button",{name:"Reset",exact:true}).click();
 await page.emulateMedia({reducedMotion:"reduce"});await next.click();await next.click();
 await expect(page.locator("[data-motion-direction]")).toHaveCount(0);await expect(page.locator("[data-node-motion]")).toHaveCount(0);
 await expect(page.locator('[data-channel-id="0"] [data-token-key="0:0"]')).toBeVisible();
 await expect(page.getByTestId("console")).toHaveText("start");
 await page.emulateMedia({reducedMotion:"no-preference"});await page.getByLabel("Motion").selectOption({label:"Off"});await next.click();await expect(page.locator("[data-motion-direction]")).toHaveCount(0);
});

test("semantic zoom follows the actual viewport and preserves counts and cursor",async({page})=>{
 const errors:string[]=[];page.on("pageerror",e=>errors.push(String(e)));
 await page.goto("/");
 const vals=[7,7,9,{path:"/tmp/a.fastq"},"sample",[1,2],{map:[["a",7]]},true,null];
 const trace={schemaVersion:2,truncated:false,graph:{nodes:[{id:0,kind:"of",line:1,column:1},{id:1,kind:"view",line:2,column:1}],edges:[{id:0,from:0,to:1,port:0,output:0,name:null}]},events:vals.map((data,item)=>({step:item,type:"emit",node:0,output:0,item,parents:[],value:{text:JSON.stringify(data),data}}))};
 await page.locator('input[type="file"]').setInputFiles({name:"mixed.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({trace,stdout:[],viewLines:[]}))});
 await expect(page.getByTestId("cursor")).toHaveText("0/9");
 for(let i=0;i<9;i++)await page.getByRole("button",{name:"Next",exact:true}).click();
 const view=page.locator("[data-flow-detail]"),channel=page.locator('[data-channel-id="0"]'),mode=page.getByLabel("Detail",{exact:true});
 await expect(channel).toContainText("Open · 9");
 await mode.selectOption("grouped");await expect(view).toHaveAttribute("data-flow-detail","grouped");
 await expect(channel.locator('[data-group-kind="number"]')).toHaveAttribute("data-group-count","3");
 await expect(channel.locator("[data-group-overflow]")).toHaveAttribute("data-group-overflow","4");
 await expect(channel.locator("[data-token-key]")).toHaveCount(0);
 await mode.selectOption("overview");await expect(channel.locator("[data-group-kind]")).toHaveCount(0);
 await mode.selectOption("detail");await expect(channel.locator("[data-token-key]")).toHaveCount(3);
 await expect(channel.locator('[data-token-key="0:0"]')).toBeVisible();
 await mode.selectOption("auto");
 const out=page.getByRole("button",{name:/zoom out/i}),inside=page.getByRole("button",{name:/zoom in/i});
 for(let i=0;i<16;i++){if(await view.getAttribute("data-flow-detail")==="overview")break;await out.click();}
 await expect(view).toHaveAttribute("data-flow-detail","overview");await expect(channel.locator("[data-token-key]")).toHaveCount(0);await expect(channel).toContainText("Open · 9");
 for(let i=0;i<16;i++){if(await view.getAttribute("data-flow-detail")==="grouped")break;await inside.click();}
 await expect(view).toHaveAttribute("data-flow-detail","grouped");await expect(channel.locator('[data-group-kind="number"]')).toHaveAttribute("data-group-count","3");
 for(let i=0;i<16;i++){if(await view.getAttribute("data-flow-detail")==="detail")break;await inside.click();}
 await expect(view).toHaveAttribute("data-flow-detail","detail");
 await expect(page.getByTestId("cursor")).toHaveText("9/9");await expect(page.getByTestId("console")).toHaveText("");
 await expect(channel.locator("[data-token-key]")).toHaveCount(3);
 await page.getByRole("button",{name:"Reset",exact:true}).click();
 await expect(channel).toContainText("Open · 0");await expect(channel.locator("[data-token-key]")).toHaveCount(0);
 expect(errors).toEqual([]);
});
