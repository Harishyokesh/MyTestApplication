import random
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, status
from sqlalchemy.dialects.mysql import insert as mysql_insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.models.attempt import ExamAttempt, ExamViolation, Result, StudentAnswer
from app.models.exam import Exam, ExamAssignment, Option, Question
from app.models.user import Student
from app.schemas.student import (
    AttemptStateOut,
    SavedAnswerState,
    StudentOptionOut,
    StudentQuestionOut,
)

settings = get_settings()


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def start_or_restore_attempt(db: Session, exam: Exam, student: Student) -> AttemptStateOut:
    """Create a shuffled attempt or restore an existing attempt on refresh/reconnect."""
    now = utcnow()

    assigned = (
        db.query(ExamAssignment)
        .filter(ExamAssignment.exam_id == exam.id, ExamAssignment.student_id == student.id)
        .first()
    )
    if not assigned:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not assigned to this exam")

    if not exam.is_published:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Exam is not published")

    attempt = (
        db.query(ExamAttempt)
        .filter(ExamAttempt.exam_id == exam.id, ExamAttempt.student_id == student.id)
        .first()
    )

    if attempt is None:
        if now < exam.start_time:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Exam has not started yet")
        if now > exam.end_time:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Exam window has ended")

        questions = (
            db.query(Question)
            .options(selectinload(Question.options))
            .filter(Question.exam_id == exam.id)
            .all()
        )
        if not questions:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Exam has no questions")

        question_ids = [q.id for q in questions]
        random.shuffle(question_ids)

        option_order_map: dict[str, list[int]] = {}
        for q in questions:
            opt_ids = [o.id for o in q.options]
            random.shuffle(opt_ids)
            option_order_map[str(q.id)] = opt_ids

        computed_expiry = min(now + timedelta(minutes=exam.duration_minutes), exam.end_time)
        attempt = ExamAttempt(
            exam_id=exam.id,
            student_id=student.id,
            status="in_progress",
            started_at=now,
            expires_at=computed_expiry,
            question_order=question_ids,
            option_order_map=option_order_map,
        )
        db.add(attempt)
        try:
            db.commit()
            db.refresh(attempt)
        except IntegrityError:
            db.rollback()
            attempt = (
                db.query(ExamAttempt)
                .filter(ExamAttempt.exam_id == exam.id, ExamAttempt.student_id == student.id)
                .first()
            )
            if attempt is None:
                raise HTTPException(status_code=500, detail="Could not initialize attempt")

    if attempt.status == "in_progress" and now > attempt.expires_at:
        submit_attempt(db, attempt.id, student.id, final_status="auto_submitted", enforce_grace=False)
        db.refresh(attempt)

    return build_attempt_state(db, attempt, exam)


def build_attempt_state(db: Session, attempt: ExamAttempt, exam: Exam) -> AttemptStateOut:
    """Build the ordered question/option payload without exposing correct answers."""
    now = utcnow()
    questions = (
        db.query(Question)
        .options(selectinload(Question.options))
        .filter(Question.exam_id == exam.id)
        .all()
    )
    q_by_id = {q.id: q for q in questions}

    ordered_questions: list[StudentQuestionOut] = []
    for qid in attempt.question_order:
        q = q_by_id.get(qid)
        if not q:
            continue
        opt_by_id = {o.id: o for o in q.options}
        ordered_opt_ids = attempt.option_order_map.get(str(qid), [o.id for o in q.options])
        ordered_opts = [
            StudentOptionOut(id=opt_by_id[oid].id, option_text=opt_by_id[oid].option_text)
            for oid in ordered_opt_ids
            if oid in opt_by_id
        ]
        ordered_questions.append(
            StudentQuestionOut(
                id=q.id,
                question_text=q.question_text,
                marks=q.marks,
                options=ordered_opts,
            )
        )

    saved_rows = db.query(StudentAnswer).filter(StudentAnswer.attempt_id == attempt.id).all()
    saved_answers = {
        row.question_id: SavedAnswerState(
            selected_option_id=row.selected_option_id,
            is_marked_for_review=row.is_marked_for_review,
        )
        for row in saved_rows
    }

    remaining = max(0, int((attempt.expires_at - now).total_seconds())) if attempt.status == "in_progress" else 0

    return AttemptStateOut(
        attempt_id=attempt.id,
        exam_id=exam.id,
        exam_title=exam.title,
        status=attempt.status,
        started_at=attempt.started_at,
        expires_at=attempt.expires_at,
        server_time=now,
        remaining_seconds=remaining,
        max_violations=exam.max_violations,
        auto_submit_on_violation=exam.auto_submit_on_violation,
        violation_count=attempt.violation_count,
        is_flagged=attempt.is_flagged,
        questions=ordered_questions,
        saved_answers=saved_answers,
    )


def save_student_answer(
    db: Session,
    attempt: ExamAttempt,
    question_id: int,
    selected_option_id: int | None,
    is_marked_for_review: bool,
) -> datetime:
    """Idempotently save or update a student's answer using MySQL ON DUPLICATE KEY UPDATE."""
    now = utcnow()
    if attempt.status != "in_progress":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Attempt already submitted")

    grace_limit = attempt.expires_at + timedelta(seconds=settings.SUBMIT_GRACE_SECONDS)
    if now > grace_limit:
        submit_attempt(db, attempt.id, attempt.student_id, final_status="auto_submitted", enforce_grace=False)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Exam time has expired")

    question = (
        db.query(Question)
        .filter(Question.id == question_id, Question.exam_id == attempt.exam_id)
        .first()
    )
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found in this exam")

    if selected_option_id is not None:
        option = (
            db.query(Option)
            .filter(Option.id == selected_option_id, Option.question_id == question_id)
            .first()
        )
        if not option:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid option for question")

    stmt = mysql_insert(StudentAnswer).values(
        attempt_id=attempt.id,
        question_id=question_id,
        selected_option_id=selected_option_id,
        is_marked_for_review=is_marked_for_review,
        updated_at=now,
    )
    stmt = stmt.on_duplicate_key_update(
        selected_option_id=stmt.inserted.selected_option_id,
        is_marked_for_review=stmt.inserted.is_marked_for_review,
        updated_at=now,
    )
    db.execute(stmt)
    db.commit()
    return now


def record_violation(
    db: Session,
    attempt_id: int,
    student_id: int,
    violation_type: str,
    details: str | None = None,
) -> dict:
    """Log a proctoring violation and flag or auto-submit if threshold is reached."""
    attempt = (
        db.query(ExamAttempt)
        .filter(ExamAttempt.id == attempt_id, ExamAttempt.student_id == student_id)
        .with_for_update()
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")

    exam = db.query(Exam).filter(Exam.id == attempt.exam_id).first()
    if attempt.status != "in_progress":
        return {
            "violation_count": attempt.violation_count,
            "max_violations": exam.max_violations,
            "is_flagged": attempt.is_flagged,
            "auto_submitted": True,
            "status": attempt.status,
        }

    db.add(
        ExamViolation(
            attempt_id=attempt.id,
            violation_type=violation_type,
            details=details[:255] if details else None,
            occurred_at=utcnow(),
        )
    )
    attempt.violation_count += 1

    auto_submitted = False
    if attempt.violation_count >= exam.max_violations:
        attempt.is_flagged = True
        if exam.auto_submit_on_violation:
            db.commit()
            submit_attempt(db, attempt.id, student_id, final_status="flagged_submitted", enforce_grace=False)
            db.refresh(attempt)
            auto_submitted = True
        else:
            db.commit()
    else:
        db.commit()

    return {
        "violation_count": attempt.violation_count,
        "max_violations": exam.max_violations,
        "is_flagged": attempt.is_flagged,
        "auto_submitted": auto_submitted,
        "status": attempt.status,
    }


def submit_attempt(
    db: Session,
    attempt_id: int,
    student_id: int,
    final_status: str = "submitted",
    enforce_grace: bool = True,
) -> Result:
    """Atomically finalize an attempt and calculate marks on the backend."""
    attempt = (
        db.query(ExamAttempt)
        .filter(ExamAttempt.id == attempt_id, ExamAttempt.student_id == student_id)
        .with_for_update()
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")

    if attempt.status != "in_progress":
        existing_result = db.query(Result).filter(Result.attempt_id == attempt.id).first()
        if existing_result:
            return existing_result

    now = utcnow()
    if enforce_grace and now > attempt.expires_at + timedelta(seconds=settings.SUBMIT_GRACE_SECONDS):
        final_status = "auto_submitted"

    exam = db.query(Exam).filter(Exam.id == attempt.exam_id).first()
    questions = (
        db.query(Question)
        .options(selectinload(Question.options))
        .filter(Question.exam_id == exam.id)
        .all()
    )
    answers = db.query(StudentAnswer).filter(StudentAnswer.attempt_id == attempt.id).all()
    answer_by_q = {a.question_id: a for a in answers}

    total_questions = len(questions)
    attempted_count = 0
    correct_count = 0
    wrong_count = 0
    score = 0.0
    max_score = 0.0

    for q in questions:
        max_score += float(q.marks)
        correct_opt_ids = {o.id for o in q.options if o.is_correct}
        ans = answer_by_q.get(q.id)
        if ans and ans.selected_option_id is not None:
            attempted_count += 1
            if ans.selected_option_id in correct_opt_ids:
                correct_count += 1
                score += float(q.marks)
            else:
                wrong_count += 1
                if exam.negative_marking and exam.negative_marks_per_wrong > 0:
                    score -= float(exam.negative_marks_per_wrong)

    score = round(score, 2)
    max_score = round(max_score, 2)
    percentage = round((score / max_score) * 100.0, 2) if max_score > 0 else 0.0

    attempt.status = final_status
    attempt.submitted_at = now

    result = Result(
        attempt_id=attempt.id,
        exam_id=exam.id,
        student_id=student_id,
        total_questions=total_questions,
        attempted_count=attempted_count,
        correct_count=correct_count,
        wrong_count=wrong_count,
        score=score,
        max_score=max_score,
        percentage=percentage,
        calculated_at=now,
    )
    db.add(result)
    db.commit()
    db.refresh(result)
    return result
