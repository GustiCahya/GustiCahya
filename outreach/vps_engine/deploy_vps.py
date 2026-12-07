"""
Deployer Klinik Outreach Engine ke VPS (43.163.87.24)
-----------------------------------------------------
Mengunggah worker, daftar lead ber-email terverifikasi, dan membaca
kredensial SMTP/IMAP/Telegram dari D:\\projects\\Influencer\\engine_outreach\\.env
untuk ditulis langsung sebagai .env di VPS (tanpa disimpan di repo).
"""

from __future__ import annotations

import sys
from pathlib import Path

import paramiko
from dotenv import dotenv_values

VPS_HOST = "43.163.87.24"
VPS_PORT = 22
VPS_USER = "root"
REMOTE_PATH = "/root/projects/klinik-outreach"
SERVICE_NAME = "klinik-outreach"

LOCAL_DIR = Path(__file__).resolve().parent
INFLUENCER_ENV = Path(r"D:\projects\Influencer\engine_outreach\.env")
LEADS_CSVS = {
    "klinik-email-prospects.csv": LOCAL_DIR.parent / "leads" / "klinik-email-prospects.csv",
    "hotel-villa-prospects.csv": LOCAL_DIR.parent / "leads" / "hotel-villa" / "hotel-villa-prospects.csv",
    "kontraktor-prospects.csv": LOCAL_DIR.parent / "leads" / "kontraktor" / "kontraktor-prospects.csv",
    "law-firm-prospects.csv": LOCAL_DIR.parent / "leads" / "law-firm" / "law-firm-prospects.csv",
}


def build_remote_env() -> str:
    if not INFLUENCER_ENV.exists():
        raise FileNotFoundError(f"Env sumber tidak ditemukan: {INFLUENCER_ENV}")
    src = dotenv_values(INFLUENCER_ENV)

    smtp_user = src.get("SMTP_USER", "")
    smtp_pass = src.get("SMTP_PASS", "")
    if not (smtp_user and smtp_pass):
        raise ValueError("SMTP_USER / SMTP_PASS kosong di .env sumber.")

    lines = [
        f'SMTP_HOST="{src.get("SMTP_HOST", "smtp.gmail.com")}"',
        f'SMTP_PORT="{src.get("SMTP_PORT", "587")}"',
        f'SMTP_USER="{smtp_user}"',
        f'SMTP_PASS="{smtp_pass}"',
        'SMTP_FROM_NAME="Gusti Cahya"',
        f'SMTP_FROM_EMAIL="{smtp_user}"',
        f'IMAP_HOST="{src.get("IMAP_HOST", "imap.gmail.com")}"',
        f'IMAP_PORT="{src.get("IMAP_PORT", "993")}"',
        f'IMAP_USER="{src.get("IMAP_USER", smtp_user)}"',
        f'IMAP_PASS="{src.get("IMAP_PASS", smtp_pass)}"',
        f'OPENROUTER_API_KEY="{src.get("OPENROUTER_API_KEY", "")}"',
        f'OPENROUTER_MODEL="{src.get("OPENROUTER_MODEL", "deepseek/deepseek-chat")}"',
        f'TELEGRAM_BOT_TOKEN="{src.get("TELEGRAM_BOT_TOKEN", "")}"',
        f'TELEGRAM_ADMIN_CHAT_ID="{src.get("TELEGRAM_ADMIN_CHAT_ID", "")}"',
        'DEMO_URL="https://gusticahya.com/demo-klinik"',
        'MAX_DAILY_SENDS="16"',
        'SEND_INTERVAL_MINUTES="15"',
        'POLL_INTERVAL_SECONDS="300"',
        'DRY_RUN="false"',
    ]
    return "\n".join(lines) + "\n"


def deploy() -> None:
    for csv_path in LEADS_CSVS.values():
        if not csv_path.exists():
            raise FileNotFoundError(f"CSV leads tidak ditemukan: {csv_path}")

    env_content = build_remote_env()

    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(VPS_HOST, port=VPS_PORT, username=VPS_USER, timeout=15)
    print(f"Terhubung ke {VPS_USER}@{VPS_HOST}")

    def exec_cmd(cmd: str) -> tuple[str, str]:
        _, stdout, stderr = ssh.exec_command(cmd)
        out = stdout.read().decode(errors="ignore").strip()
        err = stderr.read().decode(errors="ignore").strip()
        if out:
            print(out)
        if err:
            print("STDERR:", err, file=sys.stderr)
        return out, err

    exec_cmd(f"mkdir -p {REMOTE_PATH}")

    sftp = ssh.open_sftp()
    for fname in ("config.py", "outreach_worker.py", "test_outreach_worker.py", "requirements.txt"):
        sftp.put(str(LOCAL_DIR / fname), f"{REMOTE_PATH}/{fname}")
    for remote_name, csv_path in LEADS_CSVS.items():
        sftp.put(str(csv_path), f"{REMOTE_PATH}/{remote_name}")

    with sftp.file(f"{REMOTE_PATH}/.env", "w") as f:
        f.write(env_content)

    service_content = f"""[Unit]
Description=Klinik Cold Outreach Engine (Sellbird + SMTP/IMAP)
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory={REMOTE_PATH}
ExecStart={REMOTE_PATH}/venv/bin/python {REMOTE_PATH}/outreach_worker.py
Restart=always
RestartSec=15
StandardOutput=append:{REMOTE_PATH}/outreach.log
StandardError=append:{REMOTE_PATH}/outreach_err.log

[Install]
WantedBy=multi-user.target
"""
    with sftp.file(f"/etc/systemd/system/{SERVICE_NAME}.service", "w") as f:
        f.write(service_content)
    sftp.close()

    exec_cmd(
        f"if [ ! -d '{REMOTE_PATH}/venv' ]; then python3 -m venv {REMOTE_PATH}/venv; fi && "
        f"{REMOTE_PATH}/venv/bin/pip install --quiet -r {REMOTE_PATH}/requirements.txt && "
        f"cd {REMOTE_PATH} && {REMOTE_PATH}/venv/bin/python -m unittest -v test_outreach_worker.py && "
        f"{REMOTE_PATH}/venv/bin/python {REMOTE_PATH}/outreach_worker.py --test-smtp && "
        f"systemctl daemon-reload && systemctl enable {SERVICE_NAME} && systemctl restart {SERVICE_NAME} && "
        f"sleep 2 && systemctl is-active {SERVICE_NAME}"
    )
    ssh.close()
    print("Deploy dan verifikasi SMTP/IMAP + systemd selesai.")


if __name__ == "__main__":
    deploy()
