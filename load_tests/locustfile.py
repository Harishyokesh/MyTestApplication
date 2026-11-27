"""
Locust load test simulating up to 500 concurrent students taking an MCQ exam.

Prerequisites:
1. Start FastAPI with multiple workers and tuned MySQL pool:
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
2. Seed test students (e.g. student1@test.edu .. student500@test.edu) and
   assign them to an active published exam (EXAM_ID).
3. Run Locust:
   locust -f load_tests/locustfile.py --host=http://127.0.0.1:8000
"""
import os
import random
from locust import HttpUser, between, task


EXAM_ID = int(os.getenv("LOAD_TEST_EXAM_ID", "1"))
STUDENT_PASSWORD = os.getenv("LOAD_TEST_STUDENT_PASSWORD", "StudentPass123!")
STUDENT_COUNT = int(os.getenv("LOAD_TEST_STUDENT_COUNT", "500"))


class StudentExamUser(HttpUser):
    wait_time = between(2, 6)

    def on_start(self):
        # Pick a deterministic student index per simulated user
        idx = random.randint(1, STUDENT_COUNT)
        email = f"student{idx}@test.edu"
        resp = self.client.post(
            "/api/auth/login",
            json={"email": email, "password": STUDENT_PASSWORD},
            name="/api/auth/login",
        )
        if resp.status_code != 200:
            self.token = None
            self.attempt_id = None
            self.questions = []
            return

        self.token = resp.json()["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}

        start_resp = self.client.post(
            f"/api/student/exams/{EXAM_ID}/start",
            headers=self.headers,
            name="/api/student/exams/[id]/start",
        )
        if start_resp.status_code == 200:
            data = start_resp.json()
            self.attempt_id = data["attempt_id"]
            self.questions = data["questions"]
            self.q_index = 0
            self.submitted = data["status"] != "in_progress"
        else:
            self.attempt_id = None
            self.questions = []
            self.submitted = True

    @task(5)
    def answer_next_question(self):
        if not self.attempt_id or self.submitted or not self.questions:
            return
        if self.q_index >= len(self.questions):
            self.submit_exam()
            return

        q = self.questions[self.q_index]
        chosen = random.choice(q["options"])
        self.client.put(
            f"/api/student/attempts/{self.attempt_id}/answer",
            headers=self.headers,
            json={
                "question_id": q["id"],
                "selected_option_id": chosen["id"],
                "is_marked_for_review": random.random() < 0.1,
            },
            name="/api/student/attempts/[id]/answer",
        )
        self.q_index += 1

    @task(1)
    def submit_exam(self):
        if not self.attempt_id or self.submitted:
            return
        if self.q_index < len(self.questions):
            return
        resp = self.client.post(
            f"/api/student/attempts/{self.attempt_id}/submit",
            headers=self.headers,
            name="/api/student/attempts/[id]/submit",
        )
        if resp.status_code == 200:
            self.submitted = True
