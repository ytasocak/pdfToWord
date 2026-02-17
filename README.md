# PDF Edit & Convert to Word

A web-based tool to edit PDF files and convert them to Word documents.

## Features

- **PDF Editing**: Add text, draw, highlight, and erase content on PDF files.
- **PDF to Word Conversion**: Convert your edited PDF files to editable Word documents.
- **Client-Side Processing**: Files are processed locally in your browser for privacy.

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/pdfToWord.git
   ```
2. Navigate to the project directory:
   ```bash
   cd pdfToWord
   ```
3. Download required libraries:
   This project uses a script to download necessary dependencies (like `pdf-lib`, `pdf.js`, etc.) into the `lib` folder.
   ```bash
   node download_editor_libs.js
   ```

## Usage

1. Open `index.html` in your web browser.
2. Select a PDF file to edit or convert.
3. Use the tools provided to modify your PDF or convert it to Word.

## Technologies Used

- HTML5, CSS3, JavaScript
- [PDF.js](https://github.com/mozilla/pdf.js) for PDF rendering
- [pdf-lib](https://github.com/Hopding/pdf-lib) for PDF modification
- [Tesseract.js](https://github.com/naptha/tesseract.js) (optional support included in downloader)

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
