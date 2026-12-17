# III бүлэгт оруулах бодит кодын хэсгүүд

## Сонгосон кодын хэсгийн жагсаалт

1. MongoDB мэдээллийн сантай холбогдох код.
2. Mongoose ашиглан хэрэглэгчийн өгөгдлийн загвар тодорхойлох код.
3. Хэрэглэгчийн бүртгэл, нэвтрэлт болон JWT үүсгэх код.
4. JWT authentication, blocked хэрэглэгчийн статус, админ эрхийн шалгалт.
5. Номын мэдээллийг хайх, ангилах, эрэмбэлэх backend код.
6. Номын мэдээллийг frontend React component болон Library шүүлтүүрийн кодоор харуулах.
7. QPay QR үүсгэх, төлбөрийн төлөв шалгах болон Purchase бүртгэх код.
8. Администраторын хяналтын самбарыг MongoDB aggregation-аар бэлтгэх код.

---

## Кодын хэсэг №1. MongoDB мэдээллийн сантай холбогдох код

**Файлын зам:** `backend/config/db.js`

**Зориулалт:**
Express серверийг MongoDB Atlas мэдээллийн сантай холбож, холболтын үүдийг зөв удирдана. Тохиргоон дахь MONGO_URI эсвэл MONGODB_URI утгын оршихыг шалгаад, холболт амжилтгүй бол серверийг зогсоно.

**Эх код:**

```javascript
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!mongoUri) throw new Error("MONGO_URI тохиргоо олдсонгүй");

    await mongoose.connect(mongoUri);
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
```

**Кодын тайлбар:**
`connectDB` функц нь `process.env`-ийн environment variable-с MongoDB холболтын string авна. `mongoose.connect()` нь асинхрон холболт үүсгэхэд хүлээнэ. Амжилттай бол холболтын үр дүнг console-д гаргадаг. Алдаа гарвал серверийн ажиллагааг үргэлжлүүлэхгүйгээр зогсоно.

**Системд гүйцэтгэх үүрэг:**
Энэ код NomadLibrary-ийн хэрэглэгч, ном, боть, худалдан авалт, уншлагын явц болон сэтгэгдлийн өгөгдлийг MongoDB Atlas-д хадгалах холбоог хэрэгжүүлдэг.

---

## Кодын хэсэг №2. Mongoose мэдээллийн загварын бүрдэл

**Файлын зам:** `backend/models/User.js`, `backend/models/Book.js`

**Зориулалт:**
Хэрэглэгч болон номын өгөгдлийн бүтэц, өгөгдлийн төрөл, заавал бөглөх талбар, default утга болон role/status constraint-ийг тодорхойлно.

**Эх код:**

```javascript
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: false, select: false },
    googleId: { type: String, unique: true, sparse: true, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    status: { type: String, enum: ["active", "blocked"], default: "active" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
```

```javascript
const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    category: { type: String, default: "General" },
    bookType: { type: String, enum: ["single", "series"], default: "series" },
    price: { type: Number, default: 0, min: 0 },
    totalPages: { type: Number, default: 0, min: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Book", bookSchema);
```

**Кодын тайлбар:**
`mongoose.Schema` нь хадгалах талбарын төрлийг, давхардалыг, үнэ цөөнөөс бага байж болохгүйг, `role/status`-ийн зөв утгыг хязгаарлана. `timestamps: true` нь collection-д үүссэн болон шинэчлэгдсэн огноог автоматаар нэмнэ. Нууц үг болон Google ID нь query үед автоматаар буцахгүй гэж `select: false` ашигласан.

**Системд гүйцэтгэх үүрэг:**
Mongoose загвар нь хэрэглэгчийн эрх, нууцлал болон номын ангилал, үнэ, нийтлэлтийн төлөв зэрэг мэдээллийг тогтвортой хадгалах үндэс болдог.

---

## Кодын хэсэг №3. Хэрэглэгчийн бүртгэл, нэвтрэлт болон JWT үүсгэх

**Файлын зам:** `backend/controllers/authController.js`

**Зориулалт:**
Баталгаажсан имэйлийн дагуу хэрэглэгч үүсгэх, нууц үгийг bcrypt хэшээр хадгалах, нэвтрэлтийн үед bcrypt.compare ашиглан шалгаж JWT үүсгэдэг.

**Эх код:**

```javascript
const generateToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

exports.register = async (req, res) => {
  try {
    const { name, email, password, registrationToken } = req.body;
    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();

    let registration;
    try {
      registration = jwt.verify(registrationToken, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({
        success: false,
        message: "И-мэйлээ эхлээд баталгаажуулна уу",
      });
    }

    if (!name || !normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Бүх талбарыг бөглөнө үү",
      });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Нууц үг хамгийн багадаа 6 тэмдэгт байна",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Энэ email бүртгэлтэй байна",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    res.status(201).json({
      success: true,
      message: "Бүртгэл амжилттай",
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email эсвэл нууц үг буруу",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Email эсвэл нууц үг буруу",
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Бүртгэл хаагдсан байна",
      });
    }

    res.json({
      success: true,
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
```

**Кодын тайлбар:**
Нэвтрэх request нь имэйл болон нууц үгийг авна. Бүртгэл үүсэхээс өмнө registration token, талбарын заавал оруулах нөхцөл болон давхар имэйл шалгалт хийгдэнэ. Нууц үг 12 давтамжтай bcrypt хэш хэлбэрээр хадгалагдана. Нэвтрэлтийн үед bcrypt.compare хэштэй харьцуулж, blocked статус эсэхийг шалгаад, амжилттай бол 7 хоногийн хугацаатай JWT буцаана.

**Системд гүйцэтгэх үүрэг:**
Энэ код системийн хэрэглэгчийн бүртгэлийн ажиллагаа, имэйл хамгаалалт, нууц үгийн аюулгүй хадгалалт болон нэвтрэлтийн эрхийн үндэсийг бүрдүүлдэг.

---

## Кодын хэсэг №4. JWT authentication болон эрхийн шалгалт

**Файлын зам:** `backend/middleware/auth.js`

**Зориулалт:**
Authorization header-с JWT-г авч, серверийн нууц түлхүүрээр баталгаажуулж, хэрэглэгчийн эсвэл админ эрхийг шалгадаг.

**Эх код:**

```javascript
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Нэвтрэх шаардлагатай",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("role status");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Хэрэглэгч олдсонгүй",
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Бүртгэл хаагдсан байна",
      });
    }

    req.user = { id: String(user._id), role: user.role };
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token хүчингүй эсвэл хугацаа дууссан",
    });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin эрх шаардлагатай",
    });
  }
  next();
};

module.exports = { protect, adminOnly, optionalAuth };
```

**Кодын тайлбар:**
`protect` middleware нь Bearer төрлийн Authorization header-аас JWT авна. `jwt.verify`-ээр token баталгаажуулахад амжилтгүй бол 401; хэрэглэгч олдоогүй бол 401; blocked бол 403 буцаана. Амжилттай бол шалгасан хэрэглэгчийн id болон role-г request-д тавиж дараагийн controller-рүү дамжуулна. `adminOnly` нь role-ийн утга admin эсэхийг шалгадаг.

**Системд гүйцэтгэх үүрэг:**
Номын худалдан авалт, унших, сагс, админ удирдлага болон өөрийн мэдээлэл зэргийг зөвхөн зөвшөөрөгдсөн хэрэглэгчэд нээх эрхийн түвшинг хэрэгжүүлдэг.

---

## Кодын хэсэг №5. Номын мэдээллийг хайх, ангилах, эрэмбэлэх backend код

**Файлын зам:** `backend/controllers/bookController.js`

**Зориулалт:**
Номын нэр болон зохиогчоор хайлт хийж, ангилал/үнэ/ эрэмбэлэх параметрээр шүүгээд, боть болон уншигчийн тоог нэгтгэж pagination-тэй буцаана.

**Эх код:**

```javascript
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

    if (category) filter.category = category;

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 12));

    const books = await Book.find(filter).lean();
    const bookIds = books.map((book) => book._id);

    const [volumeData, readData] = await Promise.all([
      Volume.aggregate([
        { $match: { book: { $in: bookIds }, isPublished: true } },
        {
          $group: {
            _id: "$book",
            count: { $sum: 1 },
            volumes: { $push: "$$ROOT" },
          },
        },
      ]),
      ReadingProgress.aggregate([
        { $match: { book: { $in: bookIds } } },
        { $group: { _id: { book: "$book", user: "$user" } } },
        { $group: { _id: "$_id.book", readers: { $sum: 1 } } },
      ]),
    ]);

    // Боть болон уншигчийн тоог бүрт нэгтгэж, хамгийн бага үнэг тооцно.
    const volumeMap = new Map(
      volumeData.map((item) => [item._id.toString(), item]),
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
        volumeCount: volumes.length,
        volumes,
        readCount: readMap.get(book._id.toString()) || 0,
        minPrice: prices.length ? Math.min(...prices) : Number(book.price) || 0,
      };
    });

    const priced =
      price === "free"
        ? list.filter((book) => book.minPrice <= 0)
        : price === "paid"
          ? list.filter((book) => book.minPrice > 0)
          : list;

    const sorters = {
      newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      popular: (a, b) => b.readCount - a.readCount,
      "price-asc": (a, b) => a.minPrice - b.minPrice,
      "price-desc": (a, b) => b.minPrice - a.minPrice,
      title: (a, b) => String(a.title).localeCompare(String(b.title), "mn"),
    };

    const ordered = priced.sort(sorters[sort] || sorters.newest);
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
    res.status(500).json({ success: false, message: error.message });
  }
};
```

**Кодын тайлбар:**
URL-ийн query-с хайлт, ангилал, эрэмбэлэх төрөл, page болон limit утгыг авна. `search`-ийн утга title/author талбарт case-insensitive regex-р шалгагдана. `Volume.aggregate` нь номын боть тоог, `ReadingProgress.aggregate` нь номыг уншсан хэрэглэгчийн тоог олно. Ном бүрт боть мэдээлэл, хамгийн бага үнэ, уншигчийн тоог нэмэхийн дараа шүүлтүүрээр үнэ/үнэгүй гэж ангилж эрэмбэлнэ.

**Системд гүйцэтгэх үүрэг:**
Энэ кодыг ашиглан хэрэглэгч том каталогын дотор хурдан хайлт хийж, ангилал болон үнэ шүүлж, төсөөт эрэмбэлэлтээр ном сонгож чаддаг.

---

## Кодын хэсэг №6. Номын мэдээллийг React frontend дээр харуулах

**Файлын зам:** `fend/src/pages/Library.jsx`, `fend/src/components/BookCard.jsx`

**Зориулалт:**
Backendээс catalog өгөгдлийг авж, 400мс debounce-р хайлт илгээх, ангиллаар бүлэглэх, pagination болон хадгалах үйлдлийг React интерфейсээр холбодог.

**Эх код:**

```javascript
const [books, setBooks] = useState([]);
const [search, setSearch] = useState("");
const [term, setTerm] = useState("");
const [sort, setSort] = useState("newest");
const [price, setPrice] = useState("all");

useEffect(() => {
  const timer = setTimeout(() => setTerm(search.trim()), 400);
  return () => clearTimeout(timer);
}, [search]);

useEffect(() => {
  let alive = true;

  api
    .get("/books", {
      params: { search: term || undefined, sort, price, page: 1, limit: 50 },
    })
    .then((r) => {
      if (!alive) return;
      setBooks(r.data.data || []);
    });

  return () => {
    alive = false;
  };
}, [term, sort, price]);

const booksByCategory = books.reduce((groups, book) => {
  const categoryName = book.category?.trim() || "Ерөнхий";
  if (!groups.has(categoryName)) groups.set(categoryName, []);
  groups.get(categoryName).push(book);
  return groups;
}, new Map());
```

```javascript
export default function BookCard({ book, saved = false, onToggleSave }) {
  const price = lowestPriceOf(book);

  return (
    <Link to={`/books/${book._id}`} className="book-card">
      {book.image ? (
        <img
          className="book-cover"
          src={assetUrl(book.image)}
          alt={book.title}
        />
      ) : (
        <div className="placeholder-cover">NOMAD LIBRARY</div>
      )}

      <h3>{book.title}</h3>
      <p>{book.author}</p>

      {onToggleSave && (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onToggleSave(book._id);
          }}
        >
          <Bookmark size={15} />
        </button>
      )}

      <span>{price > 0 ? `${price.toLocaleString()} ₮-өөс` : "Үнэгүй"}</span>
    </Link>
  );
}
```

**Кодын тайлбар:**
Search state өөрчлөгдөх бүрт 400мс зогсож backend рүү хүсэлт илгээдэг. Эсрэг useEffect-ийн alive төгсгөл нь component устгасан дараа хуучин response UI-д нөлөөлөхөөс сэргийлнэ. Буцсан номыг ангиллаар `Map`-д бүлэглэхэд `reduce` ашигласан. `BookCard` нь нэр, зохиогч, зураг, ангилал, үнэ, хадгалсан төлөвийг харуулна.

**Системд гүйцэтгэх үүрэг:**
React дээр хэрэглэгчийн каталогийг backend API-аар динамикаар авж, хайлт, ангилал, үнэ шүүлтүүр болон номын card интерфейсийг бүрдүүлдэг.

---

## Кодын хэсэг №7. Захиалга үүсгэх ба WIRE/QPay төлбөрийн боловсруулалт

**Файлын зам:** `backend/routes/paymentRoutes.js`, `backend/controllers/purchaseController.js`

**Зориулалт:**
WIRE дээр PaymentIntent үүсгэж, QPay QR гаргаж, хэрэглэгч банкны аппликэйшнээр төлсний дараа төлбөрийн status-г шалгаж, амжилттай бол Purchase бүртгэлийг үүсгэнэ.

**Эх код:**

```javascript
router.post("/create-qpay", protect, async (req, res) => {
  try {
    const body = req.body || {};
    const amount = body.amount;

    if (!amount || Number(amount) <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Дүн оруулна уу" });
    }

    const paymentIntent = await wire.paymentIntents.create({
      amount: Math.round(Number(amount)),
      currency: "MNT",
      description: body.description || "Ном худалдан авалт",
      metadata: body.metadata || {},
    });

    const confirmedIntent = await wire.paymentIntents.confirm(
      paymentIntent.id,
      { operator: "qpay" },
    );

    res.json({ success: true, data: confirmedIntent });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Төлбөр үүсгэхэд алдаа гарлаа",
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
    res.status(500).json({ success: false, message: error.message });
  }
});
```

```javascript
const verifyWirePayment = async (paymentIntentId, expectedAmount) => {
  if (!paymentIntentId) {
    throw new Error("Төлбөрийн баталгаажуулалтын дугаар дутуу байна");
  }

  const alreadyUsed = await Purchase.findOne({
    transactionId: {
      $regex: `^${paymentIntentId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:-\\d+)?$`,
    },
  });
  if (alreadyUsed) {
    throw new Error("Энэ төлбөрийн гүйлгээ аль хэдийн ашиглагдсан байна");
  }

  const intent = await wire.paymentIntents.retrieve(paymentIntentId);
  const status = String(intent.status || "").toLowerCase();

  if (!["succeeded", "paid", "completed"].includes(status)) {
    throw new Error("Төлбөр хараахан төлөгдөөгүй байна");
  }

  if (Number(intent.amount) < Number(expectedAmount)) {
    throw new Error("Төлсөн дүн захиалгын дүнгээс дутуу байна");
  }

  return intent;
};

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

    res.status(granted ? 201 : 200).json({
      success: true,
      message: granted
        ? "Төлбөр амжилттай бүртгэгдлээ"
        : "Энэ ботийг аль хэдийн авсан байна",
      data: { purchased: true, amount: purchase.amount },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
```

**Кодын тайлбар:**
`create-qpay` endpoint нь MNT дүнгээс QPay PaymentIntent болон confirmation үүсгэнэ. Frontend 3 секундын интервалаар status endpoint-д ханддаг. Төлбөр баталгаажихад боть/номын үнэнээс купоны хөнгөлөлт хасаж төлөх дүнг тооцно. `verifyWirePayment` нь төлбөр төлөгдсөн/хангалттай дүнтэй эсэх, өмнө нь дахин ашиглагдаагүй эсэхийг шалгана. Хэрэглэгч аль хэдийн авсан бол grantVolume шинэ давхар бүртгэл үүсгэхгүй.

**Системд гүйцэтгэх үүрэг:**
Энэ урсгал нь захиалга үүсгэх, төлбөрийн төлөв баталгаажуулах, купон тооцох, нэг гүйлгээг давхар биелүүлэхээс сэргийлэх, худалдан авалт бүртгэх ажиллагааг аюулгүйгээр гүйцэтгэнэ.

---

## Кодын хэсэг №8. Администраторын удирдлагын функц

**Файлын зам:** `backend/routes/adminRoutes.js`, `backend/controllers/adminController.js`

**Зориулалт:**
Admin route-уудын өмнө JWT болон админ эрхийг шалгаж, хяналтын самбарын хэрэглэгч, ном, худалдан авалт, уншлага зэрэг статистикийг MongoDB aggregation-аар гаргана.

**Эх код:**

```javascript
router.use(protect, adminOnly);

router.get("/stats", getStats);
router.get("/users", getUsers);
router.put("/users/:id", updateUser);
router.get("/payments", getPayments);
router.put("/payments/:id", updatePayment);
router.get("/reading", getReading);
router.get("/reviews", getReviews);
router.put("/reviews/:id", updateReviewVisibility);
router.delete("/reviews/:id", deleteReview);
router.get("/coupons", getCoupons);
router.post("/coupons", createCoupon);
router.put("/coupons/:id", updateCoupon);
router.delete("/coupons/:id", deleteCoupon);
```

```javascript
const [revenueRows, signupRows, topBooks, latestUsers, latestPayments] =
  await Promise.all([
    Purchase.aggregate([
      { $match: PAID_MATCH },
      {
        $group: {
          _id: {
            year: { $year: { $ifNull: ["$paidAt", "$createdAt"] } },
            month: { $month: { $ifNull: ["$paidAt", "$createdAt"] } },
          },
          total: { $sum: "$amount" },
        },
      },
    ]),
    User.aggregate([
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          total: { $sum: 1 },
        },
      },
    ]),
    Purchase.aggregate([
      { $match: PAID_MATCH },
      {
        $group: {
          _id: "$book",
          sales: { $sum: 1 },
          revenue: { $sum: "$amount" },
        },
      },
      { $sort: { sales: -1, revenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: Book.collection.name,
          localField: "_id",
          foreignField: "_id",
          as: "bookDoc",
        },
      },
      { $unwind: { path: "$bookDoc", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          sales: 1,
          revenue: 1,
          title: "$bookDoc.title",
          author: "$bookDoc.author",
          image: "$bookDoc.image",
        },
      },
    ]),
    User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("name email avatar role status createdAt")
      .lean(),
    Purchase.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("user", "name email")
      .populate("book", "title")
      .populate("volume", "title volumeNumber")
      .lean(),
  ]);
```

**Кодын тайлбар:**
`router.use(protect, adminOnly)` нь admin route-ийн бүх endpoint-ийн өмнө JWT болон admin role шалгана. `Promise.all` дотор revenue-г сар/жилээр нэгтгэж, хэрэглэгчийн бүртгэлийг сар/жилээр тоолно, хамгийн их борлуулалттай 5 номыг `group/sort/limit`-ээр олно. Сүүлийн хэрэглэгч болон худалдан авалт жагсаалт авахад `populate`-ээр холбогдсон өгөгдлийг авна.

**Системд гүйцэтгэх үүрэг:**
Администратор системийн орлого, хэрэглэгчийн бүртгэл, шилдэг ном, төлбөрийн сүүлийн гүйлгээ болон уншлагын мэдээллийг хянах нэгтгэсэн удирдлагын интерфейсийг бүрдүүлдэг.

---

## React AuthContext дахь JWT хэрэглээ

**Файлын зам:** `fend/src/context/AuthContext.jsx`

`AuthContext` нь нэвтрэлт, бүртгэл, Google нэвтрэлт, нууц үг сэргээх, logout үйлдэлд токеныг localStorage-д хадгалж, хэрэглэгчийн мэдээллийг React context-р дамжуулна.

```javascript
const login = async (email, password) => {
  const { data } = await api.post("/auth/login", { email, password });
  localStorage.setItem("book_token", data.token);
  localStorage.setItem("book_user", JSON.stringify(data.user));
  setUser(data.user);
  return data.user;
};

function logout() {
  localStorage.removeItem("book_token");
  localStorage.removeItem("book_user");
  setUser(null);
}
```

Энэхүү хэсэг нь frontend-ийн authentication төлөвийг backend JWT хариутай холбож, application бүх component-д хэрэглэгчийн эрхийн мэдээллийг ашиглах боломж бүрдүүлдэг.

# Ашигласан эх кодын файлууд

- `backend/config/db.js`
- `backend/models/User.js`
- `backend/models/Book.js`
- `backend/controllers/authController.js`
- `backend/middleware/auth.js`
- `backend/controllers/bookController.js`
- `backend/routes/paymentRoutes.js`
- `backend/controllers/purchaseController.js`
- `backend/routes/adminRoutes.js`
- `backend/controllers/adminController.js`
- `fend/src/pages/Library.jsx`
- `fend/src/components/BookCard.jsx`
- `fend/src/context/AuthContext.jsx`

# Тайлбар дутуу эсвэл бодитоор бүрэн тайлагдаагүй функцүүд

- Google OAuth бүртгэл холбоо: кодод идэвхитэй боловч энэ тайлбарын 8 хэсэгт зөвхөн эх кодын агуулгын гол урсгалаар багтав.
- Нууц үг сэргээх OTP урсгал: authController-д бүрэн хэрэгжсэн боловч бүртгэл/нэвтрэлтийн кодтой нэгтгэн бүлэглэхдээ гол фокус болж сонгогдоогүй.
- PDF уншигч, хуудасны progress session: бодит кодод байна, гэхдээ дипломын III бүлгийн кодын 8 гол хэсэгт нь байрласангүй.
- Бэлэглэх болон сагсны бүхний цогц purchase flow: purchaseController-д хэрэгжсэн боловч дараагийн бүлэгт боть худалдан авалтын гол урсгалаар багтав.
- Сэтгэгдэл, хадгалах, annotation API: системд хэрэгжсэн боловч энэ жагсаалтад ач холбогдол өндөр 8 хэсгээс хасагдсан.

# III бүлэгт оруулах санал дараалал

1. **3.1 Системийн архитектур ба өгөгдлийн холболт** – №1 MongoDB холболт, №2 Mongoose model.
2. **3.2 Хэрэглэгчийн бүртгэл болон нэвтрэлт** – №3 auth/JWT, №4 authentication middleware.
3. **3.3 Номын каталогын backend боловсруулалт** – №5 хайлт/ангилал/эрэмбэлэлт.
4. **3.4 React frontend интерфейс** – №6 Library болон BookCard.
5. **3.5 Худалдан авалт ба төлбөр** – №7 WIRE/QPay, купон болон Purchase.
6. **3.6 Администраторын удирдлага** – №8 MongoDB aggregation dashboard.

# Нэгтгэлийн дүгнэлт

Эдгээр кодын хэсгүүд нь NomadLibrary төслийн бодит backend, frontend, database, authentication, payment болон admin удирдлагын урсгалыг академик байдлаар тайлбарлахад ашиглагдах. Нууц түлхүүр, token, `.env` утга, жинхэнэ имэйл, нууц үг зэрэг нууц мэдээлэл кодын хэсэгт оруулаагүй.
