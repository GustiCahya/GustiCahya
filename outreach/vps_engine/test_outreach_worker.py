import unittest
from config import Config
from outreach_worker import build_outreach_email_message, compose_sellbird_email


class OutreachEmailTests(unittest.TestCase):
    def test_sellbird_email_is_plain_text_without_banner_and_zero_dashes(self) -> None:
        self.assertIsNone(Config.BANNER_PATH)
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
        self.assertNotIn("melampirkan gambar pratinjau", body)

        msg = build_outreach_email_message(
            "admin@kliniksehat.example",
            subject,
            body,
            attachment_path=Config.BANNER_PATH,
        )
        self.assertEqual(msg.get_content_type(), "text/plain")
        self.assertFalse(msg.is_multipart())


if __name__ == "__main__":
    unittest.main()
