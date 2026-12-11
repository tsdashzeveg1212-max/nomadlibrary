// PDF файлын хуудасны тоог автоматаар тодорхойлох туслах функцууд
const fs = require("fs/promises");
const path = require("path");
const { PDFDocument } = require("pdf-lib");
const { getR2ObjectBuffer, isR2ObjectUrl } = require("./objectStorage");

const BOOKS_DIR = path.join(__dirname, "../uploads/books");

const countPdfBytes = async (bytes, label) => {
  try {
    const pdf = await PDFDocument.load(bytes, {
      updateMetadata: false,
      ignoreEncryption: true,
    });

    return pdf.getPageCount();
  } catch (error) {
    console.error("PDF page count failed:", label, error.message);

    return 0;
  }
};

// Файлын бүтэн замаар хуудасны тоог тоолно
const countPdfFile = async (filePath) => {
  try {
    return await countPdfBytes(
      await fs.readFile(filePath),
      path.basename(filePath),
    );
  } catch (error) {
    console.error(
      "PDF page count failed:",
      path.basename(filePath),
      error.message,
    );
    return 0;
  }
};

// Multer-ийн хадгалсан файлаар тоолно
const countUploadedPdf = (file) =>
  file ? countPdfFile(path.join(BOOKS_DIR, file.filename)) : Promise.resolve(0);

// Хадгалагдсан PDF-ийн URL-аар тоолно (/uploads/books/xxx.pdf)
const countPdfUrl = async (pdfUrl) => {
  if (!pdfUrl) return 0;
  if (isR2ObjectUrl(pdfUrl)) {
    const bytes = await getR2ObjectBuffer(pdfUrl);
    return bytes ? countPdfBytes(bytes, path.basename(pdfUrl)) : 0;
  }
  return countPdfFile(path.join(BOOKS_DIR, path.basename(pdfUrl)));
};

module.exports = { countPdfFile, countUploadedPdf, countPdfUrl };
