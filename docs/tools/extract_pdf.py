from pypdf import PdfReader
import sys
for src, dst in [(r"docs/partie3.pdf", r"docs/partie3.txt"), (r"docs/partie2.pdf", r"docs/partie2.txt")]:
    r = PdfReader(src)
    out = []
    for i, page in enumerate(r.pages, 1):
        out.append(f"\n===== PAGE {i} =====\n")
        out.append(page.extract_text() or "")
    text = "".join(out)
    open(dst, "w", encoding="utf-8").write(text)
    print(src, "pages:", len(r.pages), "chars:", len(text))
