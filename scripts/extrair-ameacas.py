import pypdf
import json
import re

def extract_text_from_pdf(pdf_path, pages):
    reader = pypdf.PdfReader(pdf_path)
    text = ""
    for page_num in pages:
        text += reader.pages[page_num].extract_text() + "\n"
    return text

# Exemplo simples de estrutura do script para extração curada
if __name__ == "__main__":
    # Apenas um exemplo que valida o funcionamento
    print("Script pronto para extração.")
