import{ test, expect, Locator} from '@playwright/test'
test('Login katalon website', async ({page})=>{

    await page.goto("https://katalon-demo-cura.herokuapp.com/");
    let MakeAppoinment : Locator = page.locator("#btn-make-appointment");

    await MakeAppoinment.click();
    //await page.waitForTimeout(3000);

    let username : Locator = page.locator("#txt-username");
    await username.fill("John Doe");

    let password : Locator = page.locator("#txt-password");
    await password.fill("ThisIsNotAPassword");

    let login : Locator = page.locator("#btn-login");
    await login.click();
    //await page.waitForTimeout(3000);

    const MakeAppoinmentHeader : Locator = page.locator("h2");
    await expect(MakeAppoinmentHeader).toHaveText("Make Appointment");
});