from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

main_path = r'd:\Projects-m\book-website\Diplom_System_Analysis_Final.docx'
chapter_path = r'd:\Projects-m\book-website\Chapter3_Postman_API_Tests_Updated.docx'
output_path = r'd:\Projects-m\book-website\NomadLibrary_Diplom_Complete.docx'

main = Document(main_path)
chapter = Document(chapter_path)

page_break = OxmlElement('w:p')
r = OxmlElement('w:r')
break_el = OxmlElement('w:br')
break_el.set(qn('w:type'), 'page')
r.append(break_el)
page_break.append(r)
main._element.body.insert(-1, page_break)

for child in chapter._element.body:
    if child.tag == qn('w:sectPr'):
        continue
    main._element.body.insert(-1, child)

settings = main.settings.element
update_fields = OxmlElement('w:updateFields')
update_fields.set(qn('w:val'), 'true')
settings.append(update_fields)

main.save(output_path)
print(output_path)
