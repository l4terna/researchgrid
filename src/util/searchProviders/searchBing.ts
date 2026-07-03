import { chromium, Browser, Page, LaunchOptions } from 'playwright';
import logger from '../logger';
import { SearchResult } from "../gridFormat";
import { determineHeadlessShellPath } from '../determineHeadlessShellPath';
import { stealthifyPlaywright } from '../stealthifyPlaywright';
import { readGridFile, writeGridFile } from '../gridFileUtils';

const SHOW_BROWSER = false;

export async function searchBing(query: string, maxPages: number = 1, outputFilePath: string): Promise<SearchResult[]> {
    logger.info("Launching browser...");
    let executablePath = null;

    // If the browser is to be shown, the headless shell path cannot be used.
    if (!SHOW_BROWSER) {
        executablePath = determineHeadlessShellPath();
    }

    const gridFile = readGridFile(outputFilePath);

    if (!SHOW_BROWSER && !executablePath) {
        logger.error('Failed to find headless shell path.');
        gridFile.statusMessage = 'Failed to find path to Chromium. Please make sure Chromium is installed correctly via Playwright.';
        writeGridFile(outputFilePath, gridFile);
        return [];
    }

    try {
        const options : LaunchOptions = {
            headless: !SHOW_BROWSER,
        };

        if (!SHOW_BROWSER && executablePath) {
            options.executablePath = executablePath;
        }

        const browser: Browser = await chromium.launch(options);

        logger.info("Creating browser context...");
        gridFile.statusMessage = 'Starting browser...';
        writeGridFile(outputFilePath, gridFile);
        const context = await stealthifyPlaywright(browser);

        logger.info("Opening a new page...");
        gridFile.statusMessage = 'Opening a new page...';
        writeGridFile(outputFilePath, gridFile);
        const page: Page = await context.newPage();

        logger.info("Navigating to Bing...");
        gridFile.statusMessage = 'Navigating to Bing...';
        writeGridFile(outputFilePath, gridFile);
        await page.goto(`https://www.bing.com/search?q=${query}`, { waitUntil: 'domcontentloaded' });

        logger.info("Checking for cookie consent prompt...");
        gridFile.statusMessage = 'Checking for cookie consent prompt...';
        writeGridFile(outputFilePath, gridFile);
        try {
            await page.click('button[aria-label="Accept all"]', { timeout: 3000 });
            logger.info("Cookie consent accepted.");
            gridFile.statusMessage = 'Cookie consent accepted...';
            writeGridFile(outputFilePath, gridFile);
        } catch (e) {
            logger.info("No cookie prompt found.");
            gridFile.statusMessage = 'No cookie prompt found...';
            writeGridFile(outputFilePath, gridFile);
        }

        try {
            await page.waitForSelector('#b_results', { timeout: 5000 });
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
            logger.info("Extracting organic results...");
            const organic: SearchResult[] = await page.$$eval('.b_algo', (results) =>
                results.map((result) => {
                    const link = result.querySelector('a') as HTMLAnchorElement | null;
                    const titleElement = result.querySelector('h2') as HTMLElement | null;
                    const descriptionElement = result.querySelector('.b_caption') as HTMLElement | null;
                    return {
                        title: titleElement?.innerText || 'No title',
                        description: descriptionElement?.innerText || 'No description',
                        url: link?.href || '',
                        isAd: false,
                        retrievedAt: new Date().toISOString(),
                        searchEngine: "Bing",
                    };
                })
            );

            logger.info(`Extracted ${organic.length} organic results.`);
            gridFile.statusMessage = `Extracted ${organic.length} organic results.`;
            writeGridFile(outputFilePath, gridFile);

            results.push(...organic);
        };

        for (let i = 0; i < maxPages; i++) {
            logger.info(`Scraping page ${i + 1}...`);
            gridFile.statusMessage = `Scraping page ${i + 1}...`;
            writeGridFile(outputFilePath, gridFile);
            await extractResults();

            logger.info("Checking for next page...");
            const nextPageButton = await page.$('a#pnnext');
            if (!nextPageButton) {
                logger.info('No more pages available.');
                break;
            }

            const nextPage = Math.min(i + 2, maxPages);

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
                await page.waitForSelector('#search', { timeout: 5000 });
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

        logger.info("Removing duplicate URLs...");
        gridFile.statusMessage = `Removing duplicate URLs...`;
        writeGridFile(outputFilePath, gridFile);
        const uniqueResults = Array.from(
            new Map(results.map((result) => [result.url, result])).values()
        );

        for (let i = 0; i < uniqueResults.length; i++) {
            uniqueResults[i].searchQuery = query;
            uniqueResults[i].position    = i + 1;
        }

        logger.info(`Filtered duplicates. Unique results count: ${uniqueResults.length}`);
        gridFile.statusMessage = `Filtered duplicates. Unique results count: ${uniqueResults.length}`;
        writeGridFile(outputFilePath, gridFile);

        logger.info("Closing browser...");
        gridFile.statusMessage = `Closing browser...`;
        writeGridFile(outputFilePath, gridFile);
        await browser.close();

        logger.info(`Search completed: ${query}. Total results: ${uniqueResults.length}`);
        gridFile.statusMessage = `Search completed: ${query}. Total results: ${uniqueResults.length}`;
        writeGridFile(outputFilePath, gridFile);
        return uniqueResults;
    }
    catch (e) {
        gridFile.statusMessage = `Failed to launch Chromium. Please make sure Chromium is installed correctly via Playwright.`;
        writeGridFile(outputFilePath, gridFile);
        return [];
    }
}