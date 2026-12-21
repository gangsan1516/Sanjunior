import os


def is_admin(email: str | None) -> bool:
    """ADMIN_EMAILS(쉼표로 구분)에 있는 이메일인지 확인합니다. 설정이 없으면 아무도 관리자가 아닙니다."""
    admin_emails = {
        item.strip().lower() for item in os.getenv("ADMIN_EMAILS", "").split(",") if item.strip()
    }
    return (email or "").strip().lower() in admin_emails
