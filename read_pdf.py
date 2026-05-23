import fitz
import sys
import io

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

doc = fitz.open(r'C:\Users\acer\AppData\Local\Temp\Zalo Temp\TempDownloads\KTPM_2021600500_Quan_Anh_Duc_Slide.pdf')
print(f'Total slides: {len(doc)}')
for i, page in enumerate(doc):
    text = page.get_text()
    print(f'\n--- Slide {i+1} ---')
    print(text)
