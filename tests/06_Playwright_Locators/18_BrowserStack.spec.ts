import{test, expect} from '@playwright/test';

test("Automate BrowserStack", async({page}) => { 
    await page.goto("https://bstackdemo.com/signin");

    await test.step('Step 2: Login using demouser and password', async () => {
    await page.locator("//div[@id='username']").click();
    await page.getByText('demouser', { exact: true }).click(); //exact: true text matching ko strict banata hai,
    await page.getByText("select Password").click();
    await page.getByText('testingisfun99', { exact: true }).click();
    await page.getByRole('button', { name: 'Log In' }).click(); //name is a keyword
    await page.waitForTimeout(1000);
    });

 await test.step('Step 3: Add to cart-iphone12', async () => {
    await page.locator('[id="1"]').getByText('Add to cart').click();
    await page.waitForTimeout(1000);
 });

  await test.step('Step 4: Checkout', async () => {
    await page.getByText('checkout').click();

  });

   await test.step('Step 5: Fill Shipping Details and Submit', async () => {
   await page.getByRole('textbox', {name : 'First Name'}).fill('Priya');
   await page.getByRole('textbox', {name : 'Last Name'}).fill('Kanojia');
   await page.getByRole('textbox', {name : 'Address'}).fill('Mumbai');
   await page.getByRole('textbox', {name : 'State/Province'}).fill('Maharashtra');
   await page.getByRole('textbox', {name : 'Postal Code'}).fill('421503');
   await page.getByRole('button',{name:'SUBMIT'}).click();
});

   await test.step('step 6 : Verify the Your Order with Summary',async()=>{
   await expect(page.getByText('Your Order has been successfully placed.', {exact:true})).toBeVisible();
   const OrderSummary = page.getByRole('heading',{ name: 'iPhone 12' });
   await expect(OrderSummary).toBeVisible();

     
    
    
    });

});

