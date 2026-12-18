import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests', fullyParallel:false, workers:1, reporter:'list',
  use:{baseURL:'http://127.0.0.1:5177',viewport:{width:1440,height:1050},screenshot:'only-on-failure'},
  webServer:{command:'npm run dev',url:'http://127.0.0.1:5177',reuseExistingServer:true},
});
