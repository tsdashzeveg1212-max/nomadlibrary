const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const { PDFDocument } = require("pdf-lib");

const ReadingProgress = require("../models/ReadingProgress");
const ReadingLog = require("../models/ReadingLog");
const Volume = require("../models/Volume");
const User = require("../models/User");
const { effectiveVolumePrice, hasVolumeAccess } = require("../utils/access");
const {
  getR2ObjectBuffer,
  getR2ObjectInfo,
  getR2ObjectStream,
  isR2ObjectUrl,
} = require("../utils/objectStorage");

// SAVE READING PROGRESS
exports.saveProgress = async (req, res) => {
  try {
    const { book, volume, currentPage, totalPages } = req.body;
    const completed = req.body.completed === true;

    if (!book || !volume || (!currentPage && !completed)) {
      return res.status(400).json({
        success: false,
        message: "Required reading information is missing",
      });
    }

    const volumeData = await Volume.findOne({
      _id: volume,
      book,
      isPublished: true,
    });

    if (!volumeData) {
      return res.status(404).json({
        success: false,
        message: "Volume not found",
      });
    }

    let page = Number(currentPage);
    let total = Number(totalPages || 0);

    // "Уншиж дууссан" гэж тэмдэглэхэд сүүлийн хуудас руу шилжүүлнэ
    if (completed) {
      if (total > 0) page = total;
      else if (!Number.isInteger(page) || page < 1) page = 1;
      if (total === 0) total = page;
    }

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(total) ||
      total < 0 ||
      (total > 0 && page > total)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid page number",
      });
    }

    const progress = await ReadingProgress.findOneAndUpdate(
      {
        user: req.user.id,
        volume,
      },
      {
        book,
        currentPage: page,
        totalPages: total,
        isCompleted: completed || (total > 0 && page >= total),
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    res.json({
      success: true,
      message: "Уншсан хуудас хадгалагдлаа",
      data: progress,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// GET MY READING PROGRESS
exports.getMyProgress = async (req, res) => {
  try {
    const progress = await ReadingProgress.find({
      user: req.user.id,
    })
      .populate("book", "title author image")
      .populate("volume", "title volumeNumber image pdfUrl totalPages")
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      count: progress.length,
      data: progress,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ONE PROGRESS RECORD BY VOLUME
exports.getVolumeProgress = async (req, res) => {
  try {
    const progress = await ReadingProgress.findOne({
      user: req.user.id,
      volume: req.params.volumeId,
    });

    res.json({
      success: true,
      data: progress || null,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE ONE READING PROGRESS RECORD
exports.deleteProgress = async (req, res) => {
  try {
    const progress = await ReadingProgress.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!progress) {
      return res.status(404).json({
        success: false,
        message: "Уншсан түүх олдсонгүй",
      });
    }

    res.json({
      success: true,
      message: "Уншсан түүх устгагдлаа",
      data: { _id: progress._id },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE ALL COMPLETED READING RECORDS
exports.clearCompleted = async (req, res) => {
  try {
    const result = await ReadingProgress.deleteMany({
      user: req.user.id,
      isCompleted: true,
    });

    res.json({
      success: true,
      message: `${result.deletedCount} уншиж дууссан бичлэг устгагдлаа`,
      data: { deleted: result.deletedCount },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================================
// PDF ФАЙЛЫН ХАМГААЛАЛТ
// PDF-ууд /uploads-аас шууд үйлчлэгдэхгүй. Зөвхөн эрх шалгасан
// токентой холбоосоор (GET /reading/file/:volumeId) дамжина.
// ============================================================

const uploadsRoot = path.join(__dirname, "..", "uploads");
const previewsDir = path.join(uploadsRoot, "previews");
const FILE_TOKEN_TTL_SECONDS = 30 * 60;

// /uploads/books/xxx.pdf -> диск дээрх зам (uploads хавтаснаас гадагш гарахыг хориглоно)
const resolveUploadFile = (url) => {
  if (!url || typeof url !== "string") return null;

  const relative = url.replace(/^\/+/, "").replace(/^uploads\//, "");
  if (!relative || relative.includes("..")) return null;

  const root = path.resolve(uploadsRoot);
  const full = path.resolve(root, relative);

  if (full !== root && !full.startsWith(`${root}${path.sep}`)) return null;
  return full;
};

// Ботийн бодит үнэ ба эрхийг utils/access.js-ээс авна

const streamPdfFile = (
  req,
  res,
  filePath,
  { filename, download = false } = {},
) => {
  let stats;

  try {
    stats = fs.statSync(filePath);
  } catch {
    return res
      .status(404)
      .json({ success: false, message: "PDF файл олдсонгүй" });
  }

  if (!stats.isFile()) {
    return res
      .status(404)
      .json({ success: false, message: "PDF файл олдсонгүй" });
  }

  const totalSize = stats.size;
  const safeName = String(filename || "volume.pdf");
  const asciiName = safeName
    .replace(/[^\x20-\x7E]/g, "_")
    .replace(/["\\]/g, "_");

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader(
    "Content-Disposition",
    `${download ? "attachment" : "inline"}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
  );

  const range = req.headers.range;

  if (!range) {
    res.setHeader("Content-Length", totalSize);
    return fs.createReadStream(filePath).pipe(res);
  }

  // pdf.js хэсэгчлэн (Range) уншдаг тул 206 хариу заавал дэмжинэ
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());

  if (!match) {
    res.setHeader("Content-Range", `bytes */${totalSize}`);
    return res.status(416).end();
  }

  let start;
  let end;

  if (!match[1] && match[2]) {
    start = Math.max(0, totalSize - Number(match[2]));
    end = totalSize - 1;
  } else {
    start = Number(match[1] || 0);
    end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
  }

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    start > end ||
    start >= totalSize
  ) {
    res.setHeader("Content-Range", `bytes */${totalSize}`);
    return res.status(416).end();
  }

  res.status(206);
  res.setHeader("Content-Range", `bytes ${start}-${end}/${totalSize}`);
  res.setHeader("Content-Length", end - start + 1);

  return fs.createReadStream(filePath, { start, end }).pipe(res);
};

const streamR2PdfFile = async (
  req,
  res,
  objectUrl,
  { filename, download = false } = {},
) => {
  const info = await getR2ObjectInfo(objectUrl);
  if (!info || !Number.isFinite(Number(info.size))) {
    return res
      .status(404)
      .json({ success: false, message: "PDF файл олдсонгүй" });
  }

  const totalSize = Number(info.size);
  const safeName = String(filename || "volume.pdf");
  const asciiName = safeName
    .replace(/[^\x20-\x7E]/g, "_")
    .replace(/["\\]/g, "_");
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader(
    "Content-Disposition",
    `${download ? "attachment" : "inline"}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
  );

  const range = req.headers.range;
  if (!range) {
    const object = await getR2ObjectStream(info);
    res.setHeader("Content-Length", totalSize);
    return object.Body.pipe(res);
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
  if (!match) {
    res.setHeader("Content-Range", `bytes */${totalSize}`);
    return res.status(416).end();
  }

  let start;
  let end;
  if (!match[1] && match[2]) {
    start = Math.max(0, totalSize - Number(match[2]));
    end = totalSize - 1;
  } else {
    start = Number(match[1] || 0);
    end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
  }
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    start > end ||
    start >= totalSize
  ) {
    res.setHeader("Content-Range", `bytes */${totalSize}`);
    return res.status(416).end();
  }

  const object = await getR2ObjectStream(info, `bytes=${start}-${end}`);
  res.status(206);
  res.setHeader("Content-Range", `bytes ${start}-${end}/${totalSize}`);
  res.setHeader("Content-Length", end - start + 1);
  return object.Body.pipe(res);
};

// Эхний N хуудсыг агуулсан таслагдсан PDF бэлтгэж, кэшэлнэ
const buildPreviewFile = async (volume, sourceBytes) => {
  fs.mkdirSync(previewsDir, { recursive: true });

  const version = new Date(volume.updatedAt || Date.now()).getTime();
  const target = path.join(previewsDir, `${volume._id}-${version}.pdf`);

  if (fs.existsSync(target)) return target;

  const source = await PDFDocument.load(sourceBytes, {
    ignoreEncryption: true,
  });

  const totalPages = source.getPageCount();
  if (!totalPages) return null;

  let previewPages = Number(volume.previewPages ?? 10);
  if (!Number.isFinite(previewPages) || previewPages <= 0) return null;

  // Төлбөртэй ботийн бүх хуудсыг үзлэгээр задруулахгүй
  const price = await effectiveVolumePrice(volume);
  if (price > 0)
    previewPages = Math.min(previewPages, Math.max(1, totalPages - 1));
  previewPages = Math.min(previewPages, totalPages);

  if (previewPages <= 0) return null;

  const preview = await PDFDocument.create();
  const copied = await preview.copyPages(
    source,
    Array.from({ length: previewPages }, (_, index) => index),
  );
  copied.forEach((page) => preview.addPage(page));

  const bytes = await preview.save();
  const temp = `${target}.${process.pid}-${Date.now()}.tmp`;

  fs.writeFileSync(temp, bytes);

  try {
    fs.renameSync(temp, target);
  } catch {
    try {
      fs.unlinkSync(temp);
    } catch {}
  }

  if (!fs.existsSync(target)) {
    throw new Error("Урьдчилан үзэх файл хадгалж чадсангүй");
  }

  // Хуучин хувилбаруудыг цэвэрлэнэ
  fs.readdirSync(previewsDir)
    .filter(
      (name) => name.startsWith(`${volume._id}-`) && name.endsWith(".pdf"),
    )
    .filter((name) => name !== path.basename(target))
    .forEach((name) => {
      try {
        fs.unlinkSync(path.join(previewsDir, name));
      } catch {}
    });

  return target;
};

// Уншигч/татах холбоосыг богино хугацааны токентой буцаана
const resolveStreamUser = async (req) => {
  const header = req.headers.authorization || "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
  const raw = String(req.query.token || "") || bearer;

  if (!raw) return null;

  let payload;

  try {
    payload = jwt.verify(raw, process.env.JWT_SECRET);
  } catch {
    return null;
  }

  // Файлын токен зөвхөн тухайн боть дээр хүчинтэй
  if (
    payload.scope === "volume-file" &&
    String(payload.volumeId) !== String(req.params.volumeId)
  ) {
    return null;
  }

  const user = await User.findById(payload.id).select("role status").lean();

  if (!user || user.status === "blocked") return null;
  return { id: String(user._id), role: user.role };
};

exports.issueVolumeFileToken = async (req, res) => {
  try {
    const volume = await Volume.findOne({
      _id: req.params.volumeId,
      isPublished: true,
    });

    if (!volume) {
      return res
        .status(404)
        .json({ success: false, message: "Боть олдсонгүй" });
    }

    if (!(await hasVolumeAccess(req.user, volume))) {
      return res.status(403).json({
        success: false,
        message: "Энэ ботийг худалдан аваагүй байна",
      });
    }

    const token = jwt.sign(
      {
        id: req.user.id,
        role: req.user.role,
        scope: "volume-file",
        volumeId: String(volume._id),
      },
      process.env.JWT_SECRET,
      { expiresIn: FILE_TOKEN_TTL_SECONDS },
    );

    const query = new URLSearchParams({ token });
    if (String(req.query.download) === "1") query.set("download", "1");

    res.json({
      success: true,
      data: {
        url: `/api/reading/file/${volume._id}?${query.toString()}`,
        expiresIn: FILE_TOKEN_TTL_SECONDS,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Бүрэн PDF: зөвхөн эрхтэй хэрэглэгч (эсвэл админ)
exports.streamVolumeFile = async (req, res) => {
  try {
    const user = await resolveStreamUser(req);

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Файл авах эрхгүй байна" });
    }

    const volume = await Volume.findOne({
      _id: req.params.volumeId,
      isPublished: true,
    });

    if (!volume) {
      return res
        .status(404)
        .json({ success: false, message: "Боть олдсонгүй" });
    }

    if (!(await hasVolumeAccess(user, volume))) {
      return res.status(403).json({
        success: false,
        message: "Энэ ботийг худалдан аваагүй байна",
      });
    }

    if (isR2ObjectUrl(volume.pdfUrl)) {
      return await streamR2PdfFile(req, res, volume.pdfUrl, {
        filename: volume.pdfOriginalName || `${volume.title || "боть"}.pdf`,
        download: String(req.query.download) === "1",
      });
    }

    const filePath = resolveUploadFile(volume.pdfUrl);

    if (!filePath || !fs.existsSync(filePath)) {
      return res
        .status(404)
        .json({ success: false, message: "PDF файл олдсонгүй" });
    }

    return streamPdfFile(req, res, filePath, {
      filename: volume.pdfOriginalName || `${volume.title || "боть"}.pdf`,
      download: String(req.query.download) === "1",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Урьдчилан үзэх: эхний N хуудас, нээлттэй
const streamVolumePreview = async (req, res) => {
  try {
    const volume = await Volume.findOne({
      _id: req.params.volumeId,
      isPublished: true,
    });

    if (!volume) {
      return res
        .status(404)
        .json({ success: false, message: "Боть олдсонгүй" });
    }

    let sourceBytes;
    if (isR2ObjectUrl(volume.pdfUrl)) {
      sourceBytes = await getR2ObjectBuffer(volume.pdfUrl);
    } else {
      const sourcePath = resolveUploadFile(volume.pdfUrl);
      if (sourcePath && fs.existsSync(sourcePath)) {
        sourceBytes = fs.readFileSync(sourcePath);
      }
    }
    if (!sourceBytes) {
      return res
        .status(404)
        .json({ success: false, message: "PDF файл олдсонгүй" });
    }

    if (Number(volume.previewPages ?? 0) <= 0) {
      return res.status(403).json({
        success: false,
        message: "Энэ ботид урьдчилан үзэх хуудас тохируулаагүй байна",
      });
    }

    const previewPath = await buildPreviewFile(volume, sourceBytes);

    if (!previewPath) {
      return res.status(403).json({
        success: false,
        message: "Урьдчилан үзэх файл бэлтгэж чадсангүй",
      });
    }

    return streamPdfFile(req, res, previewPath, {
      filename: `${volume.title || "боть"}-preview.pdf`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Урьдчилан үзэх файл бэлтгэж чадсангүй",
    });
  }
};

exports.streamVolumePreview = streamVolumePreview;

// ============================================================
// УНШИЛТЫН СЕССИ БА СТАТИСТИК
// ============================================================

const dayKey = (date = new Date()) => {
  const value = new Date(date);
  const pad = (number) => String(number).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
};

const lastDayKeys = (count) => {
  const keys = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - index);
    keys.push(dayKey(date));
  }
  return keys;
};

// POST /reading/session — уншиж өнгөрүүлсэн минут, урагшласан хуудсыг бүртгэнэ
// (Reader таб идэвхтэй үед 60 секунд тутам илгээнэ)
exports.saveSession = async (req, res) => {
  try {
    const volume = await Volume.findById(req.body.volumeId).select("_id book");

    if (!volume) {
      return res
        .status(404)
        .json({ success: false, message: "Боть олдсонгүй" });
    }

    const seconds = Math.round(Number(req.body.seconds) || 0);

    if (seconds <= 0 || seconds > 900) {
      return res
        .status(400)
        .json({ success: false, message: "Хугацааны утга буруу байна" });
    }

    const page = Math.max(1, Math.round(Number(req.body.page) || 1));
    const day = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.day || ""))
      ? String(req.body.day)
      : dayKey();

    const log = await ReadingLog.findOne({
      user: req.user.id,
      volume: volume._id,
      day,
    });

    if (log) {
      log.seconds += seconds;
      // Зөвхөн урагшласан хуудсыг "уншсан хуудас" гэж тооцно
      if (page > log.lastPage) {
        log.pages += page - log.lastPage;
        log.lastPage = page;
      }
      await log.save();
    } else {
      await ReadingLog.create({
        user: req.user.id,
        book: volume.book,
        volume: volume._id,
        day,
        seconds,
        pages: 0,
        lastPage: page,
      });
    }

    res.json({ success: true, data: { seconds, page, day } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// GET /reading/stats — сүүлийн 7 хоногийн хуудас/минут, нийт үзүүлэлт
const STREAK_MAX_DAYS = 365;

exports.getStats = async (req, res) => {
  try {
    const days = lastDayKeys(7);
    const logs = await ReadingLog.find({
      user: req.user.id,
      day: { $gte: days[0] },
    }).lean();

    const bucket = new Map(days.map((day) => [day, { seconds: 0, pages: 0 }]));

    logs.forEach((log) => {
      const entry = bucket.get(log.day);
      if (!entry) return;
      entry.seconds += log.seconds || 0;
      entry.pages += log.pages || 0;
    });

    const week = days.map((day) => {
      const entry = bucket.get(day);
      return {
        day,
        pages: entry.pages,
        minutes: Math.round(entry.seconds / 60),
      };
    });

    const [totalsAgg] = await ReadingLog.aggregate([
      {
        $match: { user: new (require("mongoose").Types.ObjectId)(req.user.id) },
      },
      {
        $group: {
          _id: null,
          seconds: { $sum: "$seconds" },
          pages: { $sum: "$pages" },
        },
      },
    ]);

    const progress = await ReadingProgress.find({ user: req.user.id }).select(
      "isCompleted",
    );

    const dayKeys = await ReadingLog.distinct("day", { user: req.user.id });
    const known = new Set(dayKeys);
    let streak = 0;

    for (let index = 0; index < STREAK_MAX_DAYS; index += 1) {
      const date = new Date();
      date.setDate(date.getDate() - index);
      if (known.has(dayKey(date))) streak += 1;
      else if (index > 0) break;
    }

    res.json({
      success: true,
      data: {
        days: week,
        today: week[week.length - 1],
        week: {
          pages: week.reduce((sum, item) => sum + item.pages, 0),
          minutes: week.reduce((sum, item) => sum + item.minutes, 0),
          activeDays: week.filter((item) => item.pages > 0 || item.minutes > 0)
            .length,
        },
        totals: {
          minutes: Math.round((totalsAgg?.seconds || 0) / 60),
          pages: totalsAgg?.pages || 0,
          volumes: progress.length,
          completed: progress.filter((item) => item.isCompleted).length,
        },
        streak,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
