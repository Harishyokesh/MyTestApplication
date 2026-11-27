"""
CLI bootstrap script to initialize tables and create an initial Admin account.
Usage:
    python -m app.seed --email admin@example.com --password StrongPassword123 --name "Exam Admin"
"""
import argparse
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.user import Admin, User


def main():
    parser = argparse.ArgumentParser(description="Create initial admin user")
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", required=True)
    parser.add_argument("--name", default="System Administrator")
    parser.add_argument("--employee-id", default="ADM-001")
    args = parser.parse_args()

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        email = args.email.lower().strip()
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            print(f"User {email} already exists (role={existing.role}).")
            return

        user = User(
            email=email,
            password_hash=hash_password(args.password),
            full_name=args.name,
            role="admin",
            is_active=True,
        )
        db.add(user)
        db.flush()

        admin = Admin(user_id=user.id, employee_id=args.employee_id, department="Examination Cell")
        db.add(admin)
        db.commit()
        print(f"Created admin account: {email}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
