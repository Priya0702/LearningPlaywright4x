import{ test, expect, Locator} from '@playwright/test';
test('student login', async({page})=>{

await page.goto("https://app.thetestingacademy.com/playwright/multiple_element_filter");
let EmailAddress : Locator = page.locator("#email");
await EmailAddress.fill("priyakannoujiya07@gmail.com");

let password : Locator = page.locator("#password");
await password.fill("123");

let Loginbutton : Locator = page.locator('button[type="submit"]');
await Loginbutton.click();

let checkbox : Locator = page.locator('input[type="checkbox"]');
await checkbox.click();

await page.waitForTimeout(3000);



})


