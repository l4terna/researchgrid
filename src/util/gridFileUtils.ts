import fs from "fs";
import { GridFile } from "./gridFormat";

export function readGridFile(outputFile: string) : GridFile {
    return JSON.parse(fs.readFileSync(outputFile, "utf-8"));
}

export function writeGridFile(outputFile: string, gridFile: GridFile) {
    fs.writeFileSync(outputFile, JSON.stringify(gridFile, null, 4), "utf-8");
}