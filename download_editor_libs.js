const fs = require('fs');
const https = require('https');
const path = require('path');

const libDir = path.join(__dirname, 'lib');
if (!fs.existsSync(libDir)) {
    fs.mkdirSync(libDir);
}

const files = [
    {
        url: 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js',
        name: 'pdf-lib.min.js'
    },
    {
        url: 'https://unpkg.com/tesseract.js@2.1.1/dist/tesseract.min.js', // Optional for future OCR
        name: 'tesseract.min.js'
    }
];

files.forEach(file => {
    const filePath = path.join(libDir, file.name);
    const fileStream = fs.createWriteStream(filePath);

    https.get(file.url, (response) => {
        response.pipe(fileStream);
        fileStream.on('finish', () => {
            fileStream.close();
            console.log(`Downloaded ${file.name}`);
        });
    }).on('error', (err) => {
        fs.unlink(filePath);
        console.error(`Error downloading ${file.name}: ${err.message}`);
    });
});
