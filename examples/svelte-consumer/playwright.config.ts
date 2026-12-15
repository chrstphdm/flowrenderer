import {defineConfig} from "@playwright/test";
declare const process: {env: Record<string,string|undefined>};

export default defineConfig({
  testDir:"./browser",
  use:{
    baseURL:"http://127.0.0.1:4173",
    browserName:"chromium",
    ...(process.env.FLOWRENDERER_CHROME?{channel:"chrome"}:{}),
    reducedMotion:"reduce"
  },
  webServer:{
    command:"npm run dev -- --host 127.0.0.1 --port 4173 --strictPort",
    url:"http://127.0.0.1:4173",
    reuseExistingServer:false
  }
});
