import unittest
from pathlib import Path

from config import Config
from outreach_worker import build_outreach_email_message, compose_sellbird_email


class OutreachEmailTests(unittest.TestCase):
    def test_sellbird_email_contains_banner_attachment_and_zero_dashes(self) -> None:
        self.assertTrue(Config.BANNER_PATH.is_file(), f"Missing banner: {Config.BANNER_PATH}")
        row = {
            "name": "Klinik Sehat Sentosa",
            "city": "Mataram",
            "website_status": "no_website",
            "website_url": "",
            "signal": "WA admin aktif",
        }
        subject, body = compose_sellbird_email(row)
        self.assertNotIn("\u2014", subject + body)
        self.assertNotIn("\u2013", subject + body)
        self.assertIn("melampirkan gambar pratinjau", body)

        msg = build_outreach_email_message(
            "admin@kliniksehat.example",
            subject,
            body,
            attachment_path=Config.BANNER_PATH,
        )
        self.assertEqual(msg.get_content_type(), "multipart/mixed")

        parts = list(msg.iter_parts())
        self.assertEqual(len(parts), 2)
        self.assertEqual(parts[0].get_content_type(), "text/plain")
        self.assertEqual(parts[1].get_content_type(), "image/png")
        self.assertEqual(parts[1].get_filename(), "klinik-banner.png")
        self.assertEqual(parts[1].get_payload(decode=True), Path(Config.BANNER_PATH).read_bytes())


if __name__ == "__main__":
    unittest.main()
