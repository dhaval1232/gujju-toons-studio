import datetime as dt
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine.queue_scheduler import (
    IST,
    compute_overall_status,
    find_slot_conflicts,
    next_available_ist_slot,
    parse_scheduled_for,
    platforms_needing_publish,
    select_due_items,
)
from engine.seo import build_youtube_metadata


class TestQueueScheduler(unittest.TestCase):
    def test_parse_12h_ist_ordering(self):
        morning = parse_scheduled_for("2026-12-31 07:30 AM IST")
        evening = parse_scheduled_for("2026-12-31 06:30 PM IST")
        self.assertIsNotNone(morning)
        self.assertIsNotNone(evening)
        assert morning is not None and evening is not None
        self.assertLess(morning, evening)
        self.assertEqual(morning.hour, 7)
        self.assertEqual(evening.hour, 18)

    def test_select_due_items_blocks_future_evening_video(self):
        items = {
            "evening.mp4": {
                "videoName": "evening.mp4",
                "status": "approved",
                "scheduledFor": "2026-12-31 06:30 PM IST",
                "updatedAt": "2026-12-30T16:39:00+00:00",
            },
            "morning.mp4": {
                "videoName": "morning.mp4",
                "status": "approved",
                "scheduledFor": "2026-12-31 07:30 AM IST",
                "updatedAt": "2026-12-30T16:37:00+00:00",
            },
        }
        # 05:16 AM IST — NEITHER video should publish!
        early_now = dt.datetime(2026, 12, 31, 5, 16, tzinfo=IST)
        self.assertEqual(select_due_items(items, now=early_now), [])

        # 07:32 AM IST — ONLY morning video should be due!
        morning_now = dt.datetime(2026, 12, 31, 7, 32, tzinfo=IST)
        due = select_due_items(items, now=morning_now)
        self.assertEqual([d["videoName"] for d in due], ["morning.mp4"])

        # 06:35 PM IST — morning first, then evening (chronological, NOT alphabetical)
        evening_now = dt.datetime(2026, 12, 31, 18, 35, tzinfo=IST)
        due_both = select_due_items(items, now=evening_now)
        self.assertEqual([d["videoName"] for d in due_both], ["morning.mp4", "evening.mp4"])

    def test_next_available_slot_skips_occupied(self):
        now = dt.datetime(2026, 12, 31, 6, 0, tzinfo=IST)
        items = {
            "a.mp4": {"status": "approved", "scheduledFor": "2026-12-31 07:30 AM IST"},
            "b.mp4": {"status": "approved", "scheduledFor": "2026-12-31 06:30 PM IST"},
        }
        self.assertEqual(next_available_ist_slot(items, now=now), "2027-01-01 07:30 AM IST")

    def test_slot_conflicts_detection(self):
        items = {
            "a.mp4": {"status": "approved", "scheduledFor": "2026-12-31 06:30 PM IST"},
            "b.mp4": {"status": "published", "scheduledFor": "2026-12-31 07:30 AM IST"},
        }
        self.assertEqual(find_slot_conflicts(items, "2026-12-31 06:30 PM IST"), ["a.mp4"])
        self.assertEqual(find_slot_conflicts(items, "2026-12-31 06:30 PM IST", exclude_video="a.mp4"), [])
        self.assertEqual(find_slot_conflicts(items, "2026-12-31 07:30 AM IST"), [])

    def test_overall_status_and_idempotency(self):
        pstate = {
            "youtube": {"status": "published"},
            "instagram": {"status": "published"},
            "facebook": {"status": "failed"},
        }
        self.assertEqual(compute_overall_status(pstate), "partial")
        item = {"platforms": pstate}
        self.assertEqual(platforms_needing_publish(item, ("youtube", "instagram", "facebook")), ["facebook"])
        self.assertEqual(platforms_needing_publish(item, ("youtube", "instagram", "facebook"), force=True), ["youtube", "instagram", "facebook"])

        pstate["facebook"] = {"status": "published"}
        self.assertEqual(compute_overall_status(pstate), "published")
        self.assertEqual(compute_overall_status({"youtube": {"status": "failed"}}), "failed")

    def test_seo_title_no_chopped_hash(self):
        for raw in (
            "બાબા કેદારનાથની દિવ્ય યાત્રા | Kedarnath Yatra 3D Drone View | Mahadev #Shorts",
            "સમુદ્રમાં ડૂબેલી દ્વારકાનું રહસ્ય | Submerged Dwarka 3D Mystery | Krishna #Shorts",
        ):
            yt_title, _, _ = build_youtube_metadata(raw)
            self.assertLessEqual(len(yt_title), 100)
            self.assertNotIn("# |", yt_title)
            self.assertIn("#Shorts", yt_title)
            self.assertIn("#GujjuToons", yt_title)


if __name__ == "__main__":
    unittest.main()
