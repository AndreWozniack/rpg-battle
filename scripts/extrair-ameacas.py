import sys
import pypdf
from typing import Iterable, Optional

def extract_text_from_pdf(pdf_path: str, pages: Optional[Iterable[int]] = None) -> str:
    try:
        reader = pypdf.PdfReader(pdf_path)
    except FileNotFoundError:
        print(f"Error: The file '{pdf_path}' was not found.", file=sys.stderr)
        return ""
    except Exception as e:
        print(f"Error loading PDF '{pdf_path}': {e}", file=sys.stderr)
        return ""

    num_pages = len(reader.pages)
    
    # Default to all pages if none are specified
    if pages is None:
        pages = range(num_pages)
        
    text_list = []
    for page_num in pages:
        if not (0 <= page_num < num_pages):
            print(f"Warning: Page index {page_num} is out of bounds. Skipping.", file=sys.stderr)
            continue
            
        try:
            page_text = reader.pages[page_num].extract_text()
            if page_text:
                text_list.append(page_text)
        except Exception as e:
            print(f"Error extracting page {page_num} from '{pdf_path}': {e}", file=sys.stderr)
            
    return "\n".join(text_list) + "\n"

if __name__ == "__main__":
    print("Script pronto para extração.")
