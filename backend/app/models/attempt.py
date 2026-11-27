from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class ExamAttempt(Base):
    __tablename__ = "exam_attempts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    exam_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("exams.id", ondelete="CASCADE"), nullable=False
    )
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[str] = mapped_column(
        Enum("in_progress", "submitted", "auto_submitted", "flagged_submitted", name="attempt_status_enum"),
        default="in_progress",
        nullable=False,
    )
    started_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    question_order: Mapped[list] = mapped_column(JSON, nullable=False)
    option_order_map: Mapped[dict] = mapped_column(JSON, nullable=False)
    violation_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_flagged: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    exam: Mapped["Exam"] = relationship(back_populates="attempts")
    student: Mapped["Student"] = relationship(back_populates="attempts")
    answers: Mapped[list["StudentAnswer"]] = relationship(
        back_populates="attempt", cascade="all, delete-orphan"
    )
    violations: Mapped[list["ExamViolation"]] = relationship(
        back_populates="attempt", cascade="all, delete-orphan"
    )
    result: Mapped["Result | None"] = relationship(
        back_populates="attempt", uselist=False, cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("exam_id", "student_id", name="uq_exam_student_attempt"),
        Index("ix_attempts_status_expires", "status", "expires_at"),
    )


class StudentAnswer(Base):
    __tablename__ = "student_answers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    attempt_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("exam_attempts.id", ondelete="CASCADE"), nullable=False
    )
    question_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False
    )
    selected_option_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("options.id", ondelete="SET NULL"), nullable=True
    )
    is_marked_for_review: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    attempt: Mapped["ExamAttempt"] = relationship(back_populates="answers")

    __table_args__ = (
        UniqueConstraint("attempt_id", "question_id", name="uq_attempt_question_answer"),
    )


class ExamViolation(Base):
    __tablename__ = "exam_violations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    attempt_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("exam_attempts.id", ondelete="CASCADE"), nullable=False
    )
    violation_type: Mapped[str] = mapped_column(
        Enum("fullscreen_exit", "tab_switch", "window_blur", name="violation_type_enum"),
        nullable=False,
    )
    details: Mapped[str | None] = mapped_column(String(255), nullable=True)
    occurred_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

    attempt: Mapped["ExamAttempt"] = relationship(back_populates="violations")

    __table_args__ = (
        Index("ix_violations_attempt_time", "attempt_id", "occurred_at"),
    )


class Result(Base):
    __tablename__ = "results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    attempt_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("exam_attempts.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    exam_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("exams.id", ondelete="CASCADE"), nullable=False
    )
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False
    )
    total_questions: Mapped[int] = mapped_column(Integer, nullable=False)
    attempted_count: Mapped[int] = mapped_column(Integer, nullable=False)
    correct_count: Mapped[int] = mapped_column(Integer, nullable=False)
    wrong_count: Mapped[int] = mapped_column(Integer, nullable=False)
    score: Mapped[float] = mapped_column(Float, nullable=False)
    max_score: Mapped[float] = mapped_column(Float, nullable=False)
    percentage: Mapped[float] = mapped_column(Float, nullable=False)
    calculated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

    attempt: Mapped["ExamAttempt"] = relationship(back_populates="result")
    exam: Mapped["Exam"] = relationship(back_populates="results")
    student: Mapped["Student"] = relationship(back_populates="results")

    __table_args__ = (
        Index("ix_results_exam_score", "exam_id", "score"),
    )
