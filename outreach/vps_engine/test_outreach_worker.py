import unittest
from datetime import datetime, timedelta
from pathlib import Path

from config import Config
from outreach_worker import (
    NICHE_PROFILES,
    WIB,
    build_outreach_email_message,
    check_reminders,
    compose_followup_email,
    compose_sellbird_email,
    compose_wa_outreach,
    init_db,
    pick_next_followup,
    pick_next_prospect,
)


class OutreachEmailTests(unittest.TestCase):
    def test_sellbird_email_plain_text_all_niches_and_zero_dashes(self) -> None:
        self.assertIsNone(Config.BANNER_PATH)
        for niche, profile in NICHE_PROFILES.items():
            row = {
                "name": f"Contoh {profile['label']}",
                "niche": niche,
                "city": "Mataram",
                "website_status": "none",
                "website_url": "",
                "signal": "WA admin aktif",
            }
            subject, body = compose_sellbird_email(row)
            self.assertNotIn("\u2014", subject + body)
            self.assertNotIn("\u2013", subject + body)
            self.assertIn(profile["demo_url"], body)
            if niche == "hotel-villa":
                self.assertIn("15% sampai 20%", body)
                self.assertIn("WhatsApp AI", body)
                self.assertIn("Lombok", body)
                self.assertNotIn("Rp3 juta", body)
            else:
                self.assertIn("mulai Rp3 juta", body)
            self.assertIn("software engineer", body)
            self.assertNotIn("developer", body.lower())
            self.assertNotIn("tidak ingin menerima pesan lanjutan", body)
            wa_msg = compose_wa_outreach(row)
            self.assertIn("software engineer", wa_msg)
            self.assertNotIn("developer", wa_msg.lower())

            msg = build_outreach_email_message(
                "admin@example.com",
                subject,
                body,
                attachment_path=Config.BANNER_PATH,
            )
            self.assertEqual(msg.get_content_type(), "text/plain")
            self.assertFalse(msg.is_multipart())

    def test_pick_next_prospect_rotates_niches_and_prioritizes_tiers(self) -> None:
        conn = init_db(Path(":memory:"))
        rows = [
            ("Klinik Jkt", "klinik", "3_indonesia", "Jakarta", "k1@a.com", 1),
            ("Klinik Lombok", "klinik", "1_lombok", "Mataram", "k2@a.com", 1),
            ("Villa InvalidMX", "hotel-villa", "1_lombok", "Lombok", "v0@a.com", 0),
            ("Villa Bali", "hotel-villa", "2_bali", "Ubud", "v1@a.com", 1),
            ("Kontraktor Bali", "kontraktor", "2_bali", "Denpasar", "c1@a.com", 1),
            ("Law Lombok", "law-firm", "1_lombok", "Mataram", "l1@a.com", 1),
        ]
        conn.executemany(
            "INSERT INTO prospects (name, niche, region_tier, city, email, mx_verified) VALUES (?, ?, ?, ?, ?, ?)",
            rows,
        )
        today_wib = datetime.now(WIB).strftime("%Y-%m-%d")
        conn.execute(
            "INSERT INTO send_log (prospect_email, niche, sent_date, subject, created_at) VALUES (?, ?, ?, ?, ?)",
            ("k0@a.com", "klinik", today_wib, "s", "t"),
        )
        conn.commit()

        # klinik already has 1 send today, so hotel-villa goes next and skips mx_verified=0
        nxt = pick_next_prospect(conn)
        self.assertIsNotNone(nxt)
        self.assertEqual(nxt["email"], "v1@a.com")

        # Mark villa as sent today; next rotation picks kontraktor
        conn.execute("UPDATE prospects SET status = 'sent' WHERE email = 'v1@a.com'")
        conn.execute(
            "INSERT INTO send_log (prospect_email, niche, sent_date, subject, created_at) VALUES (?, ?, ?, ?, ?)",
            ("v1@a.com", "hotel-villa", today_wib, "s", "t"),
        )
        conn.commit()
        self.assertEqual(pick_next_prospect(conn)["email"], "c1@a.com")

        # When klinik is picked again later, 1_lombok beats 3_indonesia
        conn.execute("UPDATE prospects SET status = 'sent' WHERE email IN ('c1@a.com', 'l1@a.com')")
        conn.commit()
        self.assertEqual(pick_next_prospect(conn)["email"], "k2@a.com")

    def test_check_reminders_fires_once_on_target_dates_and_low_stock(self) -> None:
        from unittest.mock import patch

        conn = init_db(Path(":memory:"))
        conn.execute(
            "INSERT INTO prospects (name, niche, region_tier, city, email, mx_verified) "
            "VALUES ('Villa 1', 'hotel-villa', '1_lombok', 'Lombok', 'v@a.com', 1)"
        )
        conn.commit()

        with patch("outreach_worker.notify_telegram") as mock_tg:
            # Before target dates during office hours: only low_stock_hotel-villa fires
            fired_dec = check_reminders(conn, now_wib=datetime(2026, 12, 8, 9, 0, tzinfo=WIB))
            self.assertEqual(fired_dec, ["low_stock_hotel-villa"])
            # Repeating immediately does not duplicate
            self.assertEqual(check_reminders(conn, now_wib=datetime(2026, 12, 8, 9, 5, tzinfo=WIB)), [])

            # On 2027-01-05: date_2027_01_05 fires once
            fired_jan = check_reminders(conn, now_wib=datetime(2027, 1, 5, 9, 0, tzinfo=WIB))
            self.assertEqual(fired_jan, ["date_2027_01_05"])

            # On 2027-02-19: date_2027_02_19 fires once
            fired_feb = check_reminders(conn, now_wib=datetime(2027, 2, 19, 9, 0, tzinfo=WIB))
            self.assertEqual(fired_feb, ["date_2027_02_19"])
            self.assertEqual(mock_tg.call_count, 3)

    def test_pick_next_followup_respects_h_plus_4_and_priority(self) -> None:
        conn = init_db(Path(":memory:"))
        now = datetime(2026, 12, 21, 10, 0, tzinfo=WIB)
        old_5d = (now - timedelta(days=5)).isoformat()
        recent_2d = (now - timedelta(days=2)).isoformat()

        conn.executemany(
            "INSERT INTO prospects (name, niche, region_tier, city, email, mx_verified, status, sent_at, follow_up_sent_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                ("Villa Recent", "hotel-villa", "1_lombok", "Lombok", "v1@a.com", 1, "sent", recent_2d, None),
                ("Villa Replied", "hotel-villa", "1_lombok", "Lombok", "v2@a.com", 1, "replied", old_5d, None),
                ("Villa AlreadyFU", "hotel-villa", "1_lombok", "Lombok", "v3@a.com", 1, "sent", old_5d, recent_2d),
                ("Villa Ready", "hotel-villa", "1_lombok", "Lombok", "v4@a.com", 1, "sent", old_5d, None),
                ("Klinik Ready", "klinik", "3_indonesia", "Jakarta", "k1@a.com", 1, "sent", old_5d, None),
            ],
        )
        conn.commit()

        nxt = pick_next_followup(conn, now_wib=now)
        self.assertIsNotNone(nxt)
        self.assertEqual(nxt["email"], "v4@a.com")
        subj, body = compose_followup_email(nxt)
        self.assertTrue(subj.startswith("Re: "))
        self.assertNotIn("\u2014", subj + body)
        self.assertNotIn("\u2013", subj + body)


if __name__ == "__main__":
    unittest.main()
