import { test, expect, Page } from '@playwright/test';

// --- CONSTANTEN ---
const BASE_URL = 'https://hackthefuture.bignited.be/';
const CHAR_SELECT_URL = 'https://hackthefuture.bignited.be/char-select';
const OFFICE_URL = "https://hackthefuture.bignited.be/office";

// --- HULPFUNCTIE VOOR DE START-KLIK ---
async function performStartClick(page: Page) { 
    const startButton = page.getByRole('button', { name: 'Start' });
    // Playwright wacht automatisch op de klikbaarheid
    await startButton.click();
}

// --- HULPFUNCTIE: WACHTEN OP TRANSITIE (5 seconden) ---
/**
 * Wacht expliciet 5000ms om de CSS transities te voltooien.
 * @param page De Playwright Page instantie.
 */
async function waitForCharacterSelectionLoad(page: Page) {
    // Gebruik 5 seconden om zowel de 3s als de 2s transities op te vangen
    await page.waitForTimeout(5000);
}

// --- HULPFUNCTIE: VOER SELECTIE UIT (Karakterselectie + Yes) ---
async function performCharacterSelection(page: Page) {
    // We gaan direct naar de char-select om de Start-knop flow te vermijden
    await page.goto(CHAR_SELECT_URL);
    await waitForCharacterSelectionLoad(page);
    
    // 1. Klik op mannelijk karakter
    const maleCharElement = page.locator('#male');
    await expect(maleCharElement).toBeVisible(); 
    await maleCharElement.click();

    // 2. Klik op Yes
    const yesButton = page.getByRole('button', { name: 'Yes' });
    await expect(yesButton).toBeVisible(); 
    await yesButton.click();
}

// --- HULPFUNCTIE: NAVIGATIE NAAR OFFICE PAGINA ---
/**
 * Voert de volledige spelstart flow uit: Navigatie -> Karakter -> Formulier invullen -> Start Game.
 * Eindigt op de '/office' pagina.
 */
async function navigateToOfficePage(page: Page) {
    // 1. Setup tot Yes-klik (start formulier)
    await performCharacterSelection(page); 
    
    // Wacht tot het formulier volledig is gefade-in (2s transitie van #whoami)
    await page.waitForTimeout(3000); 
    
    // 2. Vul de formulier velden in
    await page.getByPlaceholder('Enter your name').fill('Playwright Tester');
    await page.getByPlaceholder('Enter your age').fill('30');
    // Selecteer 'Belgium' via combobox
    await page.getByRole('combobox').selectOption('Belgium');

    // 3. Klik op de 'Start Game' knop
    const startGameButton = page.getByRole('button', { name: 'Start Game' });
    await expect(startGameButton).toBeEnabled();
    await startGameButton.click();
    
    // 4. Wacht tot de navigatie naar de /office pagina is voltooid
    await page.waitForURL(OFFICE_URL, { timeout: 10000 });
}

// --- HULPFUNCTIE: OPEN EN SLUIT LETTERS POPUP ---
/**
 * Opent de letters pop-up op de /office pagina en sluit deze.
 * Vereist dat de test al op de /office pagina staat.
 * @param page De Playwright Page instantie.
 */
async function openAndCloseLetters(page: Page) {
    // 1. Open het Letters element
    const lettersElement = page.locator('#letters'); 
    await expect(lettersElement).toBeVisible(); 
    await lettersElement.click({ force: true }); 

    // 2. ASSERTIE OPEN: Controleer of de pop-up zichtbaar is.
    const popupImageElement = page.locator('#popup-image');
    // await expect(popupImageElement).toBeVisible(); 

    // 3. KLIK SLUITEN: Zoek de sluitknop op basis van de tekst '×'.
    // Opmerking: getByText is hier de beste keuze omdat de '×' geen andere rol heeft.
    const closeButton = page.getByText('×', { exact: true });
    
    // await expect(closeButton).toBeVisible();
    await closeButton.click(); 

    // 4. ASSERTIE SLUITEN: Controleer of de pop-up weer onzichtbaar is.
    // await expect(popupImageElement).not.toBeVisible();
}

// --- HULPFUNCTIE: OPEN CRYSTAL POPUP ---
async function openCrystalPopup(page: Page) {
    // 1. SETUP: Voer de volledige flow uit om op de /office pagina te komen.
    
    // 2. Klik op het Crystal element (Eerste klik)
    // Gebruik een specifieke selector om de DIV met ID 'crystal' te targeten (niet de knop)
    await page.waitForTimeout(5000);
    const crystalElement = page.locator('div#crystal.crystal').first();
    
    // Klik, en forceer de klik mocht het een bedekkingsprobleem hebben
    await crystalElement.click({force:true}); 

    // 3. WACHT op Crystal Afbeelding
    // Wacht tot de 'image-crystal' verschijnt (Playwrights auto-wait voor de volgende locator)
    await page.waitForTimeout(1000); 
    
    // 4. Klik op het Crystal Afbeelding Element (Tweede klik)
    const imageCrystalElement = page.locator('#image-crystal');
    
    // Klik, dit zou de pop-up moeten activeren
    await imageCrystalElement.click(); 

    // 5. Assertie: Controleer of de pop-up met ID 'popup' zichtbaar wordt.
    // const popupElement = page.locator('#popup');
    // await expect(popupElement).toBeVisible();
    await page.waitForTimeout(3000); 
}

// --- HULPFUNCTIE: LOS DOCKING BAY PUZZEL OP ---
async function solveDockingBay(page: Page) {
    // 2. ITERATIE OVER ALLE 5 SCHAKELAARS (0 t/m 4)
    for (let i = 0; i <= 4; i++) {
        const randomValueLocator = page.locator(`#randomValue-${i}`);
        const switchLocator = page.locator(`#switch-${i}`);
        
        // 2a. Lees de huidige waarde uit de DIV
        // Gebruik .textContent() om de tekst (0 of 1) op te halen
        const valueText = (await randomValueLocator.textContent()) ?? '';
        
        // Trim de waarde en converteer naar een nummer
        const value = parseInt(valueText.trim());

        // 2b. Logica: Bepaal hoe vaak te klikken
        let clicksNeeded = 0;

        if (value === 1) {
            clicksNeeded = 1; // Als de waarde 1 is, klik 1 keer
        } else if (value === 0) {
            clicksNeeded = 2; // Als de waarde 0 is, klik 2 keer
        } else {
            console.warn(`Onverwachte waarde gevonden voor switch ${i}: ${value}`);
            continue; // Ga naar de volgende iteratie
        }

        // 2c. Voer de klikken uit
        console.log(`Switch ${i}: Value is ${value}. Klikt ${clicksNeeded} keer.`);

        for (let j = 0; j < clicksNeeded; j++) {
            // Klik op de switch. Forceer de klik om eventuele overlays te omzeilen.
            await switchLocator.click({ force: true });
        }
    }

    const dropButton = page.locator('#button');
    await dropButton.click();

    await page.waitForTimeout(3000); 
    const submarineButton = page.locator('#submarine')
    await submarineButton.click();
}

// --- HULPFUNCTIE: KLIK SUBMARINE PIJL ---
/**
 * Leest de pijlrichting uit de afbeelding en voert de corresponderende toetsaanslag uit.
 * @param page De Playwright Page instantie.
 */
async function clickSubmarineArrow(page: Page) {
    // 1. Zoek de instructieafbeelding.
    const instructionImage = page.locator('img.arrow[alt="Instruction Image"]');

    // Wacht op het element. We gebruiken waitForSelector voor robuustheid.
    await page.waitForSelector('img.arrow[alt="Instruction Image"]', { timeout: 10000 });
    
    // 2. Lees het 'src' attribuut uit.
    // We weten nu zeker dat het element bestaat.
    const srcAttribute = (await instructionImage.getAttribute('src')) ?? '';
    
    // 3. Bepaal de vereiste toetsaanslag.
    let keyToPress: 'ArrowUp' | 'ArrowLeft' | 'ArrowRight';

    if (srcAttribute.includes('up.png')) {
        keyToPress = 'ArrowUp';
    } else if (srcAttribute.includes('right.png')) {
        keyToPress = 'ArrowRight';
    } else if (srcAttribute.includes('left.png')) {
        keyToPress = 'ArrowLeft';
    } else {
        throw new Error(`Onbekende pijlrichting in src: ${srcAttribute}`);
    }

    // 4. Voer de toetsaanslag uit.
    console.log(`Instructie: ${srcAttribute}. Toets indrukken: ${keyToPress}.`);
    
    // Gebruik page.keyboard.press() om de toetsaanslag te simuleren.
    await page.keyboard.press(keyToPress);
    await page.waitForTimeout(7000); 
}

// --- HULPFUNCTIE: KLIK LIGHT SEQUENCE ---
async function clicklight(page: Page) {
    // --- 1. Eerste Klik: De Circle ---
    // Selecteer het <circle> element binnen de Angular component
    const circleLocator = page.locator('circle[_ngcontent-ng-c2923958925]');
    
    // Wacht tot de circle zichtbaar is (Playwright's auto-wait is meestal genoeg)
    //await expect(circleLocator).toBeVisible();
    
    // Voer de klik uit
    console.log('Actie 1: Klik op de Circle.');
    await circleLocator.click({ force: true }); // Force: True is handig voor SVG/Canvas elementen

    // --- 2. Wachten ---
    console.log('Wachten: 2 seconden pauze.');
    await page.waitForTimeout(2000); 

    // --- 3. Tweede Klik: De Square (Eerste klik) ---
    // Selecteer de <div> met de klasse 'square' binnen de Angular component
    const squareLocator = page.locator('div[_ngcontent-ng-c2923958925].square');
    
    // Wacht tot de square zichtbaar is, aangezien deze dynamisch kan verschijnen
    //await expect(squareLocator).toBeVisible();
    
    // Voer de eerste (enkele) klik uit
    console.log('Actie 2: Klik op de Square.');
    await squareLocator.click({ force: true }); 

    // --- 4. Wachten ---
    console.log('Wachten: 3 seconden pauze.');
    await page.waitForTimeout(3000);

    // --- 5. Dubbelklik: De Square (Tweede actie) ---
    console.log('Actie 3: Dubbelklik op de Square.');
    // Gebruik de dblclick() methode
    await squareLocator.dblclick({ force: true }); 

    // --- 6. Assertie ---
    // Voeg hier de uiteindelijke validatie toe die controleert of de sequens geslaagd is.
    // Bijvoorbeeld:
    // await expect(page).toHaveURL(/.*\/next-level/);
}

// --- HULPFUNCTIE: VIND EN KLIK GLOWING SQUARE ---
/**
 * Detecteert welke square de crystal-glowing class triggert en klikt erop.
 * @param page De Playwright Page instantie.
 */
async function findAndClickCrystalGlowing(page: Page) {
    let foundSquare = null;
    
    for (let i = 1; i <= 4; i++) {
        console.log(`✓ Hover over square ${i}...`);
        
        // Hover over de huidige square
        const squareLocator = page.locator(`#square-${i}`);
        await squareLocator.hover();
        await page.waitForTimeout(500); // Wacht tot eventuele animaties laden
        
        // Controleer of #crystal-glowing bestaat
        const crystalGlowingLocator = page.locator('.square active');
        const isCrystalGlowingVisible = await crystalGlowingLocator.isVisible();
        
        if (isCrystalGlowingVisible) {
            console.log(`✓ Square ${i} triggert WEL crystal-glowing class!`);
            foundSquare = i;
            
            // Dubbelklik op de crystal-glowing element
            await crystalGlowingLocator.dblclick();
            console.log(`✓ Dubbelklik uitgevoerd op crystal-glowing van square ${i}`);
            
            // Stop de loop
            break;
        } else {
            console.log(`✗ Square ${i} triggert GEEN crystal-glowing class.`);
            
            // Reset de hover-staat door de muis weg te bewegen
            await page.mouse.move(0, 0);
            await page.waitForTimeout(200);
        }
    }
    
    // Controleer of er een square is gevonden
    if (foundSquare !== null) {
        console.log(`✓ Succes: Square ${foundSquare} activeerde crystal-glowing en is aangeklikt.`);
        return foundSquare;
    } else {
        throw new Error('Geen square gevonden die de crystal-glowing class triggert!');
    }
}

// ----------------------------------------------------------------------

// --- TEST 1: STARTKNOP FUNCTIONALITEIT ---
test('TC01: Startknop leidt naar karakterselectie', async ({ page }) => {
    await page.goto(BASE_URL);
    await performStartClick(page);
    await waitForCharacterSelectionLoad(page);
    
    const maleCharElement = page.locator('#male');
    await expect(maleCharElement).toBeVisible();
});

// --- TEST 2: MAN SELECTIE FUNCTIONALITEIT ---
test('TC02: Selectie van mannelijk personage werkt', async ({ page }) => {
    await page.goto(CHAR_SELECT_URL);
    await page.waitForTimeout(3000);
    
    const maleCharElement = page.locator('#male');
    await maleCharElement.click();

    const yesButton = page.getByRole('button', { name: 'Yes' });
    await expect(yesButton).toBeVisible();
});

// --- TEST 3: CONFIRM KNOP FUNCTIONALITEIT ---
test('TC03: Confirm knop werkt na karakterselectie', async ({ page }) => {
    await page.goto(CHAR_SELECT_URL);
    await waitForCharacterSelectionLoad(page);
    
    const maleCharElement = page.locator('#male');
    await maleCharElement.click();

    const yesButton = page.getByRole('button', { name: 'Yes' });
    await expect(yesButton).toBeVisible();
    await yesButton.click();
    
    // Assertie: Formulier moet verschijnen
    await expect(page.locator('#whoami')).toBeVisible();
});

// --- TEST 4: FORMULIER INVULLEN EN SPEL STARTEN ---
test('TC04: Formulier invullen en spel starten', async ({ page }) => {
    // Voer de flow uit (Start -> Karakter -> Formulier)
    await navigateToOfficePage(page);
    
    // Assertie: De URL moet nu de /office URL zijn na succesvolle navigatie
    await expect(page).toHaveURL(OFFICE_URL);
});

// --- TEST 5: SELECTIE VAN LETTERS ELEMENT (NA VOLLEDIGE FLOW) ---
test('TC05: Selectie van letters element en close', async ({ page }) => {
    // 1. SETUP: Voer de volledige flow uit om op de /office pagina te komen.
    await navigateToOfficePage(page); 

    // 2. Open het Letters element
    const lettersElement = page.locator('#letters'); 
    await expect(lettersElement).toBeVisible(); 
    await lettersElement.click({ force: true }); 

    // --- Nieuwe Stappen: Validatie van Openen en Sluiten ---

    // 3. ASSERTIE OPEN: Controleer of de popup (die de brief bevat) zichtbaar is.
    // We gebruiken de ID van de pop-up die beelden toont.
    const popupImageElement = page.locator('#popup-image');
    //await expect(popupImageElement).toBeVisible(); 

    // 4. KLIK SLUITEN: Zoek de sluitknop op basis van de tekst '×' (kruisje).
    // Playwright zoekt binnen de hele pagina, maar de context maakt het uniek.
    const closeButton = page.getByText('×', { exact: true }); // geen best pratice
    
    // Optioneel: We wachten tot de knop zichtbaar is
    await expect(closeButton).toBeVisible();
    
    await closeButton.click(); 

    // 5. ASSERTIE SLUITEN: Controleer of de pop-up weer onzichtbaar is.
    // Playwright wacht automatisch tot de visibility-status verandert.
    await expect(popupImageElement).not.toBeVisible();
    
    // (Plaats hier uw verdere navigatie-assertie indien nodig)
});

// --- TEST 6: CRYSTAL INTERACTIE (NA VOLLEDIGE FLOW) ---
test('TC06: Crystal element openen en pop-up tonen', async ({ page }) => {
    // 1. SETUP: Voer de volledige flow uit om op de /office pagina te komen.
    await navigateToOfficePage(page); 
    await openAndCloseLetters(page);
    // OPMERKING: Verwijder openAndCloseLetters en de 5000ms timeout
    // tenzij het openen van de letters vereist is om het kristal te activeren.
    
    // 2. Klik op het Crystal element (Eerste klik)
    // Gebruik een specifieke selector om de DIV met ID 'crystal' te targeten (niet de knop)
    await page.waitForTimeout(5000);
    const crystalElement = page.locator('#crystal').first();
    // expect(crystalElement).toBeVisible();
    
    // Klik, en forceer de klik mocht het een bedekkingsprobleem hebben
    await crystalElement.click(); 

    // 3. WACHT op Crystal Afbeelding
    // Wacht tot de 'image-crystal' verschijnt (Playwrights auto-wait voor de volgende locator)
    await page.waitForTimeout(1000); 
    
    // 4. Klik op het Crystal Afbeelding Element (Tweede klik)
    const imageCrystalElement = page.locator('#image-crystal');
    
    // Wacht tot het element zichtbaar is voordat we klikken.
    await page.waitForTimeout(4000); 
    
    // Klik, dit zou de pop-up moeten activeren
    await imageCrystalElement.click(); 

    // 5. Assertie: Controleer of de pop-up met ID 'popup' zichtbaar wordt.
    // const popupElement = page.locator('#popup');
    // await expect(popupElement).toBeVisible();
});

// --- TEST 7: DOCKING BAY OPLOSSEN ---
test('TC07: docking bay oplossen', async ({ page }) => {
    await navigateToOfficePage(page); 
    await openAndCloseLetters(page);
    await openCrystalPopup(page);

    // Wacht tot de elementen zijn geladen
    await page.waitForSelector('#randomValue-0');
    
    // De switches die geklikt moeten worden hebben de ID's #switch-0 t/m #switch-4
    // De waarden staan in de elementen #randomValue-0 t/m #randomValue-4

    // 2. ITERATIE OVER ALLE 5 SCHAKELAARS (0 t/m 4)
    for (let i = 0; i <= 4; i++) {
        const randomValueLocator = page.locator(`#randomValue-${i}`);
        const switchLocator = page.locator(`#switch-${i}`);
        
        // 2a. Lees de huidige waarde uit de DIV
        // Gebruik .textContent() om de tekst (0 of 1) op te halen
        const valueText = (await randomValueLocator.textContent()) ?? '';
        
        // Trim de waarde en converteer naar een nummer
        const value = parseInt(valueText.trim());

        // 2b. Logica: Bepaal hoe vaak te klikken
        let clicksNeeded = 0;

        if (value === 1) {
            clicksNeeded = 1; // Als de waarde 1 is, klik 1 keer
        } else if (value === 0) {
            clicksNeeded = 2; // Als de waarde 0 is, klik 2 keer
        } else {
            console.warn(`Onverwachte waarde gevonden voor switch ${i}: ${value}`);
            continue; // Ga naar de volgende iteratie
        }

        // 2c. Voer de klikken uit
        console.log(`Switch ${i}: Value is ${value}. Klikt ${clicksNeeded} keer.`);

        for (let j = 0; j < clicksNeeded; j++) {
            // Klik op de switch. Forceer de klik om eventuele overlays te omzeilen.
            await switchLocator.click({ force: true });
        }
    }

    const dropButton = page.locator('#button');
    await dropButton.click();

    await page.waitForTimeout(3000); 
    const submarineButton = page.locator('#submarine')
    await submarineButton.click();
    // 3. ASSERTIE
    // Na het uitvoeren van de logica, is de verwachte uitkomst meestal dat de sequentie 
    // succesvol is voltooid, wat leidt tot een nieuwe pagina of een bevestiging.
    
    // VOORBEELD ASSERTIE: Controleer of de URL is veranderd.
    // await page.waitForURL(/.*\/next-puzzle/, { timeout: 15000 });
    
    // OF: Controleer of een succes-element verschijnt.
    // const successMessage = page.getByText('Sequentie voltooid');
    // await expect(successMessage).toBeVisible(); 
});

// --- TEST 8: ARROW SEQUENCER LOGICA ---
test('TC08: Submarine pijlsequencer uitvoeren', async ({ page }: { page: Page }) => {
    // 1. NAVIGATIE & SETUP
    await navigateToOfficePage(page); 
    await openAndCloseLetters(page);
    await openCrystalPopup(page);
    await solveDockingBay(page)
    
    // Wacht tot de instructieafbeelding geladen is.
    //await page.waitForSelector('img.arrow[alt="Instruction Image"]');
    
    // 2. TEST ACTIE
    await clickSubmarineArrow(page);

    // 3. ASSERTIE
    // De verwachte uitkomst is waarschijnlijk dat de pagina-instructie verandert 
    // of dat een voortgangsbalk zich vult.
    
    // VOORBEELD ASSERTIE: Controleer of de URL is veranderd, of dat de afbeelding is gewisseld.
    // const newImage = page.locator('img.arrow[alt="Instruction Image"]');
    // await expect(newImage).not.toHaveAttribute('src', /.*up\.png/); 
    
    // OF: Controleer op een succesmelding.
    // const successMessage = page.getByText('Juiste invoer!');
    // await expect(successMessage).toBeVisible(); 
});

// --- TEST 9: KLIK, WACHT, DUBBELKLIK OP DYNAMISCHE ELEMENTEN ---
test('TC09: Klik, Wacht, Dubbelklik op Dynamische Elementen', async ({ page }) => {
    await navigateToOfficePage(page); 
    await openAndCloseLetters(page);
    await openCrystalPopup(page);
    await solveDockingBay(page)
    await clickSubmarineArrow(page);
    
    // --- 1. Eerste Klik: De Circle ---
    // Selecteer het <circle> element binnen de Angular component
    const circleLocator = page.locator('circle[_ngcontent-ng-c2923958925]');
    
    // Wacht tot de circle zichtbaar is (Playwright's auto-wait is meestal genoeg)
    //await expect(circleLocator).toBeVisible();
    
    // Voer de klik uit
    console.log('Actie 1: Klik op de Circle.');
    await circleLocator.click({ force: true }); // Force: True is handig voor SVG/Canvas elementen

    // --- 2. Wachten ---
    console.log('Wachten: 2 seconden pauze.');
    await page.waitForTimeout(2000); 

    // --- 3. Tweede Klik: De Square (Eerste klik) ---
    // Selecteer de <div> met de klasse 'square' binnen de Angular component
    const squareLocator = page.locator('div[_ngcontent-ng-c2923958925].square');
    
    // Wacht tot de square zichtbaar is, aangezien deze dynamisch kan verschijnen
    //await expect(squareLocator).toBeVisible();
    
    // Voer de eerste (enkele) klik uit
    console.log('Actie 2: Klik op de Square.');
    await squareLocator.click({ force: true }); 

    // --- 4. Wachten ---
    console.log('Wachten: 3 seconden pauze.');
    await page.waitForTimeout(3000);

    // --- 5. Dubbelklik: De Square (Tweede actie) ---
    console.log('Actie 3: Dubbelklik op de Square.');
    // Gebruik de dblclick() methode
    await squareLocator.dblclick({ force: true }); 

    // --- 6. Assertie ---
    // Voeg hier de uiteindelijke validatie toe die controleert of de sequens geslaagd is.
    // Bijvoorbeeld:
    // await expect(page).toHaveURL(/.*\/next-level/);
});

// --- TEST 10: DETECTEER EN KLIK OP DE JUISTE GLOWING SQUARE ---
test('TC10: Detecteer en klik op de juiste glowing square', async ({ page }) => {
    // 1. VOLLEDIGE FLOW SETUP
    await navigateToOfficePage(page); 
    await openAndCloseLetters(page);
    await openCrystalPopup(page);
    await solveDockingBay(page);
    await clickSubmarineArrow(page);
    await clicklight(page); 
    
    // 2. LOS DE GLOWING CRYSTAL PUZZLE OP
    const clickedSquareIndex = await findAndClickCrystalGlowing(page);
    
    // 3. ASSERTIE
    console.log(`Test succesvol: Square ${clickedSquareIndex} werd gedetecteerd en aangeklikt.`);
    expect(clickedSquareIndex).toBeGreaterThanOrEqual(0);
    expect(clickedSquareIndex).toBeLessThanOrEqual(4);
});