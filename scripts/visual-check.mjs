export default async function check(page) {
  page.setDefaultTimeout(180000);
  await page.waitForSelector("html[data-search-ready]");
  const info = [];
  const measure = async (width, name) => {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    info.push(
      await page.evaluate(() => ({
        width: innerWidth,
        heading: document.querySelector("h1")?.innerText,
        overflow: [
          ...document.querySelectorAll(
            "header a,header button,main h1,main a,main button",
          ),
        ]
          .filter((e) => e.getBoundingClientRect().right > innerWidth + 2)
          .map((e) => e.innerText),
      })),
    );
    await page.screenshot({
      path: `${process.env.TEMP}/opencode/em-${name}.png`,
    });
  };
  await measure(1440, "desktop");
  await measure(390, "mobile");
  await page.getByRole("button", { name: /Find a tool/ }).click();
  await page.getByPlaceholder("Search pages and tools").fill("PT100");
  await page.getByRole("button", { name: "PT100 / PT1000" }).click();
  await page.locator("output").waitFor({ timeout: 180000 });
  await page
    .getByText(/138.5055/)
    .first()
    .waitFor();
  await measure(390, "rtd");
  await page.getByRole("button",{name:"Save on device"}).click();
  await page.reload();
  await page.getByRole('button',{name:'Remove'}).first().waitFor();
  for(const name of ["electrical","maintenance","operations"]){
    await page.goto(new URL('/'+name,page.url()).href);
    await page.locator("main h1").first().waitFor();
    await measure(1366,name);
  }
  return info;
}
