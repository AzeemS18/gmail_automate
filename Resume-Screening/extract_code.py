import json

notebook_path = r"c:\Users\ssali\resume ml\Resume-Screening\Resume_Screening.ipynb"
output_path = r"c:\Users\ssali\resume ml\Resume-Screening\notebook_code.py"

with open(notebook_path, "r", encoding="utf-8") as f:
    nb = json.load(f)

with open(output_path, "w", encoding="utf-8") as f_out:
    for cell in nb["cells"]:
        if cell["cell_type"] == "code":
            source = "".join(cell["source"])
            f_out.write(source)
            f_out.write("\n" + "="*80 + "\n")
