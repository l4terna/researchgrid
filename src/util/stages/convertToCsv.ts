import { promises as fs } from 'fs';
import { json2csv } from 'json-2-csv';
import { readGridFile } from '../gridFileUtils';

export async function convertToCsv(gridFilePath: string, csvFilePath: string): Promise<void> {
    try {
        if (!gridFilePath.endsWith('.grid')) {
            throw new Error('Input file must have a .grid extension.');
        }

        const jsonData = readGridFile(gridFilePath);
        if (!Array.isArray(jsonData.rows) || !Array.isArray(jsonData.columns)) {
            throw new Error('The .grid file must contain "rows" and "columns" arrays.');
        }

        const columnMappings = jsonData.columns.map((col: any) => ({ key: col.key, name: col.name }));
        columnMappings.push({ key: 'url', name: 'URL' });

        const reorderedRows = jsonData.rows.map((row: any) => {
            const reorderedRow: Record<string, any> = {};
            columnMappings.forEach(({ key, name }) => {
                reorderedRow[name] = row[key] || '';
            });
            return reorderedRow;
        });

        const headers = columnMappings.map(({ name }) => name);
        const csvData = json2csv(reorderedRows, { keys: headers });
        await fs.writeFile(csvFilePath, csvData, 'utf-8');
        console.log(`CSV file has been saved to ${csvFilePath}`);
    } catch (error) {
        if (error instanceof Error) {
            console.error(`Error: ${error.message}`);
        } else {
            console.error('An unexpected error occurred');
        }
    }
}