from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_student
from app.models.attempt import ExamAttempt, Result
from app.models.exam import Exam
from app.models.user import Student
from app.schemas.student import (
    SaveAnswerRequest,
    SaveAnswerResponse,
    StudentResultOut,
    ViolationRequest,
    ViolationResponse,
)
from app.services.exam_service import (
    record_violation,
    save_student_answer,
    submit_attempt,
)

router = APIRouter(prefix="/student", tags=["Student - Attempt & Security"])


@router.put("/attempts/{attempt_id}/answer", response_model=SaveAnswerResponse)
def save_answer(
    attempt_id: int,
    payload: SaveAnswerRequest,
    student: Annotated[Student, Depends(get_current_student)],
    db: Annotated[Session, Depends(get_db)],
):
    attempt = (
        db.query(ExamAttempt)
        .filter(ExamAttempt.id == attempt_id, ExamAttempt.student_id == student.id)
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    saved_at = save_student_answer(
        db=db,
        attempt=attempt,
        question_id=payload.question_id,
        selected_option_id=payload.selected_option_id,
        is_marked_for_review=payload.is_marked_for_review,
    )
    return SaveAnswerResponse(
        question_id=payload.question_id,
        selected_option_id=payload.selected_option_id,
        is_marked_for_review=payload.is_marked_for_review,
        saved_at=saved_at,
    )


@router.post("/attempts/{attempt_id}/violations", response_model=ViolationResponse)
def log_violation(
    attempt_id: int,
    payload: ViolationRequest,
    student: Annotated[Student, Depends(get_current_student)],
    db: Annotated[Session, Depends(get_db)],
):
    data = record_violation(
        db=db,
        attempt_id=attempt_id,
        student_id=student.id,
        violation_type=payload.violation_type,
        details=payload.details,
    )
    return ViolationResponse(**data)


@router.post("/attempts/{attempt_id}/submit", response_model=StudentResultOut)
def submit_exam_attempt(
    attempt_id: int,
    student: Annotated[Student, Depends(get_current_student)],
    db: Annotated[Session, Depends(get_db)],
    auto: bool = False,
):
    final_status = "auto_submitted" if auto else "submitted"
    result = submit_attempt(db, attempt_id=attempt_id, student_id=student.id, final_status=final_status)
    attempt = db.query(ExamAttempt).filter(ExamAttempt.id == attempt_id).first()
    exam = db.query(Exam).filter(Exam.id == attempt.exam_id).first()

    if not exam.show_results:
        return StudentResultOut(
            attempt_id=attempt.id,
            exam_id=exam.id,
            exam_title=exam.title,
            status=attempt.status,
            total_questions=result.total_questions,
            attempted_count=result.attempted_count,
            correct_count=0,
            wrong_count=0,
            score=0.0,
            max_score=result.max_score,
            percentage=0.0,
            violation_count=attempt.violation_count,
            is_flagged=attempt.is_flagged,
            submitted_at=attempt.submitted_at,
            results_published=False,
        )

    return StudentResultOut(
        attempt_id=attempt.id,
        exam_id=exam.id,
        exam_title=exam.title,
        status=attempt.status,
        total_questions=result.total_questions,
        attempted_count=result.attempted_count,
        correct_count=result.correct_count,
        wrong_count=result.wrong_count,
        score=result.score,
        max_score=result.max_score,
        percentage=result.percentage,
        violation_count=attempt.violation_count,
        is_flagged=attempt.is_flagged,
        submitted_at=attempt.submitted_at,
        results_published=True,
    )


@router.get("/attempts/{attempt_id}/result", response_model=StudentResultOut)
def get_student_result(
    attempt_id: int,
    student: Annotated[Student, Depends(get_current_student)],
    db: Annotated[Session, Depends(get_db)],
):
    attempt = (
        db.query(ExamAttempt)
        .filter(ExamAttempt.id == attempt_id, ExamAttempt.student_id == student.id)
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    if attempt.status == "in_progress":
        raise HTTPException(status_code=400, detail="Examination is still in progress")

    exam = db.query(Exam).filter(Exam.id == attempt.exam_id).first()
    result = db.query(Result).filter(Result.attempt_id == attempt.id).first()
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")

    if not exam.show_results:
        return StudentResultOut(
            attempt_id=attempt.id,
            exam_id=exam.id,
            exam_title=exam.title,
            status=attempt.status,
            total_questions=result.total_questions,
            attempted_count=result.attempted_count,
            correct_count=0,
            wrong_count=0,
            score=0.0,
            max_score=result.max_score,
            percentage=0.0,
            violation_count=attempt.violation_count,
            is_flagged=attempt.is_flagged,
            submitted_at=attempt.submitted_at,
            results_published=False,
        )

    return StudentResultOut(
        attempt_id=attempt.id,
        exam_id=exam.id,
        exam_title=exam.title,
        status=attempt.status,
        total_questions=result.total_questions,
        attempted_count=result.attempted_count,
        correct_count=result.correct_count,
        wrong_count=result.wrong_count,
        score=result.score,
        max_score=result.max_score,
        percentage=result.percentage,
        violation_count=attempt.violation_count,
        is_flagged=attempt.is_flagged,
        submitted_at=attempt.submitted_at,
        results_published=True,
    )
