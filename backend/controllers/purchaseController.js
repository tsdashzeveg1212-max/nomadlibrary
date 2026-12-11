// const Purchase = require("../models/Purchase");
// const Volume = require("../models/Volume");
// const Book = require("../models/Book");
// const Coupon = require("../models/Coupon");
// const User = require("../models/User");
// const { notifyUser } = require("../utils/notify");

// const makeTxnId = () =>
//   `TXN-${Date.now().toString(36).toUpperCase()}-${Math.random()
//     .toString(36)
//     .slice(2, 7)
//     .toUpperCase()}`;

// const makeOrderId = () =>
//   `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random()
//     .toString(36)
//     .slice(2, 6)
//     .toUpperCase()}`;

// // Express 5: body-гүй POST хүсэлтэд req.body undefined ирдэг тул
// // req.body.couponCode гэж шууд уншихад унахаас сэргийлж хоосон объект авна.
// const bodyOf = (req) =>
//   req.body && typeof req.body === "object" ? req.body : {};

// // Ботийн бодит үнэ: ботийн үнэ 0 бол номын үнийг өвлөнө
// const priceOf = (volume, book) =>
//   Number(volume.price) > 0 ? Number(volume.price) : Number(book?.price) || 0;

// // Худалдан авалт олгох: шинээр үүсгэх эсвэл буцаагдсаныг сэргээнэ
// const grantVolume = async ({
//   userId,
//   volume,
//   book,
//   amount,
//   originalAmount,
//   discountAmount = 0,
//   couponCode = "",
//   orderId = "",
//   paymentMethod = "manual",
//   isGift = false,
//   giftedBy,
//   giftMessage = "",
// }) => {
//   const existing = await Purchase.findOne({ user: userId, volume: volume._id });
//   const transactionId = makeTxnId();

//   if (existing && existing.paymentStatus !== "refunded") {
//     return { purchase: existing, granted: false };
//   }

//   if (existing) {
//     existing.book = book?._id || volume.book;
//     existing.amount = amount;
//     existing.originalAmount = originalAmount ?? amount;
//     existing.discountAmount = discountAmount;
//     existing.couponCode = couponCode;
//     existing.orderId = orderId;
//     existing.paymentMethod = paymentMethod;
//     existing.paymentStatus = "paid";
//     existing.transactionId = transactionId;
//     existing.paidAt = new Date();
//     existing.refundedAt = undefined;
//     existing.isGift = isGift;
//     existing.giftedBy = isGift ? giftedBy : undefined;
//     existing.giftMessage = isGift ? giftMessage : "";
//     await existing.save();
//     return { purchase: existing, granted: true, revived: true };
//   }

//   const purchase = await Purchase.create({
//     user: userId,
//     book: book?._id || volume.book,
//     volume: volume._id,
//     amount,
//     originalAmount: originalAmount ?? amount,
//     discountAmount,
//     couponCode,
//     orderId,
//     paymentMethod,
//     paymentStatus: "paid",
//     transactionId,
//     paidAt: new Date(),
//     isGift,
//     giftedBy: isGift ? giftedBy : undefined,
//     giftMessage: isGift ? giftMessage : "",
//   });

//   return { purchase, granted: true };
// };

// const findCoupon = async (code) => {
//   const normalized = String(code || "").trim().toUpperCase();
//   if (!normalized) return null;
//   return Coupon.findOne({ code: normalized });
// };

// // Нийт дүнг боть тус бүрд пропорциональ хуваарилна
// const splitAmounts = (items, payable) => {
//   const total = items.reduce((sum, item) => sum + item.price, 0) || 1;
//   let rest = Math.max(0, Math.round(payable));

//   return items.map((item, index) => {
//     if (index === items.length - 1) {
//       return { ...item, amount: Math.max(0, rest) };
//     }

//     const amount = Math.round((item.price / total) * Math.max(0, payable));
//     rest -= amount;

//     return { ...item, amount: Math.max(0, amount) };
//   });
// };

// // GET /purchases/volume/:volumeId — энэ ботийн эрх
// exports.getVolumeAccess = async (req, res) => {
//   try {
//     const volume = await Volume.findOne({
//       _id: req.params.volumeId,
//       isPublished: true,
//     });
//     if (!volume) {
//       return res.status(404).json({ success: false, message: "Боть олдсонгүй" });
//     }

//     const purchase = await Purchase.findOne({
//       user: req.user.id,
//       volume: volume._id,
//       paymentStatus: { $ne: "refunded" },
//     });
//     const parentBook = await Book.findById(volume.book).select("price");
//     const price = priceOf(volume, parentBook);

//     res.json({
//       success: true,
//       data: {
//         purchased: Boolean(purchase),
//         requiresPayment: price > 0 && !purchase,
//         price,
//         previewPages: volume.previewPages ?? 10,
//       },
//     });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // GET /purchases/book/:bookId — аль ботиудыг авсан
// // Буцаан төлөгдсөн (refunded) худалдан авалт эрх өгөхгүй тул хасагдана
// exports.getBookAccess = async (req, res) => {
//   try {
//     const purchases = await Purchase.find({
//       user: req.user.id,
//       book: req.params.bookId,
//       paymentStatus: { $ne: "refunded" },
//     }).select("volume amount createdAt");

//     res.json({
//       success: true,
//       data: {
//         purchasedVolumeIds: purchases.map((item) => String(item.volume)),
//         totalSpent: purchases.reduce((sum, item) => sum + (item.amount || 0), 0),
//       },
//     });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // GET /purchases/my — худалдан авсан бүх боть (бэлэг орно, refunded орохгүй)
// exports.getMyPurchases = async (req, res) => {
//   try {
//     const purchases = await Purchase.find({
//       user: req.user.id,
//       paymentStatus: { $ne: "refunded" },
//     })
//       .populate({
//         path: "book",
//         select: "title author image category price",
//       })
//       .populate({
//         path: "volume",
//         select: "title volumeNumber image price pdfOriginalName previewPages",
//       })
//       .populate({ path: "giftedBy", select: "name email" })
//       .sort({ createdAt: -1 })
//       .lean();

//     const items = purchases.filter((item) => item.book && item.volume);

//     res.json({
//       success: true,
//       data: items,
//       summary: {
//         count: items.length,
//         totalSpent: items.reduce((sum, item) => sum + (item.amount || 0), 0),
//         gifts: items.filter((item) => item.isGift).length,
//       },
//     });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // POST /purchases/volume/:volumeId — нэг боть авах
// exports.purchaseVolume = async (req, res) => {
//   try {
//     const body = bodyOf(req);
//     const volume = await Volume.findOne({
//       _id: req.params.volumeId,
//       isPublished: true,
//     });
//     if (!volume) {
//       return res.status(404).json({ success: false, message: "Боть олдсонгүй" });
//     }

//     const book = await Book.findById(volume.book).select("price");
//     const price = priceOf(volume, book);

//     const coupon = await findCoupon(body.couponCode);
//     let discount = 0;

//     if (coupon) {
//       const state = coupon.isUsable(req.user.id, price);
//       if (!state.ok) {
//         return res.status(400).json({ success: false, message: state.message });
//       }
//       discount = coupon.discountFor(price);
//     }

//     const amount = Math.max(0, price - discount);

//     const { purchase, granted } = await grantVolume({
//       userId: req.user.id,
//       volume,
//       book,
//       amount,
//       originalAmount: price,
//       discountAmount: discount,
//       couponCode: coupon?.code || "",
//       paymentMethod: amount > 0 ? "manual" : "free",
//     });

//     if (coupon && granted) {
//       coupon.usedCount += 1;
//       coupon.usedBy.push(req.user.id);
//       await coupon.save();
//     }

//     res.status(granted ? 201 : 200).json({
//       success: true,
//       message: granted
//         ? "Төлбөр амжилттай бүртгэгдлээ"
//         : "Энэ ботийг аль хэдийн авсан байна",
//       data: {
//         purchased: true,
//         amount: purchase.amount,
//         originalAmount: price,
//         discount,
//         paid: amount,
//         coupon: coupon?.code || "",
//       },
//     });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // POST /purchases/cart — сагсны бүх ботийг нэг дор авах
// exports.purchaseCart = async (req, res) => {
//       success: true,
//       message: `${created.length} боть амжилттай худалдан авагдлаа`,
//       data: {
//         orderId,
//         volumes: created.map((item) => String(item.volume)),
//         total,
//         discount,
//         paid: payable,
//         coupon: coupon?.code || "",
//       },
//     });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // POST /purchases/book/:bookId/bundle — үлдсэн бүх ботиийг хөнгөлөлттэй авах
// exports.purchaseBundle = async (req, res) => {
//   try {
//     const body = bodyOf(req);
//     const book = await Book.findOne({
//       _id: req.params.bookId,
//       isPublished: true,
//     }).lean();

//     if (!book) {
//       return res.status(404).json({ success: false, message: "Ном олдсонгүй" });
//     }

//     const volumes = await Volume.find({
//       book: book._id,
//       isPublished: true,
//     }).sort({ volumeNumber: 1 });

//     const paid = volumes
//       .map((volume) => ({ volume, price: priceOf(volume, book) }))
//       .filter((item) => item.price > 0);

//     if (!paid.length) {
//       return res.status(400).json({
//         success: false,
//         message: "Энэ номд төлбөртэй боть байхгүй байна",
//       });
//     }

//     const owned = await Purchase.find({
//       user: req.user.id,
//       volume: { $in: paid.map((item) => item.volume._id) },
//       paymentStatus: { $ne: "refunded" },
//     }).select("volume");
//     const ownedSet = new Set(owned.map((item) => String(item.volume)));

//     const remaining = paid.filter((item) => !ownedSet.has(String(item.volume._id)));

//     if (!remaining.length) {
//       return res.status(400).json({
//         success: false,
//         message: "Бүх ботиийг аль хэдийн авсан байна",
//       });
//     }

//     if (remaining.length < 2) {
//       return res.status(400).json({
//         success: false,
//         message: "Багц авахын тулд дор хаяж 2 боть үлдсэн байх ёстой",
//       });
//     }

//     const total = remaining.reduce((sum, item) => sum + item.price, 0);
//     const percent = Math.min(90, Math.max(0, Number(book.bundleDiscount ?? 15) || 0));
//     const bundleDiscount = Math.round((total * percent) / 100);
//     const afterBundle = Math.max(0, total - bundleDiscount);

//     const coupon = await findCoupon(body.couponCode);
//     let couponDiscount = 0;

//     if (coupon) {
//       const state = coupon.isUsable(req.user.id, afterBundle);
//       if (!state.ok) {
//         return res.status(400).json({ success: false, message: state.message });
//       }
//       couponDiscount = coupon.discountFor(afterBundle);
//     }

//     const payable = Math.max(0, afterBundle - couponDiscount);
//     const orderId = makeOrderId();
//     const split = splitAmounts(remaining, payable);

//     for (const item of split) {
//       await grantVolume({
//         userId: req.user.id,
//         volume: item.volume,
//         book,
//         amount: item.amount,
//         originalAmount: item.price,
//         discountAmount: Math.max(0, item.price - item.amount),
//         couponCode: coupon?.code || "",
//         orderId,
//         paymentMethod: item.amount > 0 ? "manual" : "free",
//       });
//     }

//     if (coupon) {
//       coupon.usedCount += 1;
//       coupon.usedBy.push(req.user.id);
//       await coupon.save();
//     }

//     res.status(201).json({
//       success: true,
//       message: `${remaining.length} боть багцаар амжилттай авагдлаа`,
//       data: {
//         orderId,
//         volumes: remaining.map((item) => String(item.volume._id)),
//         total,
//         bundlePercent: percent,
//         bundleDiscount,
//         couponDiscount,
//         discount: bundleDiscount + couponDiscount,
//         paid: payable,
//         coupon: coupon?.code || "",
//       },
//     });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // POST /purchases/gift/:volumeId — өөр хэрэглэгчид бэлэглэх
// exports.giftVolume = async (req, res) => {
//   try {
//     const body = bodyOf(req);
//     const email = String(body.email || "").trim().toLowerCase();
//     const message = String(body.message || "").trim().slice(0, 300);

//     if (!email) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Хүлээн авагчийн email-ийг оруулна уу" });
//     }

//     const volume = await Volume.findOne({
//       _id: req.params.volumeId,
//       isPublished: true,
//     });
//     if (!volume) {
//       return res.status(404).json({ success: false, message: "Боть олдсонгүй" });
//     }

//     const book = await Book.findById(volume.book).select("price title");
//     const price = priceOf(volume, book);

//     if (price <= 0) {
//       return res.status(400).json({
//         success: false,
//         message: "Үнэгүй ботийг бэлэглэх шаардлагагүй — шууд уншиж болно",
//       });
//     }

//     const recipient = await User.findOne({ email }).select("name email");
//     if (!recipient) {
//       return res.status(404).json({
//         success: false,
//         message: "Энэ email-ээр бүртгэлтэй хэрэглэгч олдсонгүй",
//       });
//     }

//     if (String(recipient._id) === String(req.user.id)) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Өөртөө бэлэглэх боломжгүй" });
//     }

//     const { purchase, granted } = await grantVolume({
//       userId: recipient._id,
//       volume,
//       book,
//       amount: price,
//       originalAmount: price,
//       paymentMethod: "manual",
//       isGift: true,
//       giftedBy: req.user.id,
//       giftMessage: message,
//     });

//     if (!granted) {
//       return res.status(400).json({
//         success: false,
//         message: "Энэ хэрэглэгч уг ботийг аль хэдийн авсан байна",
//       });
//     }

//     // Хүлээн авагчид нэвтрэх үед харагдах мэдэгдэл үүсгэнэ
//     const sender = await User.findById(req.user.id).select("name");
//     await notifyUser(recipient._id, {
//       type: "gift",
//       title: "Танд бэлэг ном ирлээ",
//       message: `${sender?.name || "Нэгэн уншигч"} танд "${volume.title}" ботийг бэлэглэлээ.${
//         message ? ` “${message}”` : ""
//       }`,
//       link: `/books/${volume.book}`,
//       book: volume.book,
//       volume: volume._id,
//       actor: req.user.id,
//     });

//     res.status(201).json({
//       success: true,
//       message: `"${volume.title}" бэлэглэгдлээ`,
//       data: {
//         purchase: purchase._id,
//         amount: purchase.amount,
//         recipient: { name: recipient.name, email: recipient.email },
//       },
//     });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

// // POST /purchases/coupon/validate — промо кодыг шалгах
// exports.validateCoupon = async (req, res) => {
//   try {
//     const body = bodyOf(req);
//     const amount = Math.max(0, Number(body.amount) || 0);
//     const coupon = await findCoupon(body.code);

//     if (!coupon) {
//       return res
//         .status(404)
//         .json({ success: false, message: "Промо код олдсонгүй" });
//     }

//     const state = coupon.isUsable(req.user.id, amount);
//     if (!state.ok) {
//       return res.status(400).json({ success: false, message: state.message });
//     }

//     const discount = coupon.discountFor(amount);

//     res.json({
//       success: true,
//       data: {
//         code: coupon.code,
//         description: coupon.description,
//         type: coupon.type,
//         value: coupon.value,
//         discount,
//         total: Math.max(0, amount - discount),
//       },
//     });
//   } catch (error) {
//     res.status(400).json({ success: false, message: error.message });
//   }
// };

require("dotenv").config();
const Purchase = require("../models/Purchase");
const Volume = require("../models/Volume");
const Book = require("../models/Book");
const Coupon = require("../models/Coupon");
const User = require("../models/User");
const { notifyUser } = require("../utils/notify");

const wireModule = require("@buildry-wire/wire");
const Wire = wireModule.Wire || wireModule.default || wireModule;
const wire = new Wire(process.env.WIRE_SECRET_KEY);

const makeTxnId = () =>
  `TXN-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase()}`;

const makeOrderId = () =>
  `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

// Express 5: body-гүй POST хүсэлтэд req.body undefined ирдэг тул
// req.body.couponCode гэж шууд уншихад унахаас сэргийлж хоосон объект авна.
const bodyOf = (req) =>
  req.body && typeof req.body === "object" ? req.body : {};

// Ботийн бодит үнэ: ботийн үнэ 0 бол номын үнийг өвлөнө
const priceOf = (volume, book) =>
  Number(volume.price) > 0 ? Number(volume.price) : Number(book?.price) || 0;

// Wire.mn-ээс төлбөр төлөгдсөнийг баталгаажуулах функц
const verifyWirePayment = async (paymentIntentId, expectedAmount) => {
  const intentId = String(paymentIntentId || "").trim();
  if (!intentId) {
    throw new Error(
      "Төлбөрийн баталгаажуулалтын дугаар (paymentIntentId) дутуу байна",
    );
  }

  // Нэг гүйлгээний ID-гаар олон дахин ном авахаас сэргийлэх
  const escaped = intentId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const alreadyUsed = await Purchase.findOne({
    transactionId: { $regex: `^${escaped}(?:-\\d+)?$` },
  });
  if (alreadyUsed) {
    throw new Error("Энэ төлбөрийн гүйлгээ аль хэдийн ашиглагдсан байна");
  }

  const intent = await wire.paymentIntents.retrieve(intentId);
  const status = String(intent.status || "").toLowerCase();
  const isPaid = ["succeeded", "paid", "completed"].includes(status);

  if (!isPaid) {
    throw new Error("Төлбөр хараахан төлөгдөөгүй байна");
  }

  if (Number(intent.amount) < Number(expectedAmount)) {
    throw new Error("Төлсөн дүн захиалгын дүнгээс дутуу байна");
  }

  return intent;
};

// Худалдан авалт олгох: шинээр үүсгэх эсвэл буцаагдсаныг сэргээнэ
const grantVolume = async ({
  userId,
  volume,
  book,
  amount,
  originalAmount,
  discountAmount = 0,
  couponCode = "",
  orderId = "",
  paymentMethod = "qpay",
  customTransactionId = "",
  isGift = false,
  giftedBy,
  giftMessage = "",
}) => {
  const existing = await Purchase.findOne({ user: userId, volume: volume._id });
  const transactionId = customTransactionId || makeTxnId();

  if (existing && existing.paymentStatus !== "refunded") {
    return { purchase: existing, granted: false };
  }

  if (existing) {
    existing.book = book?._id || volume.book;
    existing.amount = amount;
    existing.originalAmount = originalAmount ?? amount;
    existing.discountAmount = discountAmount;
    existing.couponCode = couponCode;
    existing.orderId = orderId;
    existing.paymentMethod = paymentMethod;
    existing.paymentStatus = "paid";
    existing.transactionId = transactionId;
    existing.paidAt = new Date();
    existing.refundedAt = undefined;
    existing.isGift = isGift;
    existing.giftedBy = isGift ? giftedBy : undefined;
    existing.giftMessage = isGift ? giftMessage : "";
    await existing.save();
    return { purchase: existing, granted: true, revived: true };
  }

  const purchase = await Purchase.create({
    user: userId,
    book: book?._id || volume.book,
    volume: volume._id,
    amount,
    originalAmount: originalAmount ?? amount,
    discountAmount,
    couponCode,
    orderId,
    paymentMethod,
    paymentStatus: "paid",
    transactionId,
    paidAt: new Date(),
    isGift,
    giftedBy: isGift ? giftedBy : undefined,
    giftMessage: isGift ? giftMessage : "",
  });

  return { purchase, granted: true };
};

const findCoupon = async (code) => {
  const normalized = String(code || "")
    .trim()
    .toUpperCase();
  if (!normalized) return null;
  return Coupon.findOne({ code: normalized });
};

exports.validateGift = async (req, res) => {
  try {
    const email = String(bodyOf(req).email || "")
      .trim()
      .toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Зөв и-мэйл хаяг оруулна уу",
      });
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

    const book = await Book.findById(volume.book).select("price title");
    const amount = priceOf(volume, book);
    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Үнэгүй ботийг бэлэглэх шаардлагагүй — шууд уншиж болно",
      });
    }

    const recipient = await User.findOne({ email }).select("name email");
    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: "Энэ и-мэйлээр бүртгэлтэй хэрэглэгч олдсонгүй",
      });
    }
    if (String(recipient._id) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: "Өөртөө бэлэглэх боломжгүй",
      });
    }

    const existingPurchase = await Purchase.findOne({
      user: recipient._id,
      volume: volume._id,
      paymentStatus: { $ne: "refunded" },
    });
    if (existingPurchase) {
      return res.status(409).json({
        success: false,
        message: "Хүлээн авагч энэ ботийг аль хэдийн авсан байна",
      });
    }

    return res.json({
      success: true,
      data: {
        amount,
        recipient: { name: recipient.name, email: recipient.email },
      },
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// Нийт дүнг боть тус бүрд пропорциональ хуваарилна
const splitAmounts = (items, payable) => {
  const total = items.reduce((sum, item) => sum + item.price, 0) || 1;
  let rest = Math.max(0, Math.round(payable));

  return items.map((item, index) => {
    if (index === items.length - 1) {
      return { ...item, amount: Math.max(0, rest) };
    }

    const amount = Math.round((item.price / total) * Math.max(0, payable));
    rest -= amount;

    return { ...item, amount: Math.max(0, amount) };
  });
};

// GET /purchases/volume/:volumeId — энэ ботийн эрх
exports.getVolumeAccess = async (req, res) => {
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

    const purchase = await Purchase.findOne({
      user: req.user.id,
      volume: volume._id,
      paymentStatus: { $ne: "refunded" },
    });
    const parentBook = await Book.findById(volume.book).select("price");
    const price = priceOf(volume, parentBook);

    res.json({
      success: true,
      data: {
        purchased: Boolean(purchase),
        requiresPayment: price > 0 && !purchase,
        price,
        previewPages: volume.previewPages ?? 10,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// GET /purchases/book/:bookId — аль ботиудыг авсан
// Буцаан төлөгдсөн (refunded) худалдан авалт эрх өгөхгүй тул хасагдана
exports.getBookAccess = async (req, res) => {
  try {
    const purchases = await Purchase.find({
      user: req.user.id,
      book: req.params.bookId,
      paymentStatus: { $ne: "refunded" },
    }).select("volume amount createdAt");

    res.json({
      success: true,
      data: {
        purchasedVolumeIds: purchases.map((item) => String(item.volume)),
        totalSpent: purchases.reduce(
          (sum, item) => sum + (item.amount || 0),
          0,
        ),
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// GET /purchases/my — худалдан авсан бүх боть (бэлэг орно, refunded орохгүй)
exports.getMyPurchases = async (req, res) => {
  try {
    const purchases = await Purchase.find({
      user: req.user.id,
      paymentStatus: { $ne: "refunded" },
    })
      .populate({
        path: "book",
        select: "title author image category price",
      })
      .populate({
        path: "volume",
        select: "title volumeNumber image price pdfOriginalName previewPages",
      })
      .populate({ path: "giftedBy", select: "name email" })
      .sort({ createdAt: -1 })
      .lean();

    const items = purchases.filter((item) => item.book && item.volume);

    res.json({
      success: true,
      data: items,
      summary: {
        count: items.length,
        totalSpent: items.reduce((sum, item) => sum + (item.amount || 0), 0),
        gifts: items.filter((item) => item.isGift).length,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// POST /purchases/volume/:volumeId — нэг боть авах
exports.purchaseVolume = async (req, res) => {
  try {
    const body = bodyOf(req);
    const volume = await Volume.findOne({
      _id: req.params.volumeId,
      isPublished: true,
    });
    if (!volume) {
      return res
        .status(404)
        .json({ success: false, message: "Боть олдсонгүй" });
    }

    const book = await Book.findById(volume.book).select("price");
    const price = priceOf(volume, book);

    const coupon = await findCoupon(body.couponCode);
    let discount = 0;

    if (coupon) {
      const state = coupon.isUsable(req.user.id, price);
      if (!state.ok) {
        return res.status(400).json({ success: false, message: state.message });
      }
      discount = coupon.discountFor(price);
    }

    const amount = Math.max(0, price - discount);

    let verifiedTxnId = "";
    if (amount > 0) {
      const intent = await verifyWirePayment(body.paymentIntentId, amount);
      verifiedTxnId = intent.id;
    }

    const { purchase, granted } = await grantVolume({
      userId: req.user.id,
      volume,
      book,
      amount,
      originalAmount: price,
      discountAmount: discount,
      couponCode: coupon?.code || "",
      paymentMethod: amount > 0 ? "qpay" : "free",
      customTransactionId: verifiedTxnId,
    });

    if (coupon && granted) {
      coupon.usedCount += 1;
      coupon.usedBy.push(req.user.id);
      await coupon.save();
    }

    res.status(granted ? 201 : 200).json({
      success: true,
      message: granted
        ? "Төлбөр амжилттай бүртгэгдлээ"
        : "Энэ ботийг аль хэдийн авсан байна",
      data: {
        purchased: true,
        amount: purchase.amount,
        originalAmount: price,
        discount,
        paid: amount,
        coupon: coupon?.code || "",
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// POST /purchases/cart — сагсны бүх ботийг нэг дор авах
exports.purchaseCart = async (req, res) => {
  try {
    const body = bodyOf(req);
    const ids = [
      ...new Set(
        (Array.isArray(body.volumeIds) ? body.volumeIds : []).map(String),
      ),
    ].slice(0, 20);

    if (!ids.length) {
      return res
        .status(400)
        .json({ success: false, message: "Сагс хоосон байна" });
    }

    const volumes = await Volume.find({
      _id: { $in: ids },
      isPublished: true,
    }).populate("book", "price title");

    if (!volumes.length) {
      return res
        .status(400)
        .json({ success: false, message: "Сагсанд хүчинтэй боть байхгүй" });
    }

    const owned = await Purchase.find({
      user: req.user.id,
      volume: { $in: volumes.map((volume) => volume._id) },
      paymentStatus: { $ne: "refunded" },
    }).select("volume");
    const ownedSet = new Set(owned.map((item) => String(item.volume)));
    const items = volumes
      .filter((volume) => !ownedSet.has(String(volume._id)))
      .map((volume) => ({
        volume,
        book: volume.book,
        price: priceOf(volume, volume.book),
      }));
    if (!items.length) {
      return res.status(400).json({
        success: false,
        message: "Сонгосон ботиудыг аль хэдийн авсан байна",
      });
    }
    const total = items.reduce((sum, item) => sum + item.price, 0);
    const coupon = await findCoupon(body.couponCode);
    let discount = 0;
    if (coupon) {
      const state = coupon.isUsable(req.user.id, total);
      if (!state.ok) {
        return res.status(400).json({ success: false, message: state.message });
      }
      discount = coupon.discountFor(total);
    }
    const payable = Math.max(0, total - discount);
    let verifiedIntentId = "";
    if (payable > 0) {
      const intent = await verifyWirePayment(body.paymentIntentId, payable);
      verifiedIntentId = intent.id;
    }
    const orderId = makeOrderId();
    const split = splitAmounts(items, payable);
    const created = [];
    for (let i = 0; i < split.length; i++) {
      const item = split[i];
      const { purchase, granted } = await grantVolume({
        userId: req.user.id,
        volume: item.volume,
        book: item.book,
        amount: item.amount,
        originalAmount: item.price,
        discountAmount: Math.max(0, item.price - item.amount),
        couponCode: coupon?.code || "",
        orderId,
        paymentMethod: item.amount > 0 ? "qpay" : "free",
        customTransactionId: verifiedIntentId
          ? `${verifiedIntentId}-${i + 1}`
          : "",
      });
      if (granted)
        created.push({ volume: item.volume._id, purchase: purchase._id });
    }
    if (coupon && created.length) {
      coupon.usedCount += 1;
      coupon.usedBy.push(req.user.id);
      await coupon.save();
    }
    res.status(201).json({
      success: true,
      message: `${created.length} боть амжилттай худалдан авагдлаа`,
      data: {
        orderId,
        volumes: created.map((item) => String(item.volume)),
        total,
        discount,
        paid: payable,
        coupon: coupon?.code || "",
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
// POST /purchases/book/:bookId/bundle — үлдсэн бүх ботийг хөнгөлөлттэй авах
exports.purchaseBundle = async (req, res) => {
  try {
    const body = bodyOf(req);
    const book = await Book.findOne({
      _id: req.params.bookId,
      isPublished: true,
    }).lean();
    if (!book) {
      return res.status(404).json({ success: false, message: "Ном олдсонгүй" });
    }
    const volumes = await Volume.find({
      book: book._id,
      isPublished: true,
    }).sort({ volumeNumber: 1 });
    const paid = volumes
      .map((volume) => ({ volume, price: priceOf(volume, book) }))
      .filter((item) => item.price > 0);
    if (!paid.length) {
      return res.status(400).json({
        success: false,
        message: "Энэ номд төлбөртэй боть байхгүй байна",
      });
    }
    const owned = await Purchase.find({
      user: req.user.id,
      volume: { $in: paid.map((item) => item.volume._id) },
      paymentStatus: { $ne: "refunded" },
    }).select("volume");
    const ownedSet = new Set(owned.map((item) => String(item.volume)));
    const remaining = paid.filter(
      (item) => !ownedSet.has(String(item.volume._id)),
    );
    if (!remaining.length) {
      return res.status(400).json({
        success: false,
        message: "Бүх ботийг аль хэдийн авсан байна",
      });
    }
    if (remaining.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Багц авахын тулд дор хаяж 2 боть үлдсэн байх ёстой",
      });
    }
    const total = remaining.reduce((sum, item) => sum + item.price, 0);
    const percent = Math.min(
      90,
      Math.max(0, Number(book.bundleDiscount ?? 15) || 0),
    );
    const bundleDiscount = Math.round((total * percent) / 100);
    const afterBundle = Math.max(0, total - bundleDiscount);
    const coupon = await findCoupon(body.couponCode);
    let couponDiscount = 0;
    if (coupon) {
      const state = coupon.isUsable(req.user.id, afterBundle);
      if (!state.ok) {
        return res.status(400).json({ success: false, message: state.message });
      }
      couponDiscount = coupon.discountFor(afterBundle);
    }
    const payable = Math.max(0, afterBundle - couponDiscount);
    let verifiedIntentId = "";
    if (payable > 0) {
      const intent = await verifyWirePayment(body.paymentIntentId, payable);
      verifiedIntentId = intent.id;
    }
    const orderId = makeOrderId();
    const split = splitAmounts(remaining, payable);
    for (let i = 0; i < split.length; i++) {
      const item = split[i];
      await grantVolume({
        userId: req.user.id,
        volume: item.volume,
        book,
        amount: item.amount,
        originalAmount: item.price,
        discountAmount: Math.max(0, item.price - item.amount),
        couponCode: coupon?.code || "",
        orderId,
        paymentMethod: item.amount > 0 ? "qpay" : "free",
        customTransactionId: verifiedIntentId
          ? `${verifiedIntentId}-${i + 1}`
          : "",
      });
    }
    if (coupon) {
      coupon.usedCount += 1;
      coupon.usedBy.push(req.user.id);
      await coupon.save();
    }
    res.status(201).json({
      success: true,
      message: `${remaining.length} боть багцаар амжилттай авагдлаа`,
      data: {
        orderId,
        volumes: remaining.map((item) => String(item.volume._id)),
        total,
        bundlePercent: percent,
        bundleDiscount,
        couponDiscount,
        discount: bundleDiscount + couponDiscount,
        paid: payable,
        coupon: coupon?.code || "",
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
// POST /purchases/gift/:volumeId — өөр хэрэглэгчид бэлэглэх
exports.giftVolume = async (req, res) => {
  try {
    const body = bodyOf(req);
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const message = String(body.message || "")
      .trim()
      .slice(0, 300);
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Хүлээн авагчийн email-ийг оруулна уу",
      });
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
    const book = await Book.findById(volume.book).select("price title");
    const price = priceOf(volume, book);
    if (price <= 0) {
      return res.status(400).json({
        success: false,
        message: "Үнэгүй ботийг бэлэглэх шаардлагагүй — шууд уншиж болно",
      });
    }
    const recipient = await User.findOne({ email }).select("name email");
    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: "Энэ email-ээр бүртгэлтэй хэрэглэгч олдсонгүй",
      });
    }
    if (String(recipient._id) === String(req.user.id)) {
      return res
        .status(400)
        .json({ success: false, message: "Өөртөө бэлэглэх боломжгүй" });
    }
    const intent = await verifyWirePayment(body.paymentIntentId, price);
    const { purchase, granted } = await grantVolume({
      userId: recipient._id,
      volume,
      book,
      amount: price,
      originalAmount: price,
      paymentMethod: "qpay",
      customTransactionId: intent.id,
      isGift: true,
      giftedBy: req.user.id,
      giftMessage: message,
    });
    if (!granted) {
      return res.status(400).json({
        success: false,
        message: "Энэ хэрэглэгч уг ботийг аль хэдийн авсан байна",
      });
    }
    // Хүлээн авагчид нэвтрэх үед харагдах мэдэгдэл үүсгэнэ
    const sender = await User.findById(req.user.id).select("name");
    await notifyUser(recipient._id, {
      type: "gift",
      title: "Танд бэлэг ном ирлээ",
      message: `${sender?.name || "Нэгэн уншигч"} танд "${volume.title}" ботийг бэлэглэлээ.${message ? `“${message}”` : ""}`,
      link: `/books/${volume.book}`,
      book: volume.book,
      volume: volume._id,
      actor: req.user.id,
    });
    res.status(201).json({
      success: true,
      message: `${volume.title} бэлэглэгдлээ`,
      data: {
        purchase: purchase._id,
        amount: purchase.amount,
        recipient: { name: recipient.name, email: recipient.email },
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
// POST /purchases/coupon/validate — промо кодыг шалгах
exports.validateCoupon = async (req, res) => {
  try {
    const body = bodyOf(req);
    const amount = Math.max(0, Number(body.amount) || 0);
    const coupon = await findCoupon(body.code);
    if (!coupon) {
      return res
        .status(404)
        .json({ success: false, message: "Промо код олдсонгүй" });
    }
    const state = coupon.isUsable(req.user.id, amount);
    if (!state.ok) {
      return res.status(400).json({ success: false, message: state.message });
    }
    const discount = coupon.discountFor(amount);
    res.json({
      success: true,
      data: {
        code: coupon.code,
        description: coupon.description,
        type: coupon.type,
        value: coupon.value,
        discount,
        total: Math.max(0, amount - discount),
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
