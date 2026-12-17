# FinSphere

FinSphere answers a practical question. Across all my cards, which merchants and categories account for the most spending?

Create a personal vault, give a card a nickname and choose the statement closing month. Select one or more text PDFs for that card and period. Repeat for other cards. The reader groups text by page coordinates and looks for numeric US dates, an optional posting date, a description and a final dollar amount. Dates without a year use the closing month to infer the year.

Review the matched rows before saving. Change a category, mark payments, remove an incorrect row or add a missing transaction manually. Filters apply to all dashboard totals. Refunds reduce spending. Payments are excluded. Percentages use the sum of positive category totals. Merchant grouping uses the exact extracted description.

PDF.js runs locally. Only the extracted records and generated row IDs persist in the encrypted vault. IDs use the PDF digest, page and line so two identical charges on separate lines survive. Re-exported PDFs and overlapping periods can still duplicate purchases.

The reader is heuristic. It cannot guarantee support for every issuer, including Amex, Discover and Apple Card. Image-only statements, encrypted PDFs, wrapped rows, foreign currencies and unusual credit formats need manual review. Reconcile each batch against the statement. No bank login or payment capability is present.
