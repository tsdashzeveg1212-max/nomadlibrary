from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.shared import Pt, Inches, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

OUTPUT = r"d:\Projects-m\book-website\Diplom_System_Analysis_Final.docx"

doc = Document()
section = doc.sections[0]
section.top_margin = Inches(0.75)
section.bottom_margin = Inches(0.75)
section.left_margin = Inches(0.8)
section.right_margin = Inches(0.8)

styles = doc.styles
normal = styles['Normal']
normal.font.name = 'Times New Roman'
normal.font.size = Pt(12)
normal._element.rPr.rFonts.set(qn('w:eastAsia'), 'Times New Roman')

for name, size, bold in [('Heading 1', 16, True), ('Heading 2', 14, True), ('Heading 3', 12, True)]:
    style = styles[name]
    style.font.name = 'Times New Roman'
    style.font.size = Pt(size)
    style.font.bold = bold
    style.font.color.rgb = RGBColor(0, 0, 0)
    style._element.rPr.rFonts.set(qn('w:eastAsia'), 'Times New Roman')

if 'Caption' not in styles:
    styles.add_style('Caption', WD_STYLE_TYPE.PARAGRAPH)
caption_style = styles['Caption']
caption_style.font.name = 'Times New Roman'
caption_style.font.size = Pt(11)
caption_style.font.italic = True
caption_style._element.rPr.rFonts.set(qn('w:eastAsia'), 'Times New Roman')


def add_field(paragraph, instruction):
    run = paragraph.add_run()
    begin = OxmlElement('w:fldChar')
    begin.set(qn('w:fldCharType'), 'begin')
    instr = OxmlElement('w:instrText')
    instr.set(qn('xml:space'), 'preserve')
    instr.text = instruction
    separate = OxmlElement('w:fldChar')
    separate.set(qn('w:fldCharType'), 'separate')
    text = OxmlElement('w:t')
    text.text = 'Word-д Field шинэчлэх шаардлагатай'
    end = OxmlElement('w:fldChar')
    end.set(qn('w:fldCharType'), 'end')
    run._r.extend([begin, instr, separate, text, end])


def add_heading(text, level=1):
    return doc.add_heading(text, level=level)


def add_paragraph(text='', bold_prefix=None):
    p = doc.add_paragraph()
    if bold_prefix and text.startswith(bold_prefix):
        p.add_run(bold_prefix).bold = True
        p.add_run(text[len(bold_prefix):])
    else:
        p.add_run(text)
    return p


def add_caption(label, number, title):
    p = doc.add_paragraph(style='Caption')
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(f'{label} {number}. {title}')
    r.bold = True
    return p


def set_cell_text(cell, text, bold=False):
    cell.text = ''
    p = cell.paragraphs[0]
    r = p.add_run(str(text))
    r.bold = bold
    r.font.name = 'Times New Roman'
    r.font.size = Pt(10)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def add_table(headers, rows, caption=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, header in enumerate(headers):
        set_cell_text(table.rows[0].cells[i], header, True)
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            set_cell_text(cells[i], value)
    if caption:
        add_caption('Хүснэгт', caption[0], caption[1])
    return table


p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('СИСТЕМИЙН ШИНЖИЛГЭЭ')
r.bold = True
r.font.name = 'Times New Roman'
r.font.size = Pt(18)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('Nomad Library цахим номын сангийн систем')
r.bold = True
r.font.name = 'Times New Roman'
r.font.size = Pt(14)

doc.add_page_break()

add_heading('1.0. ЗУРГИЙН ЖАГСААЛТ', 1)
p = doc.add_paragraph()
add_field(p, 'TOC \\h \\z \\c "Figure"')

add_heading('1.0.1. ХҮСНЭГТИЙН ЖАГСААЛТ', 1)
p = doc.add_paragraph()
add_field(p, 'TOC \\h \\z \\c "Table"')

doc.add_page_break()

add_heading('1. Системийн ерөнхий танилцуулга', 1)
add_paragraph('Nomad Library нь номын каталог, худалдан авалт, цахим уншлагын явц, бүртгэл, тэмдэглэл, шүүмж болон административ удирдлагыг агуулсан MERN суурьтай вэб систем юм.')

add_heading('1.1. Технологийн орчин', 2)
add_table(
    ['Бүрэлдэхүүн', 'Технологи / платформ'],
    [
        ['Frontend', 'React, Vite — Vercel'],
        ['Backend', 'Node.js, Express — Render'],
        ['Өгөгдлийн сан', 'MongoDB Atlas'],
        ['Файл хадгалах', 'Cloudflare R2'],
        ['Эх код, хувилбар', 'GitHub'],
        ['CDN / домайн хамгаалалт', 'Cloudflare'],
    ],
    (1, 'Системийн технологийн орчин ба платформ')
)

add_heading('1.2. Use case диаграмм', 1)
add_paragraph('Системд зочин, бүртгэлтэй хэрэглэгч болон админ гүйлгээнд оролцогчид оролцоно.')
for text in [
    'Зочин: номын сан харах, ном хайх, номын дэлгэрэнгүй харах, бүртгүүлэх/нэвтрэх.',
    'Бүртгэлтэй хэрэглэгч: ном хадгалах, сагсанд нэмэх, боть худалдан авах, купон хэрэглэх, номын боть унших, уншлагын явц хадгалах, тэмдэглэл/шүүмж үлдээх, мэдэгдэл харах.',
    'Админ: ном, боть, хэрэглэгч, төлбөр, купон, шүүмж/мэдүүлэг удирдах.'
]:
    p = doc.add_paragraph(style='List Bullet')
    p.add_run(text)
add_caption('Зураг', 1, 'Системийн use case диаграмм')

add_heading('1.3. Class диаграмм', 1)
add_table(
    ['Класс', 'Гол атрибут', 'Урвуу холбоо'],
    [
        ['User', '_id, name, email, password, googleId, role, status', 'Purchase, ReadingProgress, Annotation, Review, SavedBook, Notification'],
        ['Book', 'title, author, category, bookType, price, isPublished', 'Volume, Purchase, Review, SavedBook'],
        ['Volume', 'book, volumeNumber, title, pdfUrl, price, previewPages', 'Book, Purchase, ReadingProgress'],
        ['Purchase', 'user, book, volume, amount, paymentStatus, paymentMethod, couponCode', 'User, Book, Volume'],
        ['ReadingProgress', 'user, book, volume, currentPage, totalPages, isCompleted', 'User, Volume'],
        ['ReadingLog', 'user, volume, startedAt, lastReadAt', 'User, Volume'],
        ['Annotation', 'user, volume, page, text, selectedText, color', 'User, Volume'],
        ['Review', 'user, book, rating, comment, isVisible', 'User, Book'],
        ['SavedBook', 'user, book', 'User, Book'],
        ['Notification', 'user, title, message, type, isRead', 'User'],
    ],
    (2, 'Системийн гол Mongoose класс, атрибут ба холбоо')
)

add_heading('1.4. Объектын диаграмм', 1)
add_paragraph('user1: User; _id=u1001; name=Бат; role=user')
add_paragraph('book1: Book; _id=b2001; title=Номын нэр; bookType=series')
add_paragraph('volume1: Volume; _id=v3001; volumeNumber=1; price=15000')
add_paragraph('purchase1: Purchase; _id=p4001; amount=13500; paymentStatus=paid; couponCode=BOOK10')
add_paragraph('progress1: ReadingProgress; currentPage=42; totalPages=120; isCompleted=false')
add_caption('Зураг', 2, 'Худалдан авалтын бүдүүвч объектын байдал')

add_heading('1.5. Sequence диаграмм', 1)
add_heading('1.5.1. Нэвтрэх процесс', 2)
add_paragraph('Хэрэглэгч → Frontend → Auth API → MongoDB Atlas: И-мэйл болон нууц үгээр нэвтрэх хүсэлт илгээгдэнэ.')
add_paragraph('Auth API хэрэглэгчийн мэдээлэл, нууц үг, эрхийн түвшин болон blocked статусыг шалгана.')
add_paragraph('Амжилттай бол JWT token, амжилтгүй бол 401/403 хариу буцаана.')
add_caption('Зураг', 3, 'Нэвтрэлтийн sequence диаграмм')

add_heading('1.5.2. Боть худалдан авах процесс', 2)
add_paragraph('Хэрэглэгч → Frontend → Purchase API → MongoDB Atlas → WIRE: Худалдан авалт үүсгэнэ.')
add_paragraph('WIRE PaymentIntent үүсгэж, гар утсан банкны аппликэйшнээр QPay QR кодыг уншуулж төлбөр хийнэ.')
add_paragraph('Төлбөр амжилттай бол Purchase бүртгэлийг үүсгэж, хэрэглэгчид номын унших эрх олгоно.')
add_caption('Зураг', 4, 'Боть худалдан авах sequence диаграмм')

add_heading('1.5.3. Ном унших процесс', 2)
add_paragraph('Хэрэглэгч Nomad Library-ээс номын боть сонгоно. Reading API худалдан авалт эсвэл үнэгүй эрхтэй эсэхийг шалгана.')
add_paragraph('Зөвшөөрөгдсөн бол file token үүсгээд Cloudflare R2-аас PDF stream авж, уншлагын явцыг MongoDB-д хадгална.')
add_caption('Зураг', 5, 'Ном унших sequence диаграмм')

add_heading('1.6. Activity диаграмм', 1)
add_paragraph('Номын дэлгэрэнгүй хуудас нээх → нэвтрэх шалгах → боть сонгох → үнэ ба худалдан авалтын эрх шалгах → купон/төлбөр → R2-аас PDF авах → унших явц хадгалах.')
add_caption('Зураг', 6, 'Худалдан авалт ба ном унших activity диаграмм')

add_heading('1.7. Deployment архитектур', 1)
add_paragraph('GitHub эх кодыг хадгалж, Vercel дээр React frontend, Render дээр Node.js backend байршуулна.')
add_paragraph('Render backend нь MongoDB Atlas болон Cloudflare R2-д холбогдоно.')
add_caption('Зураг', 7, 'Системийн deployment архитектур')

add_heading('1.8. Товчилсон үгийн жагсаалт', 1)
add_table(
    ['Товчилсон үг', 'Тайлбар'],
    [
        ['API', 'Application Programming Interface — систем хоорондын интерфейс'],
        ['JWT', 'JSON Web Token — хэрэглэгчийн танилтын токен'],
        ['PDF', 'Portable Document Format — зөөврийн баримт бичгийн формат'],
        ['R2', 'Cloudflare R2 объект хадгалах үйлчилгээ'],
        ['CDN', 'Content Delivery Network — агуулга түгээх сүлжээ'],
        ['CI/CD', 'Continuous Integration/Continuous Deployment — тасралтгүй интеграц/хүргэлт'],
        ['CRUD', 'Create, Read, Update, Delete — өгөгдөлд хийх үндсэн үйлдэл'],
        ['OAuth', 'Нэвтрэх болон зөвшөөрөл олгох стандарт протокол'],
        ['OTP', 'One-Time Password — нэг удаагийн нууц үг'],
        ['ObjectId', 'MongoDB өгөгдлийн бичлэгийн уникал таних код'],
        ['REST', 'Representational State Transfer — REST API архитектурын хэв маяг'],
    ],
    (3, 'Системийн товчилсон үгийн тайлбар')
)

add_heading('1.9. Гадаад үгийн тайлбар', 1)
add_table(
    ['Гадаад үг', 'Монгол тайлбар'],
    [
        ['Actor', 'Системтэй харилцдаг хэрэглэгч эсвэл гадны байгууллага'],
        ['Use case', 'Системийн хэрэглэгчийн үйл ажиллагааны үе'],
        ['Frontend', 'Хэрэглэгчийн browser-д ажиллах интерфейс'],
        ['Backend', 'Сервер талд ажиллах бизнес логик ба өгөгдлийн үйлдэл'],
        ['Endpoint', 'API-ийн тодорхой хаяг/функц'],
        ['Object storage', 'Файлыг объект хэлбэрээр хадгалдаг үүлэн санах ой'],
        ['Stream', 'Файлыг бөөнөөр дамжуулах арга'],
        ['Deployment', 'Системийг ажиллах орчинд байршуулж идэвхжүүлэх үйл явц'],
        ['Repository', 'Эх кодуудыг хадгалдаг хувилбарын сан'],
        ['Preview', 'Бүтэн эрх олгосноос өмнө харах хязгаарлагдсан агуулга'],
    ],
    (4, 'Системийн гадаад үгийн тайлбар')
)

add_heading('1.10. Ерөнхий дүгнэлт', 1)
for text in [
    'Энэхүү дипломын ажлын хүрээнд цахим номын худалдаа, бүртгэл, нэвтрэлт, төлбөр тооцоо, номын унших эрх болон агуулгын удирдлагыг хамарсан MERN суурьтай вэб систем бүтээн хөгжүүлсэн.',
    'Frontend React/Vite, backend Node.js/Express, өгөгдлийн сан MongoDB Atlas, PDF/зураг объект хадгалалт Cloudflare R2, эх кодын удирдлага GitHub, frontend deploy Vercel, backend deploy Render платформууд дээр ажилладаг.',
    'Систем нь имэйл/нууц үгтэй бүртгэл, Gmail OAuth нэвтрэлт, OTP-ээр нууц үг сэргээх, bcrypt hash, JWT эрхийн хамгаалалт, админ/хэрэглэгчийн role-based хандалт болон WIRE PaymentIntent/QPay QR төлбөрийн процессийг агуулна.',
    'Төлбөрийн нөхцөлийг WIRE API холболтоор хэрэгжүүлсэн. Гар утсан банкны аппликэйшнээр QR кодыг уншуулж төлбөр хийж, backend нь PaymentIntent төлөвийг шалгадаг. Амжилттай төлбөрийн дараа Purchase бүртгэл үүсэж, номын унших эрх олгоно.',
    'Цаашид олон хэлний интерфейс, нэмэлт төлбөрийн оператор, unit/integration test, analytics, автомат backup, реальном цагийн мэдэгдэл, PWA/mobile app болон offline уншлагыг нэмж, системийн найдвартай ажиллагааг сайжруулах боломжтой.',
    'Ерөнхий дүгнэлтэд Nomad Library нь MERN веб технологи, үүлэн платформ, нууцлал хамгаалах, төлбөрийн API, баталгаажуулалт, object storage-ийг практик хэрэгжүүлсэн цахим номын худалдааны платформ болохыг харуулж байна.'
]:
    add_paragraph(text)

add_heading('1.11. Ашигласан эх сурвалж', 1)
for index, source in enumerate([
    'Cloudflare. (2026). Cloudflare R2 documentation. https://developers.cloudflare.com/r2/.',
    'MongoDB. (2026). MongoDB Atlas documentation. https://www.mongodb.com/docs/atlas/.',
    'Render. (2026). Render documentation. https://render.com/docs/.',
    'Vercel. (2026). Vercel documentation. https://vercel.com/docs/.',
    'GitHub. (2026). GitHub Docs. https://docs.github.com/.',
    'Meta Open Source. (2026). React documentation. https://react.dev/.',
    'OpenJS Foundation. (2026). Express.js documentation. https://expressjs.com/.',
    'Mongoose. (2026). Mongoose ODM documentation. https://mongoosejs.com/docs/.',
    'Jones, M., Bradley, J., & Sakimura, N. (2015). JSON Web Token (JWT) (RFC 7519). https://datatracker.ietf.org/doc/html/rfc7519.',
    'WIRE. (2026). WIRE payment platform. https://wire.mn/.',
    'WIRE. (2026). WIRE invoices project. https://app.wire.mn/project/invoices.',
    'WIRE. (2026). WIRE API documentation. https://docs.wire.mn/docs.',
    'Dashzeveg, T. (2026). Nomad Library: GitHub repository. https://github.com/tsdashzeveg1212-max/nomadlibrary.'
], start=1):
    p = doc.add_paragraph(style='List Number')
    p.add_run(source)

p = doc.add_paragraph()
add_field(p, 'BIBLIOGRAPHY')

# Update fields when the document is opened.
settings = doc.settings.element
update_fields = OxmlElement('w:updateFields')
update_fields.set(qn('w:val'), 'true')
settings.append(update_fields)

doc.save(OUTPUT)
print(OUTPUT)
