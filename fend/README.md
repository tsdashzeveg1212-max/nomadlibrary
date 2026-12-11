# Nomad Library — React Frontend

## Шаардлага

- Node.js 18+
- Таны өгсөн Express + MongoDB backend

## Ажиллуулах

1. Backend-ээ `http://localhost:5000` дээр асаана.
2. Энэ хавтас дотор:
   ```bash
   npm install
   ```
3. `.env.example` файлыг `.env` болгон хуулна. API өөр хаягтай бол `VITE_API_URL`-ийг өөрчилнө.
4. Frontend:
   ```bash
   npm run dev
   ```
5. `http://localhost:3000` нээнэ.

## Backend тохиргоо

Таны backend-ийн `CLIENT_URL=http://localhost:3000` тохиргоотой тааруулж Vite-ийг 3000 порт дээр ажиллуулав.

Бүртгэлийн и-мэйл баталгаажуулалтад `backend/.env.example`-ийг жишээ болгон ашиглаж `MAIL_*` болон `EMAIL_OTP_SECRET` утгуудыг backend-ийн `.env` файлд тохируулна. Gmail ашиглах бол Google Account дээр 2-Step Verification асааж App Password үүсгэн `MAIL_PASS`-д хийнэ. Энгийн Gmail нууц үгээ бүү ашигла.

## Cloudflare R2 ба MongoDB Atlas

Номын нэр, зохиогч, тайлбар, ангилал, үнэ болон R2 object key нь MongoDB-д хадгалагдана. PDF-ийн файлын агуулга R2 bucket-д хадгалагдаж, унших үед эрх шалгасан backend endpoint-оор дамжина. R2 тохиргоог backend-ийн `.env` файлд `backend/.env.example`-ийн `R2_ENDPOINT`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` түлхүүрт хийнэ. Cloudflare R2-ийн S3 API endpoint болон зөвхөн тухайн bucket-д Object Read/Write эрхтэй API token ашиглана. Тохиргооны утгууд байхгүй үед development орчин хуучин local `backend/uploads/books` хадгалалтаа хэрэглэнэ.

MongoDB Atlas ашиглахдаа Atlas connection string-ээ `MONGO_URI`-д тавьж, Atlas Network Access-д backend ажиллах серверийн IP-г зөвшөөрнө. `R2` нэртэй локал тохиргооны файл credential агуулж болзошгүй тул commit/push хийхгүй; нууц түлхүүрүүдийг `.env`-д л хадгална.

## GitHub Pages

GitHub Actions нь `main` салбар руу push хийхэд frontend-ийг автоматаар build хийнэ. Repository-ийн **Settings → Pages → Build and deployment → Source** хэсэгт **GitHub Actions**-ийг сонгоно. Сайт `https://dashaasoft.github.io/nomadlibrary/` дээр нийтлэгдэнэ.

Pages дээр API ажиллуулахын тулд backend-ээ тусад нь HTTPS хаягтай серверт байршуулж, repository-ийн **Settings → Secrets and variables → Actions → Variables** хэсэгт `VITE_API_URL` нэртэй variable үүсгэн backend-ийн API хаягийг (жишээ нь `https://api.example.com/api`) өгнө. Үүнээс гадна backend-ийн CORS болон Google OAuth тохиргоонд Pages-ийн origin-ийг зөвшөөрнө. Backend байхгүй бол frontend нээгдэх боловч нэвтрэлт, номын өгөгдөл зэрэг API үйлдэл ажиллахгүй.

## Google (Gmail) нэвтрэлт

1. Google Cloud Console → **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
2. **Authorized JavaScript origins** хэсэгт `http://localhost:3000` (болон production хаягаа) нэмнэ.
3. Client ID-г хоёр газарт тавина:
   - `backend/.env`: `GOOGLE_CLIENT_ID=...apps.googleusercontent.com`
   - `fend/.env`: `VITE_GOOGLE_CLIENT_ID=...apps.googleusercontent.com`
4. Backend болон frontend-ээ дахин асаана.

Google-ээр анх нэвтэрсэн хэрэглэгч `user` эрхтэйгээр автоматаар бүртгэгдэнэ. Ижил email-ээр урьд нь бүртгэлтэй байсан бол (admin орно) Google бүртгэл нь холбогдож, `role` нь хэвээр үлдэнэ. `GOOGLE_CLIENT_ID` тохируулаагүй бол нэвтрэх хуудас дээр Google товч идэвхгүй мэдэгдэлтэй харагдана.

## Боломжууд

- Номын сан, хайлт
- Номын дэлгэрэнгүй ба ботиуд
- PDF уншигч (browser PDF viewer)
- Register / Login / JWT
- Google (Gmail) бүртгэлээр нэвтрэх / бүртгүүлэх
- Уншсан хуудасны явц хадгалах
- Хэрэглэгчийн уншсан түүх
- Admin номын CRUD болон зураг/PDF upload

## Анхаарах зүйл

- Admin хэсэгт орохын тулд backend дээр хэрэглэгчийн `role`-ийг `admin` болгосон байх шаардлагатай.
- PDF уншигч нь browser-ийн PDF viewer ашиглана. Хуудасны явцыг хэрэглэгч өөрөө оруулаад хадгална.
- Backend-ийн `/api/volumes/:id` endpoint нь `book`-ийг populate хийдэг тул уншигч номын холбоосыг үүнээс авна.
