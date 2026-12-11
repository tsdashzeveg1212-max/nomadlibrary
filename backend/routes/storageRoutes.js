const express = require("express");
const path = require("path");
const { getR2ObjectBuffer, isR2ObjectUrl } = require("../utils/objectStorage");

const router = express.Router();

router.get("/:folder/:filename", async (req, res) => {
  const { folder, filename } = req.params;
  const key = `${folder}/${filename}`.replace(/^\/+/, "");

  if (!/^(books|covers)$/.test(folder) || key.includes("..")) {
    return res.status(404).json({ success: false, message: "Файл олдсонгүй" });
  }

  const objectUrl = `r2://${key}`;
  if (!isR2ObjectUrl(objectUrl)) {
    return res.status(404).json({ success: false, message: "Файл олдсонгүй" });
  }

  try {
    const buffer = await getR2ObjectBuffer(objectUrl);
    if (!buffer) {
      return res
        .status(404)
        .json({ success: false, message: "Файл олдсонгүй" });
    }

    const ext = path.extname(filename).toLowerCase();
    const contentTypes = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
      ".pdf": "application/pdf",
    };

    res.setHeader(
      "Content-Type",
      contentTypes[ext] || "application/octet-stream",
    );
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.send(buffer);
  } catch (error) {
    return res.status(502).json({
      success: false,
      message: error.message || "Cloudflare R2-ээс файл уншиж чадсангүй",
    });
  }
});

module.exports = router;
