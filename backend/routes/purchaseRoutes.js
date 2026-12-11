// const express = require("express");
// const router = express.Router();
// const { protect } = require("../middleware/auth");
// const {
//   getVolumeAccess,
//   purchaseVolume,
//   getBookAccess,
//   getMyPurchases,
//   purchaseCart,
//   purchaseBundle,
//   giftVolume,
//   validateCoupon,
// } = require("../controllers/purchaseController");

// router.get("/my", protect, getMyPurchases);
// router.get("/book/:bookId", protect, getBookAccess);
// router.get("/volume/:volumeId", protect, getVolumeAccess);
// router.post("/volume/:volumeId", protect, purchaseVolume);

// // Сагс, багц, бэлэг, промо код
// router.post("/cart", protect, purchaseCart);
// router.post("/book/:bookId/bundle", protect, purchaseBundle);
// router.post("/gift/:volumeId", protect, giftVolume);
// router.post("/coupon/validate", protect, validateCoupon);

// module.exports = router;

// const express = require("express");
// const router = express.Router();
// require("dotenv").config();
// const { protect } = require("../middleware/auth");

// const wireModule = require("@buildry-wire/wire");
// const Wire = wireModule.Wire || wireModule.default || wireModule;

// const wire = new Wire(process.env.WIRE_SECRET_KEY);

// // 1. QPay QR код үүсгэх: POST /api/payments/create-qpay
// router.post("/create-qpay", protect, async (req, res) => {
//   try {
//     const { amount, description, metadata } = req.body;

//     if (!amount || Number(amount) <= 0) {
//       return res.status(400).json({ success: false, message: "Төлбөрийн дүн буруу байна" });
//     }

//     const paymentIntent = await wire.paymentIntents.create({
//       amount: Math.round(Number(amount)),
//       currency: "MNT",
//       description: description || "Ном худалдан авалт",
//       metadata: {
//         userId: String(req.user._id),
//         ...(metadata || {}),
//       },
//     });

//     const confirmedIntent = await wire.paymentIntents.confirm(paymentIntent.id, {
//       operator: "qpay",
//     });

//     res.json({
//       success: true,
//       data: confirmedIntent,
//     });
//   } catch (error) {
//     console.error("Wire QR үүсгэх алдаа:", error);
//     res.status(500).json({
//       success: false,
//       message: error.message || "QPay QR үүсгэхэд алдаа гарлаа",
//     });
//   }
// });

// // 2. Төлбөр төлөгдсөн эсэхийг шалгах: GET /api/payments/status/:id
// router.get("/status/:id", protect, async (req, res) => {
//   try {
//     const paymentIntent = await wire.paymentIntents.retrieve(req.params.id);

//     res.json({
//       success: true,
//       id: paymentIntent.id,
//       status: paymentIntent.status,
//       amount: paymentIntent.amount,
//     });
//   } catch (error) {
//     console.error("Wire төлөв шалгах алдаа:", error);
//     res.status(500).json({
//       success: false,
//       message: error.message || "Төлөв шалгахад алдаа гарлаа",
//     });
//   }
// });

// module.exports = router;

const express = require("express");
const router = express.Router();
require("dotenv").config();
const { protect } = require("../middleware/auth");

// 1. Ном худалдан авалтын controller-ууд
const {
  getVolumeAccess,
  purchaseVolume,
  getBookAccess,
  getMyPurchases,
  purchaseCart,
  purchaseBundle,
  validateGift,
  giftVolume,
  validateCoupon,
} = require("../controllers/purchaseController");

// 2. Wire.mn төлбөрийн тохиргоо
const wireModule = require("@buildry-wire/wire");
const Wire = wireModule.Wire || wireModule.default || wireModule;
const wire = new Wire(process.env.WIRE_SECRET_KEY);

// --- ХУДАЛДАН АВАЛТ БА МИНИЙ НОМ ---
router.get("/my", protect, getMyPurchases);
router.get("/book/:bookId", protect, getBookAccess);
router.get("/volume/:volumeId", protect, getVolumeAccess);
router.post("/volume/:volumeId", protect, purchaseVolume);

// Сагс, багц, бэлэг, промо код
router.post("/cart", protect, purchaseCart);
router.post("/book/:bookId/bundle", protect, purchaseBundle);
router.post("/gift/:volumeId/validate", protect, validateGift);
router.post("/gift/:volumeId", protect, giftVolume);
router.post("/coupon/validate", protect, validateCoupon);

// --- WIRE.MN QPAY ТӨЛБӨРИЙН ЗАМУУД ---
router.post("/create-qpay", protect, async (req, res) => {
  try {
    const { amount, description, metadata } = req.body;

    if (!amount || Number(amount) <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Төлбөрийн дүн буруу байна" });
    }

    const paymentIntent = await wire.paymentIntents.create({
      amount: Math.round(Number(amount)),
      currency: "MNT",
      description: description || "Ном худалдан авалт",
      metadata: {
        userId: String(req.user._id),
        ...(metadata || {}),
      },
    });

    const confirmedIntent = await wire.paymentIntents.confirm(
      paymentIntent.id,
      {
        operator: "qpay",
      },
    );

    res.json({
      success: true,
      data: confirmedIntent,
    });
  } catch (error) {
    console.error("Wire QR үүсгэх алдаа:", error);
    res.status(500).json({
      success: false,
      message: error.message || "QPay QR үүсгэхэд алдаа гарлаа",
    });
  }
});

router.get("/status/:id", protect, async (req, res) => {
  try {
    const paymentIntent = await wire.paymentIntents.retrieve(req.params.id);

    res.json({
      success: true,
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
    });
  } catch (error) {
    console.error("Wire төлөв шалгах алдаа:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Төлөв шалгахад алдаа гарлаа",
    });
  }
});

module.exports = router;
