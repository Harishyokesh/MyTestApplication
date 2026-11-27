# Online Examination Portal

A full-stack Online Examination Portal built with **React + Vite + Tailwind CSS** and **Python FastAPI + SQLAlchemy + MySQL**, designed for conducting timed MCQ examinations with per-student question/option randomization, server-side timer, automatic answer saving, browser-based proctoring, Excel import/export, and Locust load testing.

## Project Structure

- `backend/` — FastAPI REST API, SQLAlchemy ORM models, Pydantic schemas, JWT auth, Excel services
- `frontend/` — React + Vite + Tailwind CSS (Admin & Student dashboards + distraction-free Exam Runner)
- `load_tests/` — Locust load test suite for simulating concurrent students

## Browser-Based Monitoring Limitations

Browser-based monitoring (`Fullscreen API`, `visibilitychange`, `window.blur`) logs focus loss and fullscreen exits and can warn, flag, or auto-submit after a configured threshold. However, **a standard web application cannot prevent or detect** OS-level screenshots, external phones/cameras, secondary monitors, or virtual machines.
