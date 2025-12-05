// npm run create-grid-file -- --file speak.grid

import fs from "fs";
import logger from "../util/logger";
import { parseCliArgs } from "../util/parseCliArgs";
import { createGridFile } from "../util/stages/createGridFile";

async function main() {
    const args = parseCliArgs();

    const outputFile = args.file || "output.grid";

    logger.info(`Output file: ${outputFile}`);
    if (fs.existsSync(outputFile)) {
        logger.error(`Grid file ${outputFile} already exists - aborting.`);
    }
    else {
        createGridFile(outputFile);
    }
}

main().catch((error) => {
    logger.error("An error occurred during execution:");
    logger.error(error instanceof Error ? error.stack || error.message : error);
    process.exit(1);
});