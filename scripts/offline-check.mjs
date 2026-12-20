export default async function check(page) {
  await page.waitForSelector('html[data-search-ready]');
  const timing=await page.evaluate(()=>{
    const navigation=performance.getEntriesByType('navigation')[0];
    return {ttfb:Math.round(navigation.responseStart),dom:Math.round(navigation.domContentLoadedEventEnd),
      fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime)};
  });
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await page.goto(new URL('/workbench#rtd',page.url()).href);
  await page.locator('output').filter({hasText:'138.5055'}).waitFor();
  await page.waitForLoadState('networkidle');
  await page.context().setOffline(true);
  try{
    await page.reload();
    const output=page.locator('output');
    await output.filter({hasText:'138.5055'}).waitFor();
    await page.getByRole('spinbutton').fill('0');
    await output.filter({hasText:'PT100 Ω: 100'}).waitFor();
    return {timing,offline:await output.textContent()};
  }finally{await page.context().setOffline(false)}
}
