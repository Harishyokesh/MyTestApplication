from datetime import datetime
from typing import Dict, List, Literal
from pydantic import BaseModel


class StudentOptionOut(BaseModel):
    id: int
    option_text: str


class StudentQuestionOut(BaseModel):
    id: int
    question_text: str
    marks: float
    options: List[StudentOptionOut]


class SavedAnswerState(BaseModel):
    selected_option_id: int | None = None
    is_marked_for_review: bool = False


class StudentExamListItem(BaseModel):
    id: int
    title: str
    description: str | None
    duration_minutes: int
    total_marks: float
    negative_marking: bool
    negative_marks_per_wrong: float
    start_time: datetime
    end_time: datetime
    show_results: bool
    question_count: int
    attempt_status: str | None = None
    attempt_id: int | None = None
    score: float | None = None
    max_score: float | None = None
    percentage: float | None = None


class ExamInstructionsOut(BaseModel):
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
    question_count: int
    attempt_status: str | None = None


class AttemptStateOut(BaseModel):
    attempt_id: int
    exam_id: int
    exam_title: str
    status: str
    started_at: datetime
    expires_at: datetime
    server_time: datetime
    remaining_seconds: int
    max_violations: int
    auto_submit_on_violation: bool
    violation_count: int
    is_flagged: bool
    questions: List[StudentQuestionOut]
    saved_answers: Dict[int, SavedAnswerState]


class SaveAnswerRequest(BaseModel):
    question_id: int
    selected_option_id: int | None = None
    is_marked_for_review: bool = False


class SaveAnswerResponse(BaseModel):
    question_id: int
    selected_option_id: int | None
    is_marked_for_review: bool
    saved_at: datetime


class ViolationRequest(BaseModel):
    violation_type: Literal["fullscreen_exit", "tab_switch", "window_blur"]
    details: str | None = None


class ViolationResponse(BaseModel):
    violation_count: int
    max_violations: int
    is_flagged: bool
    auto_submitted: bool
    status: str


class StudentResultOut(BaseModel):
    attempt_id: int
    exam_id: int
    exam_title: str
    status: str
    total_questions: int
    attempted_count: int
    correct_count: int
    wrong_count: int
    score: float
    max_score: float
    percentage: float
    violation_count: int
    is_flagged: bool
    submitted_at: datetime | None
    results_published: bool
