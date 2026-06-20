import pypdf

def extract_text_from_pdf(pdf_path, pages=None):
    try:
        reader = pypdf.PdfReader(pdf_path)
        num_pages = len(reader.pages)
        
        # Default to all pages if none are specified
        if pages is None:
            pages = range(num_pages)
            
        text_list = []
        for page_num in pages:
            if not (0 <= page_num < num_pages):
                print(f"Warning: Page index {page_num} is out of bounds. Skipping.")
                continue
                
            page_text = reader.pages[page_num].extract_text()
            if page_text:
                text_list.append(page_text)
                
        return "\n".join(text_list) + "\n"
    except FileNotFoundError:
        print(f"Error: The file '{pdf_path}' was not found.")
        return ""
    except Exception as e:
        print(f"Error reading PDF '{pdf_path}': {e}")
        return ""

if __name__ == "__main__":
    print("Script pronto para extração.")
