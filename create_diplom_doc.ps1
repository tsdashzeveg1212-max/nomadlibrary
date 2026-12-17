$ErrorActionPreference = 'Stop'

$root = 'd:\Projects-m\book-website'
$outPath = Join-Path $root 'Diplom_System_Analysis_Final.docx'
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0

try {
    $doc = $word.Documents.Add()

    function Add-Text($text, $style = $null, $bold = $false) {
        $range = $doc.Content.Duplicate
        $range.Collapse(0)
        $range.InsertAfter($text)
        $range.Collapse(0)
        $paragraphEnd = $range.Start
        $range.Start = $range.End

        if ($style) {
            $range = $doc.Range($doc.Content.End - $text.Length - 1, $doc.Content.End - 1)
            $range.Style = $style
        }
        if ($bold) {
            $range = $doc.Range($doc.Content.End - $text.Length - 1, $doc.Content.End - 1)
            $range.Bold = $true
        }
    }

    $doc.Content.Font.Name = 'Times New Roman'
    $doc.Content.Font.Size = 12

    $title = $doc.Range(0, 0)
    $title.Text = 'СИСТЕМИЙН ШИНЖИЛГЭЭ' + "`r`nNomad Library цахим номын сангийн систем" + "`r`n"
    $title.Font.Name = 'Times New Roman'
    $title.Font.Size = 12
    $title.ParagraphFormat.Alignment = 1
    $title.Style = 'Title'

    $range = $doc.Range($doc.Content.End - 1, $doc.Content.End - 1)

    function Append-Paragraph([string]$text, [string]$style = '') {
        $r = $doc.Range($doc.Content.End - 1, $doc.Content.End - 1)
        $r.InsertAfter($text + "`r`n")
        if ($style) {
            $pRange = $doc.Range($r.Start, $r.End)
            $pRange.Style = $style
        }
    }

    function Append-Heading([string]$text) {
        Append-Paragraph $text 'Heading 2'
    }

    function Append-Caption([string]$label, [int]$number, [string]$titleText) {
        $r = $doc.Range($doc.Content.End - 1, $doc.Content.End - 1)
        $r.InsertAfter("$label $number — $titleText`r`n")
        $r.Style = 'Caption'
    }

    function Append-Field([string]$code) {
        $r = $doc.Range($doc.Content.End - 1, $doc.Content.End - 1)
        $doc.Fields.Add($r, -1, $code, $true) | Out-Null
        $r.InsertAfter("`r`n")
    }

    Append-Heading 'ЗУРГИЙН ЖАГСААЛТ'
    Append-Field 'TOC \h \z \c "Figure"'

    Append-Heading 'ХҮСНЭГТИЙН ЖАГСААЛТ'
    Append-Field 'TOC \h \z \c "Table"'

    Append-Heading '1. Системийн ерөнхий танилцуулга'
    Append-Paragraph 'Nomad Library нь номын каталог, худалдан авалт, цахим уншлагын явц, бүртгэл, тэмдэглэл, шүүмж болон административ удирдлагыг агуулсан MERN суурьтай вэб систем юм.'

    Append-Heading 'Технологийн орчин'
    $table = $doc.Tables.Add($doc.Range($doc.Content.End - 1, $doc.Content.End - 1), 7, 2)
    $table.Style = 'Table Grid'
    $table.Cell(1,1).Range.Text = 'Бүрэлдэхүүн'
    $table.Cell(1,2).Range.Text = 'Технологи / платформ'
    $rows = @(
        @('Frontend','React, Vite — Vercel'),
        @('Backend','Node.js, Express — Render'),
        @('Өгөгдлийн сан','MongoDB Atlas'),
        @('Файл хадгалах','Cloudflare R2'),
        @('Эх код, хувилбар','GitHub'),
        @('CDN / домайн хамгаалалт','Cloudflare')
    )
    for ($i=0; $i -lt $rows.Count; $i++) {
        $table.Cell($i+2,1).Range.Text = $rows[$i][0]
        $table.Cell($i+2,2).Range.Text = $rows[$i][1]
    }
    Append-Caption 'Хүснэгт' 1 'Системийн технологийн орчин ба платформ'

    Append-Heading '2. Use case диаграмм'
    Append-Paragraph 'Системд зочин, бүртгэлтэй хэрэглэгч болон админ гүйлгээнд оролцогчид оролцоно.'
    Append-Paragraph @'
Зочин: номын сан харах, ном хайх, номын дэлгэрэнгүй харах, бүртгүүлэх/нэвтрэх.
Бүртгэлтэй хэрэглэгч: ном хадгалах, сагсанд нэмэх, боть худалдан авах, купон хэрэглэх, номын боть унших, уншлагын явц хадгалах, тэмдэглэл/шүүмж үлдээх, мэдэгдэл харах.
Админ: ном, боть, хэрэглэгч, төлбөр, купон, шүүмж/мэдүүлэг удирдах.
'@
    Append-Caption 'Зураг' 1 'Системийн use case диаграмм'

    Append-Heading '3. Class диаграмм'
    $classTable = $doc.Tables.Add($doc.Range($doc.Content.End - 1, $doc.Content.End - 1), 11, 3)
    $classTable.Style = 'Table Grid'
    $classTable.Cell(1,1).Range.Text = 'Класс'
    $classTable.Cell(1,2).Range.Text = 'Гол атрибут'
    $classTable.Cell(1,3).Range.Text = 'Урвуу холбоо'
    $classRows = @(
        @('User','_id, name, email, password, googleId, role, status','Purchase, Progress, Annotation, Review, SavedBook, Notification'),
        @('Book','title, author, category, bookType, price, isPublished','Volume, Purchase, Review, SavedBook'),
        @('Volume','book, volumeNumber, title, pdfUrl, price, previewPages','Book, Purchase, Progress'),
        @('Purchase','user, book, volume, amount, paymentStatus, paymentMethod, couponCode','User, Book, Volume'),
        @('ReadingProgress','user, book, volume, currentPage, totalPages, isCompleted','User, Volume'),
        @('ReadingLog','user, volume, startedAt, lastReadAt','User, Volume'),
        @('Annotation','user, volume, page, text, selectedText, color','User, Volume'),
        @('Review','user, book, rating, comment, isVisible','User, Book'),
        @('SavedBook','user, book','User, Book'),
        @('Notification','user, title, message, type, isRead','User')
    )
    for ($i=0; $i -lt $classRows.Count; $i++) {
        $classTable.Cell($i+2,1).Range.Text = $classRows[$i][0]
        $classTable.Cell($i+2,2).Range.Text = $classRows[$i][1]
        $classTable.Cell($i+2,3).Range.Text = $classRows[$i][2]
    }
    Append-Caption 'Хүснэгт' 2 'Системийн гол Mongoose класс, атрибут ба холбоо'

    Append-Heading '4. Объектын диаграмм'
    Append-Paragraph 'user1: User; _id=u1001; name=Бат; role=user'
    Append-Paragraph 'book1: Book; _id=b2001; title=Номын нэр; bookType=series'
    Append-Paragraph 'volume1: Volume; _id=v3001; volumeNumber=1; price=15000'
    Append-Paragraph 'purchase1: Purchase; _id=p4001; amount=13500; paymentStatus=paid; couponCode=BOOK10'
    Append-Paragraph 'progress1: ReadingProgress; currentPage=42; totalPages=120; isCompleted=false'
    Append-Caption 'Зураг' 2 'Худалдан авалтын бүдүүвч объектын байдал'

    Append-Heading '5. Sequence диаграмм'
    Append-Heading '5.1 Нэвтрэх процесс'
    Append-Paragraph 'Хэрэглэгч → Frontend → Auth API → MongoDB Atlas: И-мэйл болон нууц үгээр нэвтрэх хүсэлт илгээгдэнэ.'
    Append-Paragraph 'Auth API — хэрэглэгчийн мэдээлэл, нууц үг, эрхийн түвшин, blocked статусыг шалгана.'
    Append-Paragraph 'Амжилттай бол JWT token, амжилтгүй бол 401/403 хариу буцаана.'
    Append-Caption 'Зураг' 3 'Нэвтрэлтийн sequence диаграмм'

    Append-Heading '5.2 Боть худалдан авах процесс'
    Append-Paragraph 'Хэрэглэгч → Frontend → Purchase API → MongoDB Atlas → WIRE: Худалдан авалт үүсгэнэ.'
    Append-Paragraph 'WIRE PaymentIntent үүсгэж, гар утсан банкны аппликэйшнээр QPay QR уншуулж төлбөр хийнэ.'
    Append-Paragraph 'Төлбөр амжилттай бол Purchase хийсэн бүртгэлийг yusgena, хэрэглэгчид номын унших эрх олгоно.'
    Append-Caption 'Зураг' 4 'Боть худалдан авах sequence диаграмм'

    Append-Heading '5.3 Ном унших процесс'
    Append-Paragraph 'Хэрэглэгч Nomad Library-ээс номын боть сонгоно. Reading API худалдан авалт эсвэл үнэгүй эрхтэй эсэхийг шалгана.'
    Append-Paragraph 'Зөвшөөрөгдсөн бол file token үүсгээд Cloudflare R2-ээс PDF stream авах, уншлагын явцыг MongoDB-д хадгална.'
    Append-Caption 'Зураг' 5 'Ном унших sequence диаграмм'

    Append-Heading '6. Activity диаграмм'
    Append-Paragraph 'Номын дэлгэрэнгүй хуудас нээх → нэвтрэх шалгах → боть сонгох → үнэ ба худалдан авалтын эрх шалгах → купон/төлбөр → R2-аас PDF авах → унших явц хадгалах.'
    Append-Caption 'Зураг' 6 'Худалдан авалт ба ном унших activity диаграмм'

    Append-Heading '7. Deployment архитектур'
    Append-Paragraph 'GitHub эх кодыг хадгалж, Vercel дээр React frontend, Render дээр Node.js backend-г байршуулна.'
    Append-Paragraph 'Render backend нь MongoDB Atlas болон Cloudflare R2-д холбогдоно.'
    Append-Caption 'Зураг' 7 'Системийн deployment архитектур'

    Append-Heading '8. ТОВЧИЛСОН ҮГИЙН ЖАГСААЛТ'
    $abbr = $doc.Tables.Add($doc.Range($doc.Content.End - 1, $doc.Content.End - 1), 12, 2)
    $abbr.Style = 'Table Grid'
    $abbr.Cell(1,1).Range.Text = 'Товчилсон үг'
    $abbr.Cell(1,2).Range.Text = 'Тайлбар'
    $abbrRows = @(
        @('API','Application Programming Interface — систем хоорондын интерфейс'),
        @('JWT','JSON Web Token — хэрэглэгчийн танилтын токен'),
        @('PDF','Portable Document Format — зөөврийн баримт бичгийн формат'),
        @('R2','Cloudflare R2 объект хадгалах үйлчилгээ'),
        @('CDN','Content Delivery Network — агуулга түгээх сүлжээ'),
        @('CI/CD','Continuous Integration/Continuous Deployment — тасралтгүй интеграц/хүргэлт'),
        @('CRUD','Create, Read, Update, Delete — өгөгдөлд хийх үндсэн үйлдэл'),
        @('OAuth','Нэвтрэх болон зөвшөөрөл олгох стандарт протокол'),
        @('OTP','One-Time Password — нэг удаагийн нууц үг'),
        @('ObjectId','MongoDB өгөгдлийн бичлэгийн уникал таних код'),
        @('REST','Representational State Transfer — REST API архитектурын хэв маяг')
    )
    for ($i=0; $i -lt $abbrRows.Count; $i++) {
        $abbr.Cell($i+2,1).Range.Text = $abbrRows[$i][0]
        $abbr.Cell($i+2,2).Range.Text = $abbrRows[$i][1]
    }
    Append-Caption 'Хүснэгт' 3 'Системийн товчилсон үгийн тайлбар'

    Append-Heading '9. ГАДААД ҮГИЙН ТАЙЛБАР'
    $glossary = $doc.Tables.Add($doc.Range($doc.Content.End - 1, $doc.Content.End - 1), 11, 2)
    $glossary.Style = 'Table Grid'
    $glossary.Cell(1,1).Range.Text = 'Гадаад үг'
    $glossary.Cell(1,2).Range.Text = 'Монгол тайлбар'
    $glossaryRows = @(
        @('Actor','Системтэй харилцдаг хэрэглэгч эсвэл гадны байгууллага'),
        @('Use case','Системийн хэрэглэгчийн үйл ажиллагааны үе'),
        @('Frontend','Хэрэглэгчийн browser-д ажиллах интерфейс'),
        @('Backend','Сервер талд ажиллах бизнес логик ба өгөгдлийн үйлдэл'),
        @('Endpoint','API-ийн тодорхой хаяг/функц'),
        @('Object storage','Файлыг объект хэлбэрээр хадгалдаг үүлэн санах ой'),
        @('Stream','Файлыг бөөнөөр дамжуулах арга'),
        @('Deployment','Системийг ажиллах орчинд байршуулж идэвхжүүлэх үйл явц'),
        @('Repository','Эх кодуудыг хадгалдаг хувилбарын сан'),
        @('Preview','Бүтэн эрх олгосноос өмнө харах хязгаарлагдсан агуулга')
    )
    for ($i=0; $i -lt $glossaryRows.Count; $i++) {
        $glossary.Cell($i+2,1).Range.Text = $glossaryRows[$i][0]
        $glossary.Cell($i+2,2).Range.Text = $glossaryRows[$i][1]
    }
    Append-Caption 'Хүснэгт' 4 'Системийн гадаад үгийн тайлбар'

    Append-Heading '10. Ерөнхий дүгнэлт'
    Append-Paragraph 'Энэхүү дипломын ажлын хүрээнд цахим номын худалдаа, бүртгэл, нэвтрэлт, төлбөр тооцоо, номын унших эрх болон агуулгын удирдлагыг хамарсан MERN суурьтай вэб систем бүтээн хөгжүүлсэн.'
    Append-Paragraph 'Frontend React/Vite, backend Node.js/Express, өгөгдлийн сан MongoDB Atlas, PDF/зураг объект хадгалалт Cloudflare R2, эх кодын удирдлага GitHub, frontend deploy Vercel, backend deploy Render платформууд дээр ажилладаг.'
    Append-Paragraph 'Систем нь имэйл/нууц үгтэй бүртгэл, Gmail OAuth нэвтрэлт, OTP-ээр нууц үг сэргээх, bcrypt hash, JWT эрхийн хамгаалалт, админ/хэрэглэгчийн role-based хандалт болон WIRE PaymentIntent/QPay QR төлбөрийн процессийг агуулна.'
    Append-Paragraph 'Цаашид олон хэлний интерфейс, нэмэлт төлбөрийн оператор, unit/integration test, analytics, автомат backup, реальном цагийн мэдэгдэл, PWA/mobile app болон offline уншлагыг нэмж, системийн найдвартай ажиллагааг сайжруулах боломжтой.'
    Append-Paragraph 'Ерөнхий дүгнэлтэд Nomad Library нь MERN веб технологи, үүлэн платформ, нууцлал хамгаалах, төлбөрийн API, баталгаажуулалт, object storage-ийг практик хэрэгжүүлсэн цахим номын худалдааны платформ болохыг харуулж байна.'

    Append-Heading '11. Ашигласан эх сурвалж'
    Append-Field 'BIBLIOGRAPHY'
    $sources = @(
        'Cloudflare. _Cloudflare R2 Documentation_. https://developers.cloudflare.com/r2/.',
        'MongoDB. _MongoDB Atlas Documentation_. https://www.mongodb.com/docs/atlas/.',
        'Render. _Render Documentation_. https://render.com/docs/.',
        'Vercel. _Vercel Documentation_. https://vercel.com/docs/.',
        'GitHub. _GitHub Docs_. https://docs.github.com/.',
        'Meta Open Source. _React Documentation_. https://react.dev/.',
        'OpenJS Foundation. _Express.js Documentation_. https://expressjs.com/.',
        'Mongoose. _Mongoose ODM Documentation_. https://mongoosejs.com/docs/.',
        'Jones, M., Bradley, J., Sakimura, N. _JSON Web Token (JWT)_. RFC 7519. https://datatracker.ietf.org/doc/html/rfc7519. 2015.',
        'WIRE. _WIRE Payment Platform_. https://wire.mn/.',
        'WIRE. _WIRE Invoices Project_. https://app.wire.mn/project/invoices.',
        'WIRE. _WIRE API Documentation_. https://docs.wire.mn/docs.',
        'Dashzeveg, T. _Nomad Library GitHub Repository_. https://github.com/tsdashzeveg1212-max/nomadlibrary.'
    )
    foreach ($source in $sources) { Append-Paragraph $source }

    $doc.Fields.Update()
    $doc.SaveAs2($outPath, 16)
    Write-Output $outPath
}
finally {
    if ($doc) { $doc.Close($false) }
    $word.Quit()
    [Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
}
