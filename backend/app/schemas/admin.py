from datetime import datetime
from typing import Generic, List, TypeVar
from pydantic import BaseModel, EmailStr, Field, model_validator

T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    page_size: int


class OptionCreate(BaseModel):
    option_text: str = Field(min_length=1)
    is_correct: bool = False


class OptionAdminOut(BaseModel):
    id: int
    option_text: str
    is_correct: bool

    model_config = {"from_attributes": True}


class QuestionCreate(BaseModel):
    question_text: str = Field(min_length=1)
    marks: float = Field(gt=0, default=1.0)
    options: List[OptionCreate] = Field(min_length=2, max_length=6)

    @model_validator(mode="after")
    def validate_single_correct_option(self):
        correct_count = sum(1 for o in self.options if o.is_correct)
        if correct_count != 1:
            raise ValueError("Each question must have exactly 1 correct option")
        return self


class QuestionAdminOut(BaseModel):
    id: int
    exam_id: int
    question_text: str
    marks: float
    options: List[OptionAdminOut]

    model_config = {"from_attributes": True}


class ExamCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str | None = None
    instructions: str | None = None
    duration_minutes: int = Field(ge=1, le=600)
    total_marks: float = Field(ge=0, default=0.0)
    negative_marking: bool = False
    negative_marks_per_wrong: float = Field(ge=0, default=0.0)
    start_time: datetime
    end_time: datetime
    max_violations: int = Field(ge=1, le=50, default=3)
    auto_submit_on_violation: bool = True
    show_results: bool = False
    is_published: bool = False

    @model_validator(mode="after")
    def validate_window(self):
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        return self


class ExamUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = None
    instructions: str | None = None
    duration_minutes: int | None = Field(default=None, ge=1, le=600)
    total_marks: float | None = Field(default=None, ge=0)
    negative_marking: bool | None = None
    negative_marks_per_wrong: float | None = Field(default=None, ge=0)
    start_time: datetime | None = None
    end_time: datetime | None = None
    max_violations: int | None = Field(default=None, ge=1, le=50)
    auto_submit_on_violation: bool | None = None
    show_results: bool | None = None
    is_published: bool | None = None


class ExamAdminOut(BaseModel):
    id: int
    title: str
    description: str | None
    instructions: str | None
    duration_minutes: int
    total_marks: float
    negative_marking: bool
    negative_marks_per_wrong: float
    start_time: datetime
    end_time: datetime
    max_violations: int
    auto_submit_on_violation: bool
    show_results: bool
    is_published: bool
    created_at: datetime
    question_count: int = 0
    assigned_count: int = 0

    model_config = {"from_attributes": True}


class StudentCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=150)
    password: str = Field(min_length=6, max_length=128)
    roll_number: str = Field(min_length=1, max_length=64)
    department: str | None = None
    batch: str | None = None


class StudentAdminOut(BaseModel):
    id: int
    user_id: int
    email: EmailStr
    full_name: str
    roll_number: str
    department: str | None
    batch: str | None
    is_active: bool


class AssignStudentsRequest(BaseModel):
    student_ids: List[int] = Field(min_length=1)


class RecentResultOut(BaseModel):
    exam_id: int
    exam_title: str
    student_name: str
    roll_number: str
    score: float
    max_score: float
    percentage: float
    calculated_at: datetime


class DashboardStatsOut(BaseModel):
    total_students: int
    total_examinations: int
    active_examinations: int
    completed_examinations: int
    recent_results: List[RecentResultOut]


class LiveAttemptOut(BaseModel):
    attempt_id: int
    student_id: int
    student_name: str
    roll_number: str
    status: str
    started_at: datetime
    expires_at: datetime
    submitted_at: datetime | None
    answered_count: int
    total_questions: int
    violation_count: int
    is_flagged: bool


class ExamResultAdminOut(BaseModel):
    result_id: int
    attempt_id: int
    student_id: int
    student_name: str
    email: str
    roll_number: str
    department: str | None
    batch: str | None
    status: str
    violation_count: int
    is_flagged: bool
    total_questions: int
    attempted_count: int
    correct_count: int
    wrong_count: int
    score: float
    max_score: float
    percentage: float
    submitted_at: datetime | None
