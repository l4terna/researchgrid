import fs from "fs";
import { searchBing } from "../searchProviders/searchBing";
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

    let searchFunction = null;
    switch (searchEngine) {
        case 'Bing':
            searchFunction = searchBing;
            break;

        case 'Google':
            searchFunction = searchGoogle;
            break;

        default:
            logger.error(`Unsupported search engine: ${gridFile.searchEngine}`);
            return;
    }

    gridFile.currentSearchQueryIndex = 0;
    for (const query of searchQueries) {
        const pageEstimate = Math.ceil(numResultsPerQuery / 10) + 2;
        logger.info(`Searching for query: "${query}", page count: ${pageEstimate}`);
        try {
            const results = await searchFunction(query, pageEstimate, outputFile);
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