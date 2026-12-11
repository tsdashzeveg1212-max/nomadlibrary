const Book = require("../models/Book");
const Volume = require("../models/Volume");
const Review = require("../models/Review");
const SavedBook = require("../models/SavedBook");
const ReadingProgress = require("../models/ReadingProgress");
const Notification = require("../models/Notification");
const { countUploadedPdf, countPdfUrl } = require("../utils/pdfPages");
const { announceBook } = require("../utils/notify");
const {
  deleteR2Object,
  isR2ObjectUrl,
  storeImageUpload,
  storePdfUpload,
} = require("../utils/objectStorage");
const fs = require("fs");
const path = require("path");

// Файл устгах туслах функц
const removeFile = (url) => {
  if (!url) return;

  if (isR2ObjectUrl(url)) {
    deleteR2Object(url).catch(() => {});
    return;
  }

  const filename = path.basename(url);
  const folder = url.startsWith("/uploads/books/") ? "books" : "covers";

  const filePath = path.join(__dirname, "../uploads", folder, filename);

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// upload.fields() ашигладаг тул файлуудыг талбараар нь авна
const uploadedFile = (req, field) => req.files?.[field]?.[0] || null;

const removeUpload = (file) => {
  if (!file) return;

  const folder = file.fieldname === "pdf" ? "books" : "covers";
  removeFile(`/uploads/${folder}/${file.filename}`);
};

// Ном үүсгэх үед PDF хавсаргасан бол 1-р ботидыг хамт үүсгэнэ
const createFirstVolume = async (book, pdfFile, body = {}) => {
  // PDF-ээс хуудасны тоог автоматаар тоолно
  const totalPages = (await countUploadedPdf(pdfFile)) || 0;
  const pdfUrl = await storePdfUpload(pdfFile);

  try {
    const volume = await Volume.create({
      book: book._id,
      volumeNumber: 1,
      title: (body.volumeTitle || "").trim() || book.title,
      price: Number(body.price) || 0,
      previewPages:
        body.previewPages !== undefined && body.previewPages !== ""
          ? Number(body.previewPages)
          : 10,
      totalPages,
      pdfUrl,
      pdfOriginalName: pdfFile.originalname,
      pdfSize: pdfFile.size,
    });
    if (isR2ObjectUrl(pdfUrl)) fs.promises.unlink(pdfFile.path).catch(() => {});
    return volume;
  } catch (error) {
    if (isR2ObjectUrl(pdfUrl)) await deleteR2Object(pdfUrl).catch(() => {});
    throw error;
  }
};

// Бие даасан номын цорын ганц ботийг номын мэдээлэлтэй синхрончилно
const syncSingleVolume = async (book, existing, pdfFile, body = {}) => {
  const previewPages =
    body.previewPages !== undefined && body.previewPages !== ""
      ? Number(body.previewPages)
      : (existing?.previewPages ?? 10);

  if (existing) {
    const oldPdf = existing.pdfUrl;

    existing.volumeNumber = 1;
    existing.title = book.title;
    existing.price = Number(book.price) || 0;
    existing.previewPages = previewPages;

    if (pdfFile) {
      existing.pdfUrl = await storePdfUpload(pdfFile);
      existing.pdfOriginalName = pdfFile.originalname;
      existing.pdfSize = pdfFile.size;
      existing.totalPages =
        (await countUploadedPdf(pdfFile)) || existing.totalPages || 0;
    } else if (!existing.totalPages) {
      existing.totalPages = await countPdfUrl(existing.pdfUrl);
    }

    try {
      await existing.save();
    } catch (error) {
      if (pdfFile && isR2ObjectUrl(existing.pdfUrl)) {
        await deleteR2Object(existing.pdfUrl).catch(() => {});
      }
      throw error;
    }

    if (pdfFile) {
      if (isR2ObjectUrl(existing.pdfUrl)) {
        fs.promises.unlink(pdfFile.path).catch(() => {});
      }
      removeFile(oldPdf);
    }

    return existing;
  }

  if (!pdfFile) return null;

  return createFirstVolume(book, pdfFile, { ...body, previewPages });
};

// CREATE BOOK
exports.createBook = async (req, res) => {
  const cover = uploadedFile(req, "image");
  const pdfFile = uploadedFile(req, "pdf");
  const bookType = req.body.bookType === "single" ? "single" : "series";
  let book = null;

  if (bookType === "single" && !pdfFile) {
    removeUpload(cover);

    return res.status(400).json({
      success: false,
      message: "Бие даасан ном үүсгэхийн тулд PDF файл хавсаргана уу.",
    });
  }

  if (bookType === "series" && pdfFile) {
    removeUpload(cover);
    removeUpload(pdfFile);

    return res.status(400).json({
      success: false,
      message:
        'Боть ном үүсгэхэд PDF оруулах шаардлагагүй. PDF, үнэ, зургийг "Боть нэмэх" хэсгээр боть тус бүрээр нэмнэ үү.',
    });
  }

  try {
    const storedImageUrl = cover ? await storeImageUpload(cover) : "";

    book = await Book.create({
      ...req.body,
      bookType,
      image: storedImageUrl,
    });

    if (storedImageUrl && isR2ObjectUrl(storedImageUrl)) {
      fs.promises.unlink(cover.path).catch(() => {});
    }

    const volume = pdfFile
      ? await createFirstVolume(book, pdfFile, req.body)
      : null;

    // Бие даасан номын хуудасны тоог ботитойгоо ижил байлгана
    if (volume) {
      book.totalPages = volume.totalPages;
      await book.save();
    }

    // Эхний боть хамт үүссэн нийтлэгдсэн номыг хэрэглэгчдэд мэдэгдэнэ
    if (book.isPublished && volume) {
      await announceBook(book, req.user.id);
    }

    res.status(201).json({
      success: true,
      message: volume
        ? "Book and its first volume created successfully"
        : "Book created successfully",
      data: { ...book.toObject(), volumes: volume ? [volume] : [] },
    });
  } catch (error) {
    if (book?._id) {
      await Book.deleteOne({ _id: book._id }).catch(() => {});
    }

    removeUpload(cover);
    removeUpload(pdfFile);

    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL BOOKS
exports.getAllBooks = async (req, res) => {
  try {
    const {
      search,
      category,
      sort = "newest",
      price = "all",
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { author: { $regex: search, $options: "i" } },
      ];
    }

    if (category) {
      filter.category = category;
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 12));

    // Номын тоо цөөн тул үнэ ба уншигчийн тоогоор эрэмбэлэхийн тулд
    // шүүгдсэн номыг бүтнээр нь авч, боть ба уншилтын мэдээллийг нэгтгэнэ
    const books = await Book.find(filter).lean();
    const bookIds = books.map((book) => book._id);

    const [volumeData, readData] = await Promise.all([
      Volume.aggregate([
        {
          $match: {
            book: { $in: bookIds },
            isPublished: true,
          },
        },
        {
          $group: {
            _id: "$book",
            count: { $sum: 1 },
            volumes: {
              $push: {
                _id: "$_id",
                book: "$book",
                volumeNumber: "$volumeNumber",
                title: "$title",
                pdfOriginalName: "$pdfOriginalName",
                pdfSize: "$pdfSize",
                image: "$image",
                price: "$price",
                previewPages: "$previewPages",
                totalPages: "$totalPages",
                isPublished: "$isPublished",
              },
            },
          },
        },
      ]),
      ReadingProgress.aggregate([
        { $match: { book: { $in: bookIds } } },
        { $group: { _id: { book: "$book", user: "$user" } } },
        { $group: { _id: "$_id.book", readers: { $sum: 1 } } },
      ]),
    ]);

    const volumeMap = new Map(
      volumeData.map((item) => [
        item._id.toString(),
        { count: item.count, volumes: item.volumes },
      ]),
    );
    const readMap = new Map(
      readData.map((item) => [item._id.toString(), item.readers]),
    );

    const list = books.map((book) => {
      const volumes = volumeMap.get(book._id.toString())?.volumes || [];
      const prices = volumes.map((volume) =>
        Number(volume.price) > 0
          ? Number(volume.price)
          : Number(book.price) || 0,
      );

      return {
        ...book,
        volumeCount: volumeMap.get(book._id.toString())?.count || 0,
        volumes,
        readCount: readMap.get(book._id.toString()) || 0,
        minPrice: prices.length ? Math.min(...prices) : Number(book.price) || 0,
        maxPrice: prices.length ? Math.max(...prices) : Number(book.price) || 0,
      };
    });

    const priced =
      price === "free"
        ? list.filter((book) => book.minPrice <= 0)
        : price === "paid"
          ? list.filter((book) => book.minPrice > 0)
          : list;

    const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
    const sorters = {
      newest: byNewest,
      oldest: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      popular: (a, b) => b.readCount - a.readCount || byNewest(a, b),
      "price-asc": (a, b) => a.minPrice - b.minPrice || byNewest(a, b),
      "price-desc": (a, b) => b.minPrice - a.minPrice || byNewest(a, b),
      title: (a, b) => String(a.title).localeCompare(String(b.title), "mn"),
    };

    const ordered = priced.sort(sorters[sort] || byNewest);
    const total = ordered.length;
    const result = ordered.slice(
      (pageNumber - 1) * pageSize,
      pageNumber * pageSize,
    );

    res.json({
      success: true,
      data: result,
      pagination: {
        total,
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET SINGLE BOOK WITH VOLUMES
exports.getBookById = async (req, res) => {
  try {
    const book = await Book.findOne({
      _id: req.params.id,
      isPublished: true,
    });

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    const volumes = await Volume.find({
      book: book._id,
      isPublished: true,
    })
      .select("-pdfUrl")
      .sort({ volumeNumber: 1 });

    res.json({
      success: true,
      data: {
        ...book.toObject(),
        volumes,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid book ID",
    });
  }
};

// UPDATE BOOK
exports.updateBook = async (req, res) => {
  const cover = uploadedFile(req, "image");
  const pdfFile = uploadedFile(req, "pdf");

  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      removeUpload(cover);
      removeUpload(pdfFile);

      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    const wasPublished = book.isPublished;

    const nextBookType =
      req.body.bookType === "single" || req.body.bookType === "series"
        ? req.body.bookType
        : book.bookType;

    const existingVolumes = await Volume.find({ book: book._id }).sort({
      volumeNumber: 1,
    });

    if (nextBookType === "single" && existingVolumes.length > 1) {
      removeUpload(cover);
      removeUpload(pdfFile);

      return res.status(400).json({
        success: false,
        message:
          "Бие даасан ном болгохын тулд эхлээд нэмэлт ботиудыг устгана уу.",
      });
    }

    if (nextBookType === "series" && pdfFile) {
      removeUpload(pdfFile);

      return res.status(400).json({
        success: false,
        message:
          'Боть номд PDF-ийг номын формд оруулахгүй. PDF, үнэ, зургийг "Боть нэмэх" хэсгээр боть тус бүрээр нэмнэ үү.',
      });
    }

    const oldImage = book.image;

    const allowedFields = [
      "title",
      "author",
      "description",
      "category",
      "price",
      "isPublished",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        book[field] =
          field === "isPublished"
            ? req.body[field] === "true"
            : req.body[field];
      }
    });

    book.bookType = nextBookType;

    if (cover) {
      book.image = await storeImageUpload(cover);
      if (isR2ObjectUrl(book.image)) {
        fs.promises.unlink(cover.path).catch(() => {});
      }
    }

    await book.save();

    let volume = null;

    if (nextBookType === "single") {
      volume = await syncSingleVolume(
        book,
        existingVolumes[0] || null,
        pdfFile,
        req.body,
      );
    }

    // Бие даасан номын хуудасны тоог ботитойгоо ижил байлгана
    if (volume) {
      book.totalPages = volume.totalPages;
      await book.save();
    }

    // Ноорогоос нийтлэгдсэн бол хэрэглэгчдэд мэдэгдэнэ
    if (!wasPublished && book.isPublished) {
      await announceBook(book, req.user.id);
    }

    if (cover && oldImage) {
      removeFile(oldImage);
    }

    res.json({
      success: true,
      message: "Book updated successfully",
      data: {
        ...book.toObject(),
        ...(volume ? { volumes: [volume] } : {}),
      },
    });
  } catch (error) {
    removeUpload(cover);
    removeUpload(pdfFile);

    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE BOOK AND ITS VOLUMES
exports.deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    const volumes = await Volume.find({ book: book._id });

    volumes.forEach((volume) => {
      removeFile(volume.pdfUrl);
      removeFile(volume.image);
    });

    removeFile(book.image);

    await Volume.deleteMany({ book: book._id });
    await Review.deleteMany({ book: book._id });
    await SavedBook.deleteMany({ book: book._id });
    await Notification.deleteMany({ book: book._id });
    await book.deleteOne();

    res.json({
      success: true,
      message: "Book and all its volumes deleted",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
