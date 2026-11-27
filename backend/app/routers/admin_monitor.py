from datetime import datetime, timezone
from io import BytesIO
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_admin
from app.models.attempt import ExamAttempt, Result, StudentAnswer
from app.models.exam import Exam, Question
from app.models.user import Admin, Student, User
from app.schemas.admin import (
    DashboardStatsOut,
    ExamResultAdminOut,
    LiveAttemptOut,
    PaginatedResponse,
    RecentResultOut,
)
from app.services.excel_service import export_results_excel

router = APIRouter(prefix="/admin", tags=["Admin - Monitoring & Results"])


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


@router.get("/dashboard", response_model=DashboardStatsOut)
def get_dashboard_stats(
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    now = utcnow()
    total_students = db.query(func.count(Student.id)).scalar() or 0
    total_exams = db.query(func.count(Exam.id)).scalar() or 0
    active_exams = (
        db.query(func.count(Exam.id))
        .filter(Exam.is_published.is_(True), Exam.start_time <= now, Exam.end_time >= now)
        .scalar()
        or 0
    )
    completed_exams = db.query(func.count(Exam.id)).filter(Exam.end_time < now).scalar() or 0

    recent_rows = (
        db.query(Result, Exam.title, User.full_name, Student.roll_number)
        .join(Exam, Result.exam_id == Exam.id)
        .join(Student, Result.student_id == Student.id)
        .join(User, Student.user_id == User.id)
        .order_by(Result.calculated_at.desc())
        .limit(10)
        .all()
    )
    recent_results = [
        RecentResultOut(
            exam_id=res.exam_id,
            exam_title=exam_title,
            student_name=full_name,
            roll_number=roll_number,
            score=res.score,
            max_score=res.max_score,
            percentage=res.percentage,
            calculated_at=res.calculated_at,
        )
        for res, exam_title, full_name, roll_number in recent_rows
    ]

    return DashboardStatsOut(
        total_students=total_students,
        total_examinations=total_exams,
        active_examinations=active_exams,
        completed_examinations=completed_exams,
        recent_results=recent_results,
    )


@router.get("/exams/{exam_id}/live", response_model=PaginatedResponse[LiveAttemptOut])
def get_live_exam_status(
    exam_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    total_questions = db.query(func.count(Question.id)).filter(Question.exam_id == exam_id).scalar() or 0
    total = db.query(func.count(ExamAttempt.id)).filter(ExamAttempt.exam_id == exam_id).scalar() or 0

    attempts = (
        db.query(ExamAttempt, Student.roll_number, User.full_name)
        .join(Student, ExamAttempt.student_id == Student.id)
        .join(User, Student.user_id == User.id)
        .filter(ExamAttempt.exam_id == exam_id)
        .order_by(ExamAttempt.started_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    attempt_ids = [a.id for a, _, _ in attempts]
    answered_counts = {}
    if attempt_ids:
        counts = (
            db.query(StudentAnswer.attempt_id, func.count(StudentAnswer.id))
            .filter(
                StudentAnswer.attempt_id.in_(attempt_ids),
                StudentAnswer.selected_option_id.isnot(None),
            )
            .group_by(StudentAnswer.attempt_id)
            .all()
        )
        answered_counts = {aid: cnt for aid, cnt in counts}

    items = [
        LiveAttemptOut(
            attempt_id=a.id,
            student_id=a.student_id,
            student_name=full_name,
            roll_number=roll_number,
            status=a.status,
            started_at=a.started_at,
            expires_at=a.expires_at,
            submitted_at=a.submitted_at,
            answered_count=answered_counts.get(a.id, 0),
            total_questions=total_questions,
            violation_count=a.violation_count,
            is_flagged=a.is_flagged,
        )
        for a, roll_number, full_name in attempts
    ]
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/exams/{exam_id}/results", response_model=PaginatedResponse[ExamResultAdminOut])
def get_exam_results(
    exam_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    total = db.query(func.count(Result.id)).filter(Result.exam_id == exam_id).scalar() or 0
    rows = (
        db.query(Result, ExamAttempt, Student, User)
        .join(ExamAttempt, Result.attempt_id == ExamAttempt.id)
        .join(Student, Result.student_id == Student.id)
        .join(User, Student.user_id == User.id)
        .filter(Result.exam_id == exam_id)
        .order_by(Result.score.desc(), Result.calculated_at.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = [
        ExamResultAdminOut(
            result_id=res.id,
            attempt_id=att.id,
            student_id=stu.id,
            student_name=usr.full_name,
            email=usr.email,
            roll_number=stu.roll_number,
            department=stu.department,
            batch=stu.batch,
            status=att.status,
            violation_count=att.violation_count,
            is_flagged=att.is_flagged,
            total_questions=res.total_questions,
            attempted_count=res.attempted_count,
            correct_count=res.correct_count,
            wrong_count=res.wrong_count,
            score=res.score,
            max_score=res.max_score,
            percentage=res.percentage,
            submitted_at=att.submitted_at,
        )
        for res, att, stu, usr in rows
    ]
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/exams/{exam_id}/results/export")
def export_exam_results_excel(
    exam_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    rows = (
        db.query(Result, ExamAttempt, Student, User)
        .join(ExamAttempt, Result.attempt_id == ExamAttempt.id)
        .join(Student, Result.student_id == Student.id)
        .join(User, Student.user_id == User.id)
        .filter(Result.exam_id == exam_id)
        .order_by(Result.score.desc())
        .all()
    )

    formatted = [
        {
            "roll_number": stu.roll_number,
            "student_name": usr.full_name,
            "email": usr.email,
            "department": stu.department,
            "batch": stu.batch,
            "status": att.status,
            "violation_count": att.violation_count,
            "is_flagged": att.is_flagged,
            "total_questions": res.total_questions,
            "attempted_count": res.attempted_count,
            "correct_count": res.correct_count,
            "wrong_count": res.wrong_count,
            "score": res.score,
            "max_score": res.max_score,
            "percentage": res.percentage,
            "submitted_at": att.submitted_at,
        }
        for res, att, stu, usr in rows
    ]
    excel_bytes = export_results_excel(exam.title, formatted)
    safe_title = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in exam.title)[:50]
    return StreamingResponse(
        BytesIO(excel_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{safe_title}_results.xlsx"'},
    )
