from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.shared import Pt, Inches, RGBColor
from docx.oxml.ns import qn

OUTPUT = r'd:\Projects-m\book-website\Chapter3_Postman_API_Tests_Updated.docx'

doc = Document()
section = doc.sections[0]
section.top_margin = Inches(0.7)
section.bottom_margin = Inches(0.7)
section.left_margin = Inches(0.75)
section.right_margin = Inches(0.75)

styles = doc.styles
normal = styles['Normal']
normal.font.name = 'Times New Roman'
normal.font.size = Pt(11)
normal._element.rPr.rFonts.set(qn('w:eastAsia'), 'Times New Roman')
for name, size in [('Heading 1', 16), ('Heading 2', 14), ('Heading 3', 12)]:
    style = styles[name]
    style.font.name = 'Times New Roman'
    style.font.size = Pt(size)
    style.font.bold = True
    style._element.rPr.rFonts.set(qn('w:eastAsia'), 'Times New Roman')


def heading(text, level=1):
    doc.add_heading(text, level=level)


def paragraph(text='', bold=False):
    p = doc.add_paragraph()
    r = p.add_run(text)
    r.bold = bold
    r.font.name = 'Times New Roman'
    r.font.size = Pt(11)
    return p


def set_cell(cell, text, bold=False):
    cell.text = ''
    p = cell.paragraphs[0]
    r = p.add_run(str(text))
    r.bold = bold
    r.font.name = 'Times New Roman'
    r.font.size = Pt(9)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def add_table(headers, rows):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    for i, header in enumerate(headers):
        set_cell(table.rows[0].cells[i], header, True)
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            set_cell(cells[i], value)
    doc.add_paragraph()
    return table


p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('ГУРАВДУГААР БҮЛЭГ')
r.bold = True
r.font.size = Pt(18)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('БҮТЭЭЛ ХӨГЖҮҮЛЭЛТ')
r.bold = True
r.font.size = Pt(16)

doc.add_page_break()

heading('3.1. Postman тестийн орчны бэлтгэл', 1)
paragraph('Postman-ийг системийн RESTful API-г туршиж, дүн буцаах формат, статус код, authorization токен, хүсэлтийн параметрүүдийг шалгахад ашиглана.')

add_table(
    ['Түлхүүр', 'Утга', 'Тайлбар'],
    [
        ['baseUrl', 'http://localhost:5000/api', 'Локал Express backend-ийн API суурь хаяг'],
        ['baseUrl', 'https://<render-service>.onrender.com/api', 'Render дээр байршуулсан production API'],
        ['token', '{{jwt_token}}', 'Login/googleAuth-ийн амжилттай хариунаас авсан JWT'],
        ['bookId', '<MongoDB ObjectId>', 'Номын ID'],
        ['volumeId', '<MongoDB ObjectId>', 'Боть номын ID'],
        ['paymentIntentId', '<Wire intent id>', 'WIRE төлбөрийн intent ID'],
        ['adminToken', '{{admin_jwt_token}}', 'Админ эрхтэй JWT токен'],
    ]
)

heading('3.1.1. Postman Authorization тохиргоо', 2)
for text in [
    'Collection дотор Authorization → Bearer Token сонгоно.',
    'Token талбарт {{token}} гэж оруулна.',
    'Ингэвэл бүр хамгаалалттай endpoint-ын Authorization header автоматаар нэмэгдэнэ.',
    'Content-Type → application/json headersийг JSON хүсэлтэд ашиглана.',
]:
    p = doc.add_paragraph(style='List Bullet')
    p.add_run(text)

heading('3.2. Бүртгэл, нэвтрэлт ба хэрэглэгчийн API', 1)
add_table(
    ['№', 'Postman хүсэлт', 'Method', 'Endpoint / Жишээ body', 'Тайлбар / хүлээгдэж буй хариу'],
    [
        ['1', 'Нэвтрэх', 'POST', '/api/auth/login\n{"email":"user@example.com","password":"123456"}', 'Нэвтрэлт амжилттай бол 200, JWT token болон хэрэглэгчийн мэдээлэл буцаана. Буруу нууц үг 401.'],
        ['2', 'Бүртгүүлэх код илгээх', 'POST', '/api/auth/register/send-code\n{"email":"user@example.com","name":"Тест Хэрэглэгч"}', 'Gmail руу 6 оронтой баталгаажуулах код илгээнэ. 200 амжилттай хариу буцаана.'],
        ['3', 'Бүртгэлийг баталгаажуулах', 'POST', '/api/auth/register/verify-code\n{"name":"Тест Хэрэглэгч","email":"user@example.com","password":"123456","code":"123456"}', 'Код баталгаажаад хэрэглэгч үүснэ. Код буруу/хугацаа дууссан бол 400.'],
        ['4', 'Google/Gmail нэвтрэлт', 'POST', '/api/auth/google\n{"credential":"<Google ID token>"}', 'Google токеныг backend шалган хэрэглэгч олдох/шинээр үүсгэнэ. Токен буруу бол 400/503.'],
        ['5', 'Нууц үг сэргээх код илгээх', 'POST', '/api/auth/password/forgot\n{"email":"user@example.com"}', 'Бүртгэлтэй бол 6 оронтой код илгээнэ. И-мэйл үргэлж амархан илтгэхгүй байдлаар 200 хариулна.'],
        ['6', 'Нууц үг сэргээх', 'POST', '/api/auth/password/reset\n{"email":"user@example.com","code":"123456","newPassword":"654321"}', 'Код зөв бол нууц үгийг hash-лан шинэчилнэ. 400 эсвэл 429 үед алдаа буцаана.'],
        ['7', 'Өөрийн профайл', 'GET', '/api/auth/me', 'JWT хамгаалалттай; одоогийн хэрэглэгчийн мэдээллийг буцаана.'],
        ['8', 'Профайл засах', 'PUT', '/api/auth/profile\n{"name":"Шинэ Нэр","avatar":""}', 'Нэвтэрсэн хэрэглэгчийн name/avatar мэдээлэл өөрчлөгдөнө.'],
        ['9', 'Нууц үг солих', 'PUT', '/api/auth/password\n{"currentPassword":"123456","newPassword":"654321"}', 'Одоогийн нууц үг зөв бол шинэ нууц үг хадгалагдана.'],
        ['10', 'Аватар upload', 'POST', '/api/auth/avatar', 'form-data: avatar=<image file>. Зурагтай хүсэлтийг multipart/form-data хэлбэрээр илгээнэ.'],
    ]
)

heading('3.3. Ном, боть, ангиллын API', 1)
add_table(
    ['№', 'Postman хүсэлт', 'Method', 'Endpoint / Жишээ өгөгдөл', 'Тайлбар / хүлээгдэж буй хариу'],
    [
        ['11', 'Бүх ном авах', 'GET', '/api/books', 'Номын каталог, ангилал, нэр/зохиогчийн шүүлтээр өгөгдөл буцаана.'],
        ['12', 'Номын дэлгэрэнгүй', 'GET', '/api/books/{{bookId}}', 'ObjectId буруу бол 404; олдсон бол 200.'],
        ['13', 'Ном үүсгэх — админ', 'POST', '/api/books', 'multipart/form-data: title, author, description, category, price, image=<file>, pdf=<file>. Админ JWT шаардлагатай.'],
        ['14', 'Ном засах — админ', 'PUT', '/api/books/{{bookId}}', 'multipart/form-data гэж шинэ image/PDF эсвэл текст field илгээж засна.'],
        ['15', 'Ном устгах — админ', 'DELETE', '/api/books/{{bookId}}', 'Админ эрхтэй үед номыг устгана. Энгийн хэрэглэгч 403.'],
        ['16', 'Ангилал авах', 'GET', '/api/categories', 'Бүх ангиллын жагсаалт буцаана.'],
        ['17', 'Ангилал үүсгэх', 'POST', '/api/categories\n{"name":"Түүх","slug":"history"}', 'Админ JWT шаардлагатай. Нэр давхардсан бол алдаа буцааж болно.'],
        ['18', 'Номын боть жагсаалт', 'GET', '/api/volumes/book/{{bookId}}', 'Номын бүх нийтлэгдсэн боть ID, үнэ, preview мэдээллийг буцаана.'],
        ['19', 'Боть дэлгэрэнгүй', 'GET', '/api/volumes/{{volumeId}}', 'Боть болон холбогдсон номын мэдээлэл populate хэлбэрээр буцаана.'],
        ['20', 'Боть үүсгэх — админ', 'POST', '/api/volumes', 'multipart/form-data: book, volumeNumber, title, price, pdf=<file>, image=<file>.'],
    ]
)

heading('3.4. Худалдан авалт ба төлбөрийн API', 1)
add_table(
    ['№', 'Postman хүсэлт', 'Method', 'Endpoint / Жишээ body', 'Тайлбар / хүлээгдэж буй хариу'],
    [
        ['21', 'QPay QR үүсгэх', 'POST', '/api/payments/create-qpay\n{"amount":15000,"volumeIds":["<volumeId>"],"description":"Ном худалдан авалт"}', 'Bearer token шаардлагатай. WIRE PaymentIntent/QPay QR мэдээлэл буцаана.'],
        ['22', 'Төлбөрийн төлөв шалгах', 'GET', '/api/payments/status/{{paymentIntentId}}', 'succeeded/paid бол амжилттай; pending бол хүлээж буй төлөв.'],
        ['23', 'Нэг боть худалдан авах', 'POST', '/api/purchases/volume/{{volumeId}}\n{"couponCode":"BOOK10","paymentIntentId":"<id>"}', 'WIRE төлбөр баталгаажиж, Purchase бүртгэл үүснэ. Давхар худалдан авалт хориглогдож болно.'],
        ['24', 'Сагсаар худалдан авалт', 'POST', '/api/purchases/cart\n{"volumeIds":["<volumeId>"],"couponCode":"BOOK10","paymentIntentId":"<id>"}', 'Сагсанд сонгосон botьуудад нэг төлбөрийн хариу бүртгэнэ.'],
        ['25', 'Номын багц авах', 'POST', '/api/purchases/book/{{bookId}}/bundle\n{"paymentIntentId":"<id>"}', 'Номын бүх ботиудын багц үнийг хөнгөлөлттэй тооцоолж худалдан авна.'],
        ['26', 'Купон шалгах', 'POST', '/api/purchases/coupon/validate\n{"code":"BOOK10","amount":15000}', 'Купоны хугацаа, идэвхитэй эсэх, хэрэглэсэн тоо, хөнгөлөлтийн дүнг шалгана.'],
        ['27', 'Миний худалдан авалт', 'GET', '/api/purchases/my', 'Одоогийн хэрэглэгчийн худалдан авсан ном/боть болон totalSpent мэдээлэл.'],
        ['28', 'Номын эрх шалгах', 'GET', '/api/purchases/book/{{bookId}}', 'Хэрэглэгч аль ботиудыг авсан, нийт зарцуулалт хэр байгааг буцаана.'],
        ['29', 'Боть эрх шалгах', 'GET', '/api/purchases/volume/{{volumeId}}', 'purchased болон requiresPayment төлвийг буцаана.'],
        ['30', 'Бэлэглэх receiver шалгах', 'POST', '/api/purchases/gift/{{volumeId}}/validate\n{"email":"friend@example.com"}', 'Бэлэг авах iмэйл хаягийн формат болон бүртгэлтэй эсэхийг шалгана.'],
    ]
)

heading('3.5. Уншлагын явц, сэтгэгдэл ба хадгалалт', 1)
add_table(
    ['№', 'Postman хүсэлт', 'Method', 'Endpoint / Жишээ body', 'Тайлбар / хүлээгдэж буй хариу'],
    [
        ['31', 'File token авах', 'GET', '/api/reading/file-token/{{volumeId}}', 'Номын эрхтэй хэрэглэгчдэд хугацаатай PDF token үүсгэнэ.'],
        ['32', 'PDF preview', 'GET', '/api/reading/preview/{{volumeId}}', 'Худалдан авалтгүй хэрэглэгчэд previewPages хүртэлх PDF хэсгийг буцаана.'],
        ['33', 'Уншлагын явц хадгалах', 'POST', '/api/reading/progress\n{"book":"<bookId>","volume":"<volumeId>","currentPage":42,"totalPages":120}', 'Одоогийн хуудсыг хадгална. Хугацаа дууссан эсвэл хуудас буруу бол 400.'],
        ['34', 'Миний уншлагын явц', 'GET', '/api/reading/my-progress', 'Хэрэглэгчийн бүх номын уншсан хуудас, дууссан эсэх мэдээлэл.'],
        ['35', 'Боть уншлагын явц', 'GET', '/api/reading/progress/volume/{{volumeId}}', 'Нэг ботьны одоогийн progress record буцаана.'],
        ['36', 'Уншсан боть устгах', 'DELETE', '/api/reading/completed', 'isCompleted=true бүхий уншиж дууссан бичлэгүүдийг устгана.'],
        ['37', 'Номын сэтгэгдэл авах', 'GET', '/api/reviews/book/{{bookId}}', 'Номын нээлттэй сэтгэгдлүүд, хэрэглэгчийн vote мэдээллийг буцаана.'],
        ['38', 'Сэтгэгдэл үүсгэх', 'POST', '/api/reviews/book/{{bookId}}\n{"rating":5,"comment":"Сайн ном"}', 'Хэрэглэгч худалдан авалттай бол үнэлгээ/сэтгэгдэл бичнэ.'],
        ['39', 'Сэтгэгдэлд help/репорт', 'POST', '/api/reviews/{{reviewId}}/helpful\n{}', '“Тус болсон” vote бүртгэнэ. Репортын хувьд /report endpoint ашиглана.'],
        ['40', 'Номыг хадгалсан жагсаалт', 'GET', '/api/saved', 'Нэвтэрсэн хэрэглэгчийн хадгалсан номыг буцаана.'],
        ['41', 'Ном хадгалах', 'POST', '/api/saved/{{bookId}}', 'Номыг saved book жагсаалтанд нэмнэ.'],
        ['42', 'Хадгалсан ном устгах', 'DELETE', '/api/saved/{{bookId}}', 'Номыг хэрэглэгчийн хадгалсан жагсаалтаас устгана.'],
    ]
)

heading('3.6. Админ удирдлагын API', 1)
add_table(
    ['№', 'Postman хүсэлт', 'Method', 'Endpoint', 'Шалгах тест'],
    [
        ['43', 'Админ хяналтын самбар', 'GET', '/api/admin/stats', 'Revenue, signup, top books, latest users/payments өгөгдөл буцаах эсэх.'],
        ['44', 'Хэрэглэгчийн жагсаалт', 'GET', '/api/admin/users', 'search/status/page/query параметрүүдтэй ажиллах эсэх.'],
        ['45', 'Хэрэглэгч засах', 'PUT', '/api/admin/users/{{userId}}\n{"role":"admin","status":"active"}', 'role/status өөрчлөгдөж байгаа эсэх. Энгийн token-оор 403 авах эсэх.'],
        ['46', 'Төлбөрийн жагсаалт', 'GET', '/api/admin/payments', 'status, method, search, page шүүлтүүдийн нарийвчлал.'],
        ['47', 'Уншлагын статистик', 'GET', '/api/admin/reading', 'Хэрэглэгчийн уншлага, дууссан/дуусаагүй үзүүлэлтийг авах эсэх.'],
        ['48', 'Сэтгэгдлийн харагдах байдал', 'PUT', '/api/admin/reviews/{{reviewId}}\n{"isVisible":false}', 'Сэтгэгдлийг нууцлах/харагдуулах эсэх.'],
        ['49', 'Купон үүсгэх', 'POST', '/api/admin/coupons\n{"code":"BOOK10","discountPercent":10,"isActive":true}', 'Купоны хугацаа, дүн, isActive талбарууд хадгалагдах эсэх.'],
    ]
)

heading('3.7. Postman тестийн хүлээгдэж буй статус код', 1)
add_table(
    ['HTTP статус', 'Утга', 'Системийн тайлбар'],
    [
        ['200', 'OK', 'Амжилттай хүсэлт хийгдсэн'],
        ['400', 'Bad Request', 'Бодисгүй, заавал оруулах талбар дутуу, форматын/кодын алдаа'],
        ['401', 'Unauthorized', 'Токен дутуу/буруу эсвэл нууц үг буруу'],
        ['403', 'Forbidden', 'Нэвтэрсэн ч админ/эх үүрэг зөвшөөрөлгүй'],
        ['404', 'Not Found', 'Ном, боть, хэрэглэгч эсвэл ресурс олдсонгүй'],
        ['429', 'Too Many Requests', 'OTP/batалгаажуулалтын оролдлого хэтэрсэн'],
        ['500', 'Server Error', 'Сервер, DB, external API/WIRE холболтын алдаа'],
    ]
)

heading('3.8. Туршиж дуусгах дараалал', 1)
for text in [
    'Бүртгэл үүсгээд login хийж JWT token авах.',
    'Admin token-аар ном/боть/ангилал/купон үүсгэх.',
    'Нэвтэрсэн хэрэглэгч ном, сагс, купон, preview функцийг шалгах.',
    'WIRE дээр QPay QR үүсгээд төлбөрийн status polling хийх.',
    'Төлбөр амжилттай бол Purchase болон reading progress татварын явцыг шалгах.',
    'Сэтгэгдэл, saved book, notification, annotation функцийг эцэст нь тестлэх.',
]:
    p = doc.add_paragraph(style='List Number')
    p.add_run(text)

heading('3.9. Дүгнэлт', 1)
paragraph('Postman ашиглан REST API endpoint бүрийн method, authorization, request body, хариу статусыг системтэй холбож шалгаж болно. Энэ тест төлөвлөгөө нь вебийн backend логик, MongoDB өгөгдөл, WIRE төлбөр болон хэрэглэгчийн эрх хамгаалалтын урсгалыг баталгаажуулах үндсэн баримт болно.')

doc.save(OUTPUT)
print(OUTPUT)
