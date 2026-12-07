import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Config:
    SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER = os.getenv("SMTP_USER", "")
    SMTP_PASS = os.getenv("SMTP_PASS", "")
    SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "Gusti Cahya")
    SMTP_FROM_EMAIL = os.getenv("SMTP_FROM_EMAIL", SMTP_USER)

    IMAP_HOST = os.getenv("IMAP_HOST", "imap.gmail.com")
    IMAP_PORT = int(os.getenv("IMAP_PORT", "993"))
    IMAP_USER = os.getenv("IMAP_USER", SMTP_USER)
    IMAP_PASS = os.getenv("IMAP_PASS", SMTP_PASS)

    OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
    OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL", "deepseek/deepseek-chat")

    TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
    TELEGRAM_ADMIN_CHAT_ID = os.getenv("TELEGRAM_ADMIN_CHAT_ID", "")

    DEMO_URL = os.getenv("DEMO_URL", "https://gusticahya.com/demo-klinik")
    MAX_DAILY_SENDS = int(os.getenv("MAX_DAILY_SENDS", "16"))
    SEND_INTERVAL_MINUTES = int(os.getenv("SEND_INTERVAL_MINUTES", "15"))
    POLL_INTERVAL_SECONDS = int(os.getenv("POLL_INTERVAL_SECONDS", "300"))
    DRY_RUN = os.getenv("DRY_RUN", "false").lower() == "true"

    LEADS_CSV = Path(os.getenv("LEADS_CSV", str(BASE_DIR / "klinik-email-prospects.csv")))
    DB_PATH = Path(os.getenv("DB_PATH", str(BASE_DIR / "outreach.db")))

    NICHE_CSVS = {
        "klinik": LEADS_CSV,
        "hotel-villa": BASE_DIR / "hotel-villa-prospects.csv",
        "kontraktor": BASE_DIR / "kontraktor-prospects.csv",
        "law-firm": BASE_DIR / "law-firm-prospects.csv",
    }

    _env_banner = os.getenv("BANNER_PATH", "").strip()
    BANNER_PATH = Path(_env_banner) if _env_banner else None
