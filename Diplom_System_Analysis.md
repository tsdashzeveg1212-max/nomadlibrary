# Системийн шинжилгээ: Nomad Library

## 1. Системийн ерөнхий танилцуулга

- Nomad Library нь номын каталог, худалдан авалт, цахим уншлагын явцыг удирдах вэб систем юм. Системд зочин, бүртгэлтэй хэрэглэгч, админ зэрэг гүйлгээнд оролцогч actor оролцоно.

Технологийн орчин:

- Frontend: React, Vite — Vercel дээр байршуулна
- Backend: Node.js, Express — Render дээр байршуулна
- Database: MongoDB Atlas
- Номын PDF файл: Cloudflare R2 object storage
- Source control: GitHub
- Хэрэв CDN/домайн ашигласан бол Cloudflare

## 2. Use case диаграмм

```mermaid
flowchart LR
    Guest([Зочин])
    User([Бүртгэлтэй хэрэглэгч])
    Admin([Админ])

    subgraph Nomad Library
        UC1[Номын сан харах]
        UC2[Ном хайх]
        UC3[Номын дэлгэрэнгүй харах]
        UC4[Бүртгүүлэх / нэвтрэх]
        UC5[Хадгалах]
        UC6[Сагсанд нэмэх]
        UC7[Боть худалдан авах]
        UC8[Бэлэглэх]
        UC9[Купон хэрэглэх]
        UC10[Ном унших]
        UC11[Уншлагын явц хадгалах]
        UC12[Тэмдэглэл үлдээх]
        UC13[Шүүмж бичих / санал өгөх]
        UC14[Мэдэгдэл харах]
        UC15[Ном, боть удирдах]
        UC16[Хэрэглэгч удирдах]
        UC17[Төлбөрийн түүх харах]
        UC18[Купон удирдах]
        UC19[Шүүмж/мэдүүлэг удирдах]
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Guest --> UC4

    User --> UC1
    User --> UC2
    User --> UC3
    User --> UC5
    User --> UC6
    User --> UC7
    User --> UC8
    User --> UC9
    User --> UC10
    User --> UC11
    User --> UC12
    User --> UC13
    User --> UC14

    Admin --> UC15
    Admin --> UC16
    Admin --> UC17
    Admin --> UC18
    Admin --> UC19

    UC7 -. include .-> UC9
    UC8 -. include .-> UC7
    UC10 -. include .-> UC11
```

## 3. Class диаграмм

```mermaid
classDiagram
    class User {
        +ObjectId _id
        +String name
        +String email
        +String password
        +String googleId
        +String role
        +String status
        +register()
        +login()
        +updateProfile()
    }

    class Book {
        +ObjectId _id
        +String title
        +String author
        +String description
        +String category
        +String bookType
        +Number price
        +Boolean isPublished
    }

    class Volume {
        +ObjectId _id
        +ObjectId book
        +Number volumeNumber
        +String title
        +String pdfUrl
        +Number price
        +Number previewPages
        +Boolean isPublished
    }

    class Purchase {
        +ObjectId _id
        +ObjectId user
        +ObjectId book
        +ObjectId volume
        +Number amount
        +String paymentStatus
        +String paymentMethod
        +Boolean isGift
        +String couponCode
    }

    class ReadingProgress {
        +ObjectId _id
        +ObjectId user
        +ObjectId book
        +ObjectId volume
        +Number currentPage
        +Number totalPages
        +Boolean isCompleted
    }

    class ReadingLog {
        +ObjectId _id
        +ObjectId user
        +ObjectId volume
        +Date startedAt
        +Date lastReadAt
    }

    class Annotation {
        +ObjectId _id
        +ObjectId user
        +ObjectId volume
        +Number page
        +String text
        +String selectedText
        +String color
    }

    class Review {
        +ObjectId _id
        +ObjectId user
        +ObjectId book
        +Number rating
        +String comment
        +Boolean isVisible
    }

    class SavedBook {
        +ObjectId _id
        +ObjectId user
        +ObjectId book
    }

    class Notification {
        +ObjectId _id
        +ObjectId user
        +String title
        +String message
        +String type
        +Boolean isRead
    }

    class Coupon {
        +ObjectId _id
        +String code
        +Number discountPercent
        +Number discountAmount
        +Date expiresAt
        +Boolean isActive
        +isUsable()
        +discountFor()
    }

    Book "1" *-- "many" Volume
    User "1" -- "many" Purchase
    Book "1" -- "many" Purchase
    Volume "1" -- "many" Purchase
    User "1" -- "many" ReadingProgress
    Volume "1" -- "many" ReadingProgress
    User "1" -- "many" Annotation
    Volume "1" -- "many" Annotation
    User "1" -- "many" Review
    Book "1" -- "many" Review
    User "1" -- "many" SavedBook
    Book "1" -- "many" SavedBook
    User "1" -- "many" Notification
```

## 4. Объектын диаграмм

### 4.1 Худалдан авалтын объектын байдал

```mermaid
classDiagram
    direction LR
    class user1 {
        <<User>>
        _id = u1001
        name = "Бат"
        role = "user"
    }
    class book1 {
        <<Book>>
        _id = b2001
        title = "Номын нэр"
        bookType = "series"
    }
    class volume1 {
        <<Volume>>
        _id = v3001
        volumeNumber = 1
        price = 15000
    }
    class purchase1 {
        <<Purchase>>
        _id = p4001
        amount = 13500
        paymentStatus = "paid"
        couponCode = "BOOK10"
    }
    class progress1 {
        <<ReadingProgress>>
        currentPage = 42
        totalPages = 120
        isCompleted = false
    }

    user1 --> purchase1
    book1 --> volume1
    volume1 --> purchase1
    user1 --> progress1
    volume1 --> progress1
```

## 5. Sequence диаграмм

### 5.1 Нэвтрэх процесс

```mermaid
sequenceDiagram
    actor H as Хэрэглэгч
    participant F as Frontend
    participant A as Auth API
    participant DB as MongoDB Atlas

    H->>F: И-мэйл болон нууц үг оруулна
    F->>A: POST /api/auth/login
    A->>DB: И-мэйлээр хэрэглэгч хайх
    DB-->>A: Хэрэглэгчийн мэдээлэл
    A->>A: Нууц үг/статус шалгах
    alt Амжилттай
        A-->>F: JWT token
        F-->>H: Нүүр/сан руу шилжих
    else Амжилтгүй
        A-->>F: 401 алдааны хариу
        F-->>H: Алдаа харуулах
    end
```

### 5.2 Боть худалдан авах процесс

```mermaid
sequenceDiagram
    actor H as Хэрэглэгч
    participant F as Frontend
    participant P as Purchase API
    participant DB as MongoDB Atlas
    participant PG as Төлбөрийн систем

    H->>F: Худалдан авах товч дарах
    F->>P: POST /api/purchases/volume/:volumeId
    P->>DB: Боть болон үнэ хайх
    P->>DB: Купоны үнэлгээ хийх
    P->>PG: Төлбөр үүсгэх
    PG-->>P: Төлбөрийн төлөв
    P->>DB: Purchase бүртгэх
    P->>DB: Мэдэгдэл үүсгэх
    P-->>F: Амжилттай хариу
    F-->>H: Номын санг шинэчлэх
```

### 5.3 Ном унших процесс

```mermaid
sequenceDiagram
    actor H as Хэрэглэгч
    participant F as Frontend
    participant R as Reading API
    participant DB as MongoDB Atlas
    participant R2 as Cloudflare R2

    H->>F: Номын боть сонгох
    F->>R: GET /api/purchases/volume/:volumeId
    R->>DB: Худалдан авалтын эрх шалгах
    alt Эрхтэй
        R-->>F: Унших эрх + file token
        F->>R: GET /api/reading/file/:volumeId
        R2->>R2: PDF объект авах
        R2-->>R: PDF stream
        R-->>F: PDF агуулга
        F-->>H: PDF уншигч нээгдэнэ
        H->>F: Хуудас шилжүүлэх
        F->>R: POST /api/reading/progress
        R->>DB: ReadingProgress хадгалах
    else Эрхгүй
        R-->>F: Preview/token мэдээлэл
        F-->>H: Preview хэсгийг харах
    end
```

## 6. Activity диаграмм

### 6.1 Худалдан авалт ба уран унших үндсэн процесс

```mermaid
flowchart TD
    A([Эхлэх]) --> B[Номын дэлгэрэнгүй хуудас нээх]
    B --> C{Нэвтэрсэн үү?}
    C -- Үгүй --> D[Нэвтрэх хуудас]
    D --> E{Нэвтрэлт амжилттай юу?}
    E -- Үгүй --> D
    E -- Тийм --> F[Боть сонгох]
    C -- Тийм --> F

    F --> G{Номын үнийн үнэ 0-ээс их үү?}
    G -- Үгүй --> H[Үнэгүй эрх олгох]
    G -- Тийм --> I{Аль хэдийн авсан уу?}
    I -- Тийм --> J[Унших эрх олгох]
    I -- Үгүй --> K[Купон/хөнгөлөлт шалгах]
    K --> L[Төлбөр үүсгэх]
    L --> M{Төлбөр амжилттай юу?}
    M -- Үгүй --> N[Алдаа харуулах]
    M -- Тийм --> O[Purchase хадгалах]
    O --> J

    H --> J
    J --> P[PDF файл авах]
    P --> Q{Cloudflare R2 файл олдсон уу?}
    Q -- Тийм --> R[PDF уншигч нээх]
    Q -- Үгүй --> S[Файлын алдаа харуулах]
    R --> T[Хуудас солих / тэмдэглэл үлдээх]
    T --> U[ReadingProgress хадгалах]
    U --> V([Дуусгах])
    N --> V
    S --> V
```

## 7. Системийн deployment урсгал

```mermaid
flowchart LR
    User[Хэрэглэгч]
    Vercel[Vercel: React/Frontend]
    GitHub[GitHub: Source repository]
    Render[Render: Express API]
    Atlas[MongoDB Atlas]
    R2[Cloudflare R2: PDF/image]

    GitHub -->|CI/CD Deploy| Vercel
    GitHub -->|CI/CD Deploy| Render
    User --> Vercel
    Vercel -->|HTTPS API request| Render
    Render --> Atlas
    Render --> R2
    User -->|R2 object stream via backend| R2
```

## 8. Word-д оруулах зөвлөмж

Mermaid диаграммыг Word-д шууд харагдуулах боломжгүй учир:

1. VS Code Mermaid Preview эсвэл mermaid.live дээр диаграммыг нээнэ.
2. PNG/SVG format-р export хийнэ.
3. `Diplom_System_Analysis.doc` файлд харгалзах хэсэгт зургийг байрлуулна.
4. Үүсгэсэн `.doc` файлыг Microsoft Word-д нээнэ, зөвхөн шаардлагатай хэсгээс хадгална.

## 9. Товчилсон үгийн жагсаалт

| Товчилсон үг | Тайлбар                                                                    |
| ------------ | -------------------------------------------------------------------------- |
| API          | Application Programming Interface — систем хоорондын интерфейс             |
| JWT          | JSON Web Token — хэрэглэгчийн танилтын токен                               |
| PDF          | Portable Document Format — зөөврийн баримт бичгийн формат                  |
| R2           | Cloudflare R2 object storage үйлчилгээ                                     |
| CDN          | Content Delivery Network — агуулга түгээх сүлжээ                           |
| CI/CD        | Continuous Integration/Continuous Deployment — тасралтгүй интеграц/хүргэлт |
| CRUD         | Create, Read, Update, Delete — өгөгдөлд хийх үндсэн үйлдэл                 |
| OAuth        | Нэвтрэх болон зөвшөөрөл олгох стандарт протокол                            |
| OTP          | One-Time Password — нэг удаагийн нууц үг                                   |
| ObjectId     | MongoDB өгөгдлийн бичлэгийн уникал таних код                               |
| REST         | Representational State Transfer — REST API архитектурын хэв маяг           |

## 10. Гадаад үгийн тайлбар

| Үг             | Тайлбар                                                |
| -------------- | ------------------------------------------------------ |
| Actor          | Системтэй харилцдаг хэрэглэгч эсвэл гадны байгууллага  |
| Use case       | Системийн хэрэглэгчийн үйл ажиллагааны үе              |
| Frontend       | Хэрэглэгчийн browser-д ажиллах интерфейс               |
| Backend        | Сервер талд ажиллах бизнес логик ба өгөгдлийн үйлдэл   |
| Endpoint       | API-ийн тодорхой хаяг/функц                            |
| Object storage | Файлыг объект хэлбэрээр хадгалдаг үүлэн санах ой       |
| Stream         | Файлыг бөөнөөр дамжуулах арга                          |
| Deployment     | Системийг ажиллах орчинд байршуулж идэвхжүүлэх үйл явц |
| Repository     | Эх кодуудыг хадгалдаг хувилбарын сан                   |
| Preview        | Бүтэн эрх олгосноос өмнө харах хязгаарлагдсан агуулга  |

## 12. Ерөнхий дүгнэлт

Энэхүү дипломын ажлын хүрээнд цахим номын худалдаа, бүртгэл, нэвтрэлт, төлбөр тооцоо, номын унших эрх, агуулгын удирдлага зэрэг үндсэн үйл ажиллагааг хамарсан MERN суурьтай вэб системийг бүтээн хөгжүүлсэн. Frontend хэсэг React болон Vite технологиор, backend хэсэг Node.js болон Express framework-аар, өгөгдлийн сангийн хувьд MongoDB Atlas-ыг ашиглан баригдсан. Системийг орчин үеийн үүлэн платформуудын хоорондын холбогч архитектураар зохион байгуулж, GitHub ашиглан эх кодыг удирдаж, Vercel дээр frontend, Render дээр backend-г байршуулсан. Агуулгын зураг болон PDF файл зэрэг статик болон том хэмжээтэй обьектуудыг Cloudflare R2 объектын хадгалалтын үйлчилгээгээр удирдана.

Системд имэйл, нууц үгээр бүртгүүлэх, нэвтрэх; бүртгэлд ашиглагдах нэг удаагийн баталгаажуулах код илгээх; нууц үг сэргээх; Google Identity Services ашиглан Gmail-ээр нэвтрэх, бүртгүүлэх боломжийг боловсруулсан. Нууц үг bcrypt алгоритмаар hash хийгдэж, нэвтрэлтийн дараа JWT-аар нэвтрэх эрхийг хамгаална. Админ болон энгийн хэрэглэгчийн эрхийг хувааж, ProtectedRoute болон сервер талын middleware-аар хандах эрхийг шалгана. Иймэрхүү арга нь хэрэглэгчийн мэдээлэл, админ үйлдэл болон худалдан авалтын өгөгдлийг зөвшөөрөлгүй хандалтаас хамгаалах үндэс болно.

Nomad Library систем нь номын каталог, ангилал, нэр/зохиогчийн хайлт, номын дэлгэрэнгүй хуудас, боть үзүүлэлт, сагс, купон хөнгөлөлт, бэлэглэх, хадгалах, шүүмж бичих, уншлагын явц хадгалах, тэмдэглэл үлдээх, мэдэгдэл авах зэрэг боломжуудыг агуулна. Номын агуулгыг мөнгөөр худалдаж авах нөхцөлд preview хэсгийг үзэх боломжтой хийгдсэн. Номын файлд шууд нийтийн URL ашиглахгүйгээр, зөвшөөрөгдсөн хэрэглэгчийн file token ба backend stream ашиглан хандах зохион байгуулалт нэвтрэлтийн баталгааг сайжруулсан.

Төлбөрийн нөхцөлийг WIRE API холболтоор хэрэгжүүлсэн. Хэрэглэгч бүтээгдэхүүнээ сонгож, купон хэрэгжүүлэх боломжтой бөгөөд checkout хуудаснаас QPay QR үүсгэнэ. Гар утсан банкны аппликэйшнээр QR кодыг уншуулж төлбөр хийж, backend нь Wire PaymentIntent төлөвийг 3 секундын интервалаар шалгадаг. Төлбөр амжилттай бол user/volume pairing бүртгэгдэж, худалдан авалт давтагдахаас сэргийлдэг. Төлбөр буцаагдах, төлөвийг “pending”, “failed”, “paid”, “refunded” төлвүүдээр админ системийн төлбөрийн түүхэд удирдах боломжтой.

Системийн шаардлагыг хэрэгжүүлэхдээ RESTful API аргыг баримтлан, model/controller/route/middleware тусдаа давхаргад хуваан зохион байгуулсан нь кодыг ойлгомжтой, өргөтгөх боломжтой болгосон. MongoDB-ийн Mongoose ODM нь schema, relationship, validation болон өгөгдлийн төрөлжүүлэлтэд тусалж, React-ийн component structure нь UI, authentication context, notification context, cart, theme болон saved book state-г удирдана.

Ажлын хүрээнд GitHub дээр эх кодыг удирдаж, Render, Vercel, WIRE, MongoDB, Cloudflare платформуудыг холбож бүрдүүлсэн нь системийг production орчинд ажиллуулах практик туршлага өгсөн. Мөн Google OAuth, Gmail, OTP, JWT, bcrypt зэрэг аюулгүй байдлын стандартыг хэрэглэж, нууц түлхүүрийг environment variable-д хадгалж, code repository-д нууц мэдээлэл оруулахгүй байлгахыг оролдсон.

Ирээдүйд системийн боломжуудыг өргөжүүлэх боломжтой. Үүнд олон улсад хэрэглэгддэг PayPal, Stripe зэрэг төлбөрийн систем, нэмэлт бүртгэлийн тогтолцоо, олон хэлний интерфейс, unit/integration test, analytics, автомат backup, реальном цагийн мэдэгдэл, PWA/mobile app болон offline уншлагын дэмжлэг орж болно.

Ерөнхий дүгнэлтэд Nomad Library нь MERN веб технологи, үүлэн платформ, нууцлал хамгаалах, төлбөрийн API, баталгаажуулалт, object storage зэрэг олон чиглэлийн ойлголтыг практик технологиор нэгтгэсэн цахим номын худалдааны платформ болохыг харуулж байна. Системийг хөгжүүлэх явцад хэрэглэгчийн хэрэгцээ, серверийн найдвартай ажиллагаа, өгөгдлийн аюулгүй байдал, платформын хэрэглэх аргачлалын хоорондын тэнцвэрийг авч үзсэн.

## 13. Ашигласан эх сурвалж

1. Cloudflare. _Cloudflare R2 Documentation_. https://developers.cloudflare.com/r2/. 2026 оны 12-р сарын 14-нд хандсан.
2. MongoDB. _MongoDB Atlas Documentation_. https://www.mongodb.com/docs/atlas/. 2026 оны 12-р сарын 14-нд хандсан.
3. Render. _Render Documentation_. https://render.com/docs. 2026 оны 12-р сарын 14-нд хандсан.
4. Vercel. _Vercel Documentation_. https://vercel.com/docs. 2026 оны 12-р сарын 14-нд хандсан.
5. GitHub. _GitHub Docs_. https://docs.github.com/. 2026 оны 12-р сарын 14-нд хандсан.
6. Meta Open Source. _React Documentation_. https://react.dev/. 2026 оны 12-р сарын 14-нд хандсан.
7. OpenJS Foundation. _Express.js Documentation_. https://expressjs.com/. 2026 оны 12-р сарын 14-нд хандсан.
8. Mongoose. _Mongoose ODM Documentation_. https://mongoosejs.com/docs/. 2026 оны 12-р сарын 14-нд хандсан.
9. Jones, M., Bradley, J., Sakimura, N. _JSON Web Token (JWT)_. RFC 7519. https://datatracker.ietf.org/doc/html/rfc7519. 2015.
10. WIRE. _WIRE Payment Platform_. https://wire.mn/. 2026 оны 12-р сарын 14-нд хандсан.
11. WIRE. _WIRE Invoices Project_. https://app.wire.mn/project/invoices. 2026 оны 12-р сарын 14-нд хандсан.
12. WIRE. _WIRE API Documentation_. https://docs.wire.mn/docs. 2026 оны 12-р сарын 14-нд хандсан.
13. Dashzeveg, T. _Nomad Library GitHub Repository_. https://github.com/tsdashzeveg1212-max/nomadlibrary. 2026 оны 12-р сарын 14-нд хандсан.
