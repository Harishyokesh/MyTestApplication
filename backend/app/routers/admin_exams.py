from typing import Annotated
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.core.security import get_current_admin, hash_password
from app.models.exam import Exam, ExamAssignment, Option, Question
from app.models.user import Admin, Student, User
from app.schemas.admin import (
    AssignStudentsRequest,
    ExamAdminOut,
    ExamCreate,
    ExamUpdate,
    PaginatedResponse,
    QuestionAdminOut,
    QuestionCreate,
    StudentAdminOut,
    StudentCreate,
)
from app.services.excel_service import parse_questions_excel

router = APIRouter(prefix="/admin", tags=["Admin - Exams & Questions"])


def _exam_to_out(db: Session, exam: Exam) -> ExamAdminOut:
    q_count = db.query(func.count(Question.id)).filter(Question.exam_id == exam.id).scalar() or 0
    a_count = (
        db.query(func.count(ExamAssignment.id)).filter(ExamAssignment.exam_id == exam.id).scalar() or 0
    )
    return ExamAdminOut(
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
        show_results=exam.show_results,
        is_published=exam.is_published,
        created_at=exam.created_at,
        question_count=q_count,
        assigned_count=a_count,
    )


@router.get("/exams", response_model=PaginatedResponse[ExamAdminOut])
def list_exams(
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    total = db.query(func.count(Exam.id)).scalar() or 0
    exams = (
        db.query(Exam)
        .order_by(Exam.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = [_exam_to_out(db, e) for e in exams]
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("/exams", response_model=ExamAdminOut, status_code=status.HTTP_201_CREATED)
def create_exam(
    payload: ExamCreate,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    exam = Exam(created_by=admin.id, **payload.model_dump())
    db.add(exam)
    db.commit()
    db.refresh(exam)
    return _exam_to_out(db, exam)


@router.get("/exams/{exam_id}", response_model=ExamAdminOut)
def get_exam(
    exam_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return _exam_to_out(db, exam)


@router.put("/exams/{exam_id}", response_model=ExamAdminOut)
def update_exam(
    exam_id: int,
    payload: ExamUpdate,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    updates = payload.model_dump(exclude_unset=True)
    for key, val in updates.items():
        setattr(exam, key, val)
    if exam.end_time <= exam.start_time:
        raise HTTPException(status_code=400, detail="end_time must be after start_time")
    db.commit()
    db.refresh(exam)
    return _exam_to_out(db, exam)


@router.delete("/exams/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exam(
    exam_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    db.delete(exam)
    db.commit()


@router.get("/exams/{exam_id}/questions", response_model=PaginatedResponse[QuestionAdminOut])
def list_questions(
    exam_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
):
    total = db.query(func.count(Question.id)).filter(Question.exam_id == exam_id).scalar() or 0
    questions = (
        db.query(Question)
        .options(selectinload(Question.options))
        .filter(Question.exam_id == exam_id)
        .order_by(Question.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PaginatedResponse(items=questions, total=total, page=page, page_size=page_size)


@router.post("/exams/{exam_id}/questions", response_model=QuestionAdminOut, status_code=status.HTTP_201_CREATED)
def add_question(
    exam_id: int,
    payload: QuestionCreate,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    q = Question(exam_id=exam_id, question_text=payload.question_text, marks=payload.marks)
    q.options = [Option(option_text=o.option_text, is_correct=o.is_correct) for o in payload.options]
    db.add(q)
    db.commit()
    db.refresh(q)
    return q


@router.put("/questions/{question_id}", response_model=QuestionAdminOut)
def update_question(
    question_id: int,
    payload: QuestionCreate,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    q = db.query(Question).options(selectinload(Question.options)).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    q.question_text = payload.question_text
    q.marks = payload.marks
    q.options.clear()
    db.flush()
    for o in payload.options:
        q.options.append(Option(option_text=o.option_text, is_correct=o.is_correct))
    db.commit()
    db.refresh(q)
    return q


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    question_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    db.delete(q)
    db.commit()


@router.post("/exams/{exam_id}/questions/upload-excel")
async def upload_questions_excel(
    exam_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
    file: UploadFile = File(...),
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    if not file.filename.lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Only .xlsx Excel files are supported")

    contents = await file.read()
    parsed = parse_questions_excel(contents)

    for item in parsed:
        q = Question(exam_id=exam_id, question_text=item["question_text"], marks=item["marks"])
        q.options = [
            Option(option_text=o["option_text"], is_correct=o["is_correct"])
            for o in item["options"]
        ]
        db.add(q)

    db.commit()
    return {"inserted": len(parsed), "exam_id": exam_id}


@router.get("/students", response_model=PaginatedResponse[StudentAdminOut])
def list_students(
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
    search: str = Query("", max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
):
    query = db.query(Student).join(User, Student.user_id == User.id)
    if search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.full_name.ilike(like),
                User.email.ilike(like),
                Student.roll_number.ilike(like),
            )
        )

    total = query.count()
    students = (
        query.order_by(Student.roll_number.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = [
        StudentAdminOut(
            id=s.id,
            user_id=s.user_id,
            email=s.user.email,
            full_name=s.user.full_name,
            roll_number=s.roll_number,
            department=s.department,
            batch=s.batch,
            is_active=s.user.is_active,
        )
        for s in students
    ]
    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("/students", response_model=StudentAdminOut, status_code=status.HTTP_201_CREATED)
def create_student(
    payload: StudentCreate,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(Student).filter(Student.roll_number == payload.roll_number.strip()).first():
        raise HTTPException(status_code=400, detail="Roll number already exists")

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        role="student",
        is_active=True,
    )
    db.add(user)
    db.flush()

    student = Student(
        user_id=user.id,
        roll_number=payload.roll_number.strip(),
        department=payload.department,
        batch=payload.batch,
    )
    db.add(student)
    db.commit()
    db.refresh(student)

    return StudentAdminOut(
        id=student.id,
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        roll_number=student.roll_number,
        department=student.department,
        batch=student.batch,
        is_active=user.is_active,
    )


@router.get("/exams/{exam_id}/assignments")
def get_exam_assignments(
    exam_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    rows = db.query(ExamAssignment.student_id).filter(ExamAssignment.exam_id == exam_id).all()
    return {"exam_id": exam_id, "student_ids": [r[0] for r in rows]}


@router.post("/exams/{exam_id}/assign")
def assign_students(
    exam_id: int,
    payload: AssignStudentsRequest,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    existing = {
        r[0]
        for r in db.query(ExamAssignment.student_id).filter(ExamAssignment.exam_id == exam_id).all()
    }
    valid_students = {
        r[0] for r in db.query(Student.id).filter(Student.id.in_(payload.student_ids)).all()
    }
    added = 0
    for sid in valid_students:
        if sid not in existing:
            db.add(ExamAssignment(exam_id=exam_id, student_id=sid))
            added += 1
    db.commit()
    return {"exam_id": exam_id, "newly_assigned": added}


@router.post("/exams/{exam_id}/assign-all")
def assign_all_students(
    exam_id: int,
    admin: Annotated[Admin, Depends(get_current_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    existing = {
        r[0]
        for r in db.query(ExamAssignment.student_id).filter(ExamAssignment.exam_id == exam_id).all()
    }
    all_students = [r[0] for r in db.query(Student.id).all()]
    added = 0
    for sid in all_students:
        if sid not in existing:
            db.add(ExamAssignment(exam_id=exam_id, student_id=sid))
            added += 1
    db.commit()
    return {"exam_id": exam_id, "newly_assigned": added}
