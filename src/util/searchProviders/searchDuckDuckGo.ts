import { chromium, Browser, Page, LaunchOptions } from 'playwright';
import logger from '../logger';
import { SearchResult } from "../gridFormat";
import { determineBrowserPath } from '../determineBrowserPath';
import { stealthifyPlaywright } from '../stealthifyPlaywright';
import { readGridFile, writeGridFile } from '../gridFileUtils';

function extractBareUrl(duckDuckGoUrl: string): string {
    if (duckDuckGoUrl.substring(0, 2) === '//') {
        duckDuckGoUrl = 'https:' + duckDuckGoUrl;
    }

    const url = new URL(duckDuckGoUrl);
    const params = new URLSearchParams(url.search);

    let targetUrl = params.get('uddg');
    if (!targetUrl) {
        return duckDuckGoUrl;
    }

    const extractedUrl = decodeURIComponent(targetUrl);
    return extractedUrl;
}

export async function searchDuckDuckGo(query: string, numResultsPerQuery: number = 1, outputFilePath: string): Promise<SearchResult[]> {
    logger.info("Launching browser...");
    let executablePath = null;

    executablePath = determineBrowserPath();

    const gridFile = readGridFile(outputFilePath);

    if (!executablePath) {
        logger.error('Failed to find Chrome path.');
        gridFile.statusMessage = 'Failed to find path to Chrome. Please make sure Chrome is installed correctly via Playwright.';
        writeGridFile(outputFilePath, gridFile);
        return [];
    }

    try {
        const options: LaunchOptions = {
            headless: false,
        };

        if (executablePath) {
            options.executablePath = executablePath;
        }

        const delay = Math.floor(Math.random() * (5000 - 2000 + 1)) + 2000;
        logger.info(`Waiting ${delay} ms before launching Chrome...`);
        gridFile.statusMessage = `Waiting ${delay} ms before launching Chrome...`;
        writeGridFile(outputFilePath, gridFile);
        await new Promise(resolve => setTimeout(resolve, delay));        

        const browser: Browser = await chromium.launch(options);

        logger.info("Creating browser context...");
        gridFile.statusMessage = 'Starting browser...';
        writeGridFile(outputFilePath, gridFile);
        const context = await stealthifyPlaywright(browser);

        logger.info("Opening a new page...");
        gridFile.statusMessage = 'Opening a new page...';
        writeGridFile(outputFilePath, gridFile);
        const page: Page = await context.newPage();

        // ALGORITHM:
        // 1. Navigate to https://html.duckduckgo.com/html/
        // 2. Locate the search input and type the query
        // 3. Locate the search button and click it
        logger.info("Navigating to DuckDuckGo...");
        gridFile.statusMessage = 'Navigating to DuckDuckGo...';
        writeGridFile(outputFilePath, gridFile);
        await page.goto(`https://html.duckduckgo.com/html/`, { waitUntil: 'domcontentloaded' });

        // Locate the search input field and type the query
        const searchInputSelector = 'input[name="q"]#search_form_input_homepage.search__input';
        await page.waitForSelector(searchInputSelector, { timeout: 5000 });
        await page.fill(searchInputSelector, query);

        // Locate the search button and click it
        const searchButtonSelector = 'input[name="b"]#search_button_homepage.search__button.search__button--html';
        await page.waitForSelector(searchButtonSelector, { timeout: 5000 });
        await Promise.all([
            page.click(searchButtonSelector),
            page.waitForNavigation({ waitUntil: 'domcontentloaded' })
        ]);

        try {
            await page.waitForSelector('.results', { timeout: 5000 });
            logger.info("Search results loaded.");
            gridFile.statusMessage = `Search results loaded.`;
            writeGridFile(outputFilePath, gridFile);
        } catch (e) {
            logger.error("Search results did not load within the timeout.");
            gridFile.statusMessage = `Search results did not load within the timeout period.`;
            writeGridFile(outputFilePath, gridFile);
            await browser.close();
            throw new Error("Search results did not load.");
        }

        const results: SearchResult[] = [];

        const extractResults = async (): Promise<void> => {
            logger.info("Extracting results...");
            const searchResults = await page.$$('.result');

            let newResults = 0;
            logger.info(`Found ${searchResults.length} results on this page.`);
            for (let i = 0; i < searchResults.length; i++) {
                const result = searchResults[i];

                const linkElement = await result.$('.result__title a');
                const titleElement = await result.$('.result__title');
                const descriptionElement = await result.$('.result__snippet');

                const title = titleElement ? await titleElement.innerText() : 'No title';
                const description = descriptionElement ? await descriptionElement.innerText() : 'No description';
                let rawUrl = linkElement ? await linkElement.getAttribute('href') : '';
                if (!rawUrl) {
                    rawUrl = '';
                }

                const url = rawUrl ? extractBareUrl(rawUrl) : '';
                newResults++;
                results.push({
                    title: title.trim(),
                    description: description.trim(),
                    url: url,
                    isAd: false,
                    retrievedAt: new Date().toISOString(),
                    searchEngine: 'DuckDuckGo',
                });
            }
            
            logger.info(`Extracted ${newResults} results, total now ${results.length}.`);
            gridFile.statusMessage = `Extracted ${newResults} results, total now ${results.length}.`;
            writeGridFile(outputFilePath, gridFile);
        };

        for (let i = 0; i < 100; i++) {
            logger.info(`Reading page ${i + 1}...`);
            gridFile.statusMessage = `Reading page ${i + 1}...`;
            writeGridFile(outputFilePath, gridFile);
            await extractResults();

            if (results.length >= numResultsPerQuery) {
                logger.info(`Collected enough results for query "${query}".`);
                gridFile.statusMessage = `Collected enough results for query "${query}".`;
                writeGridFile(outputFilePath, gridFile);
                break;
            }

            logger.info("Checking for next page...");
            const nextPageButton = await page.$('input[type=submit].btn');
            if (!nextPageButton) {
                logger.info('No more pages available.');
                break;
            }

            const nextPage = i + 2;

            const delay = Math.floor(Math.random() * (5000 - 2000 + 1)) + 2000;
            logger.info(`Waiting ${delay} ms before navigating to page ${nextPage}...`);
            gridFile.statusMessage = `Waiting ${delay} ms before navigating to page ${nextPage}...`;
            writeGridFile(outputFilePath, gridFile);
            await new Promise(resolve => setTimeout(resolve, delay));

            logger.info("Navigating to next page...");
            gridFile.statusMessage = `Navigating to page ${nextPage}...`;
            writeGridFile(outputFilePath, gridFile);
            await nextPageButton.click();
            logger.info("Waiting for next page to load...");
            gridFile.statusMessage = `Waiting for page ${nextPage} to load...`;
            writeGridFile(outputFilePath, gridFile);

            try {
                await page.waitForSelector('.results', { timeout: 5000 });
                logger.info("Next page loaded.");
                gridFile.statusMessage = `Page ${nextPage} loaded.`;
                writeGridFile(outputFilePath, gridFile);
            } catch (e) {
                logger.error("Next page did not load within the timeout.");
                gridFile.statusMessage = `Page ${nextPage} did not load within the timeout period.`;
                writeGridFile(outputFilePath, gridFile);
                break;
            }
        }

        logger.info("Closing browser...");
        gridFile.statusMessage = `Closing browser...`;
        writeGridFile(outputFilePath, gridFile);
        await browser.close();

        logger.info(`Search completed: ${query}. Total results: ${results.length}`);
        gridFile.statusMessage = `Search completed: ${query}. Total results: ${results.length}`;
        writeGridFile(outputFilePath, gridFile);
        return results;
    }
    catch (e) {
        gridFile.statusMessage = `Failed to launch Chrome. Please make sure Chrome is installed correctly via Playwright.`;
        writeGridFile(outputFilePath, gridFile);
        return [];
    }
}