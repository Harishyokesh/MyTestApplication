from io import BytesIO
from typing import List
from fastapi import HTTPException, status
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font


def parse_questions_excel(file_bytes: bytes) -> List[dict]:
    """
    Parse MCQ questions from an Excel (.xlsx) workbook.
    Expected columns (case-insensitive header row):
    question_text | option_a | option_b | option_c | option_d | correct_option | marks
    """
    try:
        wb = load_workbook(filename=BytesIO(file_bytes), read_only=True, data_only=True)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid Excel file: {exc}",
        )

    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    if len(rows) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Excel file must include a header row and at least one question row",
        )

    headers = [str(c).strip().lower() if c is not None else "" for c in rows[0]]
    required = ["question_text", "option_a", "option_b", "option_c", "option_d", "correct_option"]
    missing = [col for col in required if col not in headers]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Missing required columns: {', '.join(missing)}",
        )

    idx = {col: headers.index(col) for col in headers if col}
    parsed: List[dict] = []
    errors: List[str] = []

    for row_num, row in enumerate(rows[1:], start=2):
        if all(cell is None or str(cell).strip() == "" for cell in row):
            continue

        q_text = str(row[idx["question_text"]] or "").strip()
        opt_a = str(row[idx["option_a"]] or "").strip()
        opt_b = str(row[idx["option_b"]] or "").strip()
        opt_c = str(row[idx["option_c"]] or "").strip()
        opt_d = str(row[idx["option_d"]] or "").strip()
        correct = str(row[idx["correct_option"]] or "").strip().upper()
        marks_raw = row[idx["marks"]] if "marks" in idx and idx["marks"] < len(row) else 1.0

        if not q_text:
            errors.append(f"Row {row_num}: question_text is empty")
            continue

        options_map = {"A": opt_a, "B": opt_b, "C": opt_c, "D": opt_d}
        if any(not v for v in options_map.values()):
            errors.append(f"Row {row_num}: all four options (A-D) are required")
            continue

        if correct not in options_map:
            errors.append(f"Row {row_num}: correct_option must be A, B, C, or D")
            continue

        try:
            marks = float(marks_raw) if marks_raw not in (None, "") else 1.0
            if marks <= 0:
                raise ValueError
        except (TypeError, ValueError):
            errors.append(f"Row {row_num}: marks must be a positive number")
            continue

        parsed.append(
            {
                "question_text": q_text,
                "marks": marks,
                "options": [
                    {"option_text": text, "is_correct": (key == correct)}
                    for key, text in options_map.items()
                ],
            }
        )

    if errors:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="; ".join(errors[:10]),
        )
    if not parsed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid question rows found in Excel file",
        )
    return parsed


def export_results_excel(exam_title: str, rows: List[dict]) -> bytes:
    """Generate an .xlsx report of exam results."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Exam Results"

    headers = [
        "Roll Number",
        "Student Name",
        "Email",
        "Department",
        "Batch",
        "Status",
        "Violations",
        "Flagged",
        "Total Questions",
        "Attempted",
        "Correct",
        "Wrong",
        "Score",
        "Max Score",
        "Percentage (%)",
        "Submitted At (UTC)",
    ]
    ws.append(headers)
    for cell in ws[1]:
        cell.font = Font(bold=True)

    for r in rows:
        ws.append(
            [
                r["roll_number"],
                r["student_name"],
                r["email"],
                r["department"] or "",
                r["batch"] or "",
                r["status"],
                r["violation_count"],
                "Yes" if r["is_flagged"] else "No",
                r["total_questions"],
                r["attempted_count"],
                r["correct_count"],
                r["wrong_count"],
                r["score"],
                r["max_score"],
                r["percentage"],
                r["submitted_at"].strftime("%Y-%m-%d %H:%M:%S") if r["submitted_at"] else "",
            ]
        )

    output = BytesIO()
    wb.save(output)
    output.seek(0)
    return output.getvalue()
