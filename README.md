# ResearchGrid

ResearchGrid is an open-source agentic AI application that automates online research. Define a research objective, and a local LLM (Meta's Llama 3.2) plus Playwright browser automation turn it into structured results in a spreadsheet — the same way a skilled human researcher would, minus the tedium.

![ResearchGrid in action](docs/researchgrid-play.png)

[![AI Labels - Made by Humans with AI](https://ailabels.org/badges/AI%20Labels%20-%20Human%20and%20AI.svg "Made By Humans with AI")](https://ailabels.org)

## Features

- **Agentic research automation**: Define your objective and ResearchGrid handles the rest, from query generation to data extraction. Two agents review the search results — one for checking whether the page is relevant, and a second to extract the requested fields in structured form.
- **Customizable outputs**: Specify the data fields and format that meet your needs. The LLM parses each page and converts it into the format you request.
- **Browser automation**: Uses Playwright to navigate search results and extract data from relevant pages.
- **Local execution**: Runs entirely on your machine with no backend server, ensuring your data stays private.
- **Lightweight**: Optimized to run efficiently on consumer-grade devices using Llama 3.2 (3B) through Ollama.

## File Structure

```
researchgrid/
├── icons/            # Icons for the app
├── src/              # Source code
├── package.json      # Project metadata and dependencies
├── package-lock.json # Dependency tree lockfile
├── README.md         # Project documentation (this file)
├── tsconfig.json     # TypeScript configuration file
```

## Getting Started

### Prerequisites
- **Node.js**: Ensure you have Node.js installed on your machine.
- **Playwright**: The project uses Playwright for browser automation.
- **Ollama**: Required for running large language models locally.

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/l4terna/researchgrid.git
   cd researchgrid
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Ensure Ollama is installed and running, and that Chrome is installed.

## Usage
1. Define your objective. Tell ResearchGrid the context and goals, just like briefing a human assistant.
2. Review the suggested search queries, and make edits if needed.
3. Perform the search and review results in real time as they come back.
4. Process each page via the LLM and watch the extraction happen live.
5. Export the results as CSV.

To see a completed project, open [sample.grid](examples/sample.grid) in ResearchGrid, or review [sample.csv](examples/sample.csv) for an example export.

## License
This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

## Contributing
Issues and pull requests are welcome. For anything you'd like to see prioritized, open an issue first so it can be discussed before implementation.

## Community
Thanks to the [LINUX DO](https://linux.do) open-source community for feedback and support. If ResearchGrid is useful to you, a star on GitHub helps others find it.

## Notes
LLMs are not perfect — expect to make small corrections to extracted values now and then. The point is all the manual searching you no longer have to do.
