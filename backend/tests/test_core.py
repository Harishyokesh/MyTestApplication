from io import BytesIO
from openpyxl import Workbook
import pytest

from app.core.security import create_access_token, hash_password, verify_password
from app.schemas.admin import QuestionCreate
from app.services.excel_service import export_results_excel, parse_questions_excel


def test_password_hashing_and_verification():
    hashed = hash_password("SecretPass123!")
    assert hashed != "SecretPass123!"
    assert verify_password("SecretPass123!", hashed) is True
    assert verify_password("WrongPass", hashed) is False


def test_jwt_token_creation():
    token = create_access_token(user_id=42, role="student")
    assert isinstance(token, str)
    assert len(token) > 20


def test_question_schema_requires_single_correct_option():
    with pytest.raises(ValueError):
        QuestionCreate(
            question_text="2 + 2 = ?",
            marks=1.0,
            options=[
                {"option_text": "3", "is_correct": False},
                {"option_text": "4", "is_correct": False},
            ],
        )


def test_excel_question_import_and_results_export():
    wb = Workbook()
    ws = wb.active
    ws.append(["question_text", "option_a", "option_b", "option_c", "option_d", "correct_option", "marks"])
    ws.append(["Capital of France?", "Berlin", "Paris", "Rome", "Madrid", "B", 2])
    buf = BytesIO()
    wb.save(buf)

    parsed = parse_questions_excel(buf.getvalue())
    assert len(parsed) == 1
    assert parsed[0]["question_text"] == "Capital of France?"
    assert parsed[0]["marks"] == 2.0
    assert parsed[0]["options"][1]["is_correct"] is True

    exported = export_results_excel(
        "Sample Exam",
        [
            {
                "roll_number": "CS001",
                "student_name": "Test Student",
                "email": "student@example.com",
                "department": "CSE",
                "batch": "2026",
                "status": "submitted",
                "violation_count": 0,
                "is_flagged": False,
                "total_questions": 1,
                "attempted_count": 1,
                "correct_count": 1,
                "wrong_count": 0,
                "score": 2.0,
                "max_score": 2.0,
                "percentage": 100.0,
                "submitted_at": None,
            }
        ],
    )
    assert len(exported) > 100
