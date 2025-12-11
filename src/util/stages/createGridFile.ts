import { app } from "electron";
import { GridFile } from "../gridFormat";
import logger from "../logger";
import { writeGridFile } from "../gridFileUtils";
import {
    DEFAULT_MODE,
    DEFAULT_LLM_PROVIDER,
    DEFAULT_MODEL_NAME,
    DEFAULT_NUM_QUERIES,
    DEFAULT_NUM_RESULTS_PER_QUERY,
    DEFAULT_SEARCH_ENGINE,
} from "../defaults";
import { loadPreference } from "../preferences";

export function createGridFile(outputFile: string): GridFile | null {
    try {
        const appVersion = app.getVersion();

        const gridFile: GridFile = {
            mode: DEFAULT_MODE,
            llmProvider: DEFAULT_LLM_PROVIDER,
            model: loadPreference('model') || DEFAULT_MODEL_NAME,
            ollamaUrl: loadPreference('ollamaHost')  || "http://localhost",
            ollamaPort: loadPreference('ollamaPort') || 11434,
            currentSearchQueryIndex: null,
            currentSearchResultIndex: null,
            statusMessage: '',
            createdAt: new Date().toISOString(),
            numQueries: DEFAULT_NUM_QUERIES,
            numResultsPerQuery: DEFAULT_NUM_RESULTS_PER_QUERY,
            appVersion,
            searchEngine: DEFAULT_SEARCH_ENGINE,
            objective: null,
            searchQueries: [],
            searchResults: [],
            columns: [],
            rows: [],
        };

        writeGridFile(outputFile, gridFile);
        logger.info(`Initialized Grid file at ${outputFile}`);
        return gridFile;
    } catch (error) {
        let errorMessage = "Unknown error occurred";
        if (error instanceof Error) {
            errorMessage = error.message;
        }

        logger.error(`Failed to create Grid file: ${errorMessage}`);
        return null;
    }
}