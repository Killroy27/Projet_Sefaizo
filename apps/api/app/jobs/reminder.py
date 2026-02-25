"""
app/jobs/reminder.py

Booking J-1 reminder job.
Sends a booking_reminder email to clients whose appointment starts
between now+23h and now+25h (i.e. "tomorrow within a 2h window").

Run hourly via a cron job or task scheduler:
  Linux/Mac:  0 * * * * cd /path/to/apps/api && python -m app.jobs.reminder
  Windows:    Task Scheduler → python -m app.jobs.reminder (every hour)
"""

import logging
import sys
from datetime import datetime, timedelta, timezone

# Ensure the project root is on the path when run as a script
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from app.db.session import SessionLocal
from app.models.booking import Booking
from app.core.email import send_email

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)


def run_reminders() -> None:
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        window_start = now + timedelta(hours=23)
        window_end = now + timedelta(hours=25)

        bookings = (
            db.query(Booking)
            .filter(
                Booking.status == "CONFIRMED",
                Booking.start_at >= window_start,
                Booking.start_at <= window_end,
            )
            .all()
        )

        logger.info(f"[REMINDER] Found {len(bookings)} booking(s) to remind.")

        for booking in bookings:
            client = booking.client
            if not client or not client.email:
                continue

            client_name = f"{client.first_name or ''} {client.last_name or ''}".strip() or "Client"
            commune_name = booking.commune.name if booking.commune else None

            send_email(
                to=client.email,
                subject="Rappel — Votre rendez-vous est demain !",
                template="booking_reminder.html",
                context={
                    "client_name": client_name,
                    "business_name": booking.business.name if booking.business else "",
                    "service_name": booking.service.name if booking.service else "",
                    "date": booking.start_at.strftime("%A %d %B %Y"),
                    "time": booking.start_at.strftime("%H:%M"),
                    "booking_type": booking.booking_type,
                    "commune_name": commune_name,
                    "total_price": booking.total_price_amount,
                },
            )
            logger.info(f"[REMINDER] Sent to {client.email} for booking {booking.id}")

    except Exception as exc:
        logger.error(f"[REMINDER] Error: {exc}", exc_info=True)
    finally:
        db.close()


if __name__ == "__main__":
    run_reminders()
