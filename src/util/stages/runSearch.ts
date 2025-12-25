import fs from "fs";
import { searchBing } from "../searchProviders/searchBing";
import { searchDuckDuckGo } from "../searchProviders/searchDuckDuckGo";
import { searchGoogle } from "../searchProviders/searchGoogle";
import logger from "../logger";
import { GridFile } from "../gridFormat";
import { readGridFile, writeGridFile} from "../gridFileUtils";
import { SUPPORTED_SEARCH_ENGINES } from "../defaults";

export async function runSearch(outputFile: string) {
    if (!fs.existsSync(outputFile)) {
        logger.error(`Grid file "${outputFile}" does not exist.`);
        return;
    }

    logger.info(`Loading Grid file: ${outputFile}`);
    let gridFile: GridFile = readGridFile(outputFile);

    if (!SUPPORTED_SEARCH_ENGINES.includes(gridFile.searchEngine)) {
        logger.error(`Unsupported search engine: ${gridFile.searchEngine}`);
        return;
    }

    const { searchQueries, numResultsPerQuery, searchEngine } = gridFile;

    gridFile.currentSearchQueryIndex = 0;
    for (let i = 0; i < searchQueries.length; i++) {
        const query = searchQueries[i];
        const pageEstimate = Math.ceil(numResultsPerQuery / 10) + 2;
        logger.info(`Searching for query: "${query}", page count: ${pageEstimate}`);
        try {
            let results = [];

            switch (searchEngine) {
                case 'Bing':
                    results = await searchBing(query, pageEstimate, outputFile);
                    break;

                case 'DuckDuckGo':
                    results = await searchDuckDuckGo(query, numResultsPerQuery, outputFile);
                    break;                    
        
                case 'Google':
                    results = await searchGoogle(query, pageEstimate, outputFile);
                    break;
        
                default:
                    logger.error(`Unsupported search engine: ${gridFile.searchEngine}`);
                    return;
            }

            logger.info(`Found ${results.length} results for query: "${query}"`);
            gridFile = readGridFile(outputFile);

            const filteredResults = results.slice(0, numResultsPerQuery);
            logger.info(`Saving ${filteredResults.length} results for query: "${query}"`);

            gridFile.searchResults.push(...filteredResults);
            if ((gridFile.currentSearchQueryIndex !== undefined) && (gridFile.currentSearchQueryIndex !== null)) {
                gridFile.currentSearchQueryIndex++;
            }
            
            writeGridFile(outputFile, gridFile);
        } catch (error) {
            logger.error(`Failed to search query "${query}": ${error}`);
        }
    }

    logger.info(`Saving updated Grid file: ${outputFile}`);
    writeGridFile(outputFile, gridFile);
    logger.info(`Grid file updated: ${outputFile}`);
}