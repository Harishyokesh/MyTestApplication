from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_student
from app.models.attempt import ExamAttempt, Result
from app.models.exam import Exam, ExamAssignment, Question
from app.models.user import Student
from app.schemas.student import (
    AttemptStateOut,
    ExamInstructionsOut,
    StudentExamListItem,
)
from app.services.exam_service import build_attempt_state, start_or_restore_attempt

router = APIRouter(prefix="/student", tags=["Student - Examinations"])


@router.get("/exams", response_model=List[StudentExamListItem])
def list_available_exams(
    student: Annotated[Student, Depends(get_current_student)],
    db: Annotated[Session, Depends(get_db)],
):
    exams = (
        db.query(Exam)
        .join(ExamAssignment, ExamAssignment.exam_id == Exam.id)
        .filter(ExamAssignment.student_id == student.id, Exam.is_published.is_(True))
        .order_by(Exam.start_time.desc())
        .all()
    )
    if not exams:
        return []

    exam_ids = [e.id for e in exams]
    q_counts = dict(
        db.query(Question.exam_id, func.count(Question.id))
        .filter(Question.exam_id.in_(exam_ids))
        .group_by(Question.exam_id)
        .all()
    )
    attempts = (
        db.query(ExamAttempt)
        .filter(ExamAttempt.student_id == student.id, ExamAttempt.exam_id.in_(exam_ids))
        .all()
    )
    attempt_by_exam = {a.exam_id: a for a in attempts}

    results = (
        db.query(Result)
        .filter(Result.student_id == student.id, Result.exam_id.in_(exam_ids))
        .all()
    )
    result_by_exam = {r.exam_id: r for r in results}

    output: List[StudentExamListItem] = []
    for e in exams:
        att = attempt_by_exam.get(e.id)
        res = result_by_exam.get(e.id) if e.show_results else None
        output.append(
            StudentExamListItem(
                id=e.id,
                title=e.title,
                description=e.description,
                duration_minutes=e.duration_minutes,
                total_marks=e.total_marks,
                negative_marking=e.negative_marking,
                negative_marks_per_wrong=e.negative_marks_per_wrong,
                start_time=e.start_time,
                end_time=e.end_time,
                show_results=e.show_results,
                question_count=q_counts.get(e.id, 0),
                attempt_status=att.status if att else None,
                attempt_id=att.id if att else None,
                score=res.score if res else None,
                max_score=res.max_score if res else None,
                percentage=res.percentage if res else None,
            )
        )
    return output


@router.get("/exams/{exam_id}/instructions", response_model=ExamInstructionsOut)
def get_exam_instructions(
    exam_id: int,
    student: Annotated[Student, Depends(get_current_student)],
    db: Annotated[Session, Depends(get_db)],
):
    assigned = (
        db.query(ExamAssignment)
        .filter(ExamAssignment.exam_id == exam_id, ExamAssignment.student_id == student.id)
        .first()
    )
    if not assigned:
        raise HTTPException(status_code=403, detail="You are not assigned to this exam")

    exam = db.query(Exam).filter(Exam.id == exam_id, Exam.is_published.is_(True)).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    q_count = db.query(func.count(Question.id)).filter(Question.exam_id == exam_id).scalar() or 0
    attempt = (
        db.query(ExamAttempt)
        .filter(ExamAttempt.exam_id == exam_id, ExamAttempt.student_id == student.id)
        .first()
    )
    return ExamInstructionsOut(
        id=exam.id,
        title=exam.title,
        description=exam.description,
        instructions=exam.instructions,
        duration_minutes=exam.duration_minutes,
        total_marks=exam.total_marks,
        negative_marking=exam.negative_marking,
        negative_marks_per_wrong=exam.negative_marks_per_wrong,
        start_time=exam.start_time,
        end_time=exam.end_time,
        max_violations=exam.max_violations,
        auto_submit_on_violation=exam.auto_submit_on_violation,
        question_count=q_count,
        attempt_status=attempt.status if attempt else None,
    )


@router.post("/exams/{exam_id}/start", response_model=AttemptStateOut)
def start_exam(
    exam_id: int,
    student: Annotated[Student, Depends(get_current_student)],
    db: Annotated[Session, Depends(get_db)],
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return start_or_restore_attempt(db, exam, student)


@router.get("/attempts/{attempt_id}/state", response_model=AttemptStateOut)
def restore_attempt_state(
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
    exam = db.query(Exam).filter(Exam.id == attempt.exam_id).first()
    return build_attempt_state(db, attempt, exam)
