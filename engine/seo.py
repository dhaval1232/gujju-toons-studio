"""Shared YouTube Shorts & Reels SEO Metadata Builder for Gujju Toons."""

from __future__ import annotations

from typing import Dict, List, Tuple


def build_youtube_metadata(
    title: str,
    topic: str = "",
    category: str = "devotional",
) -> Tuple[str, str, List[str]]:
    clean_title = (title or "ગુજરાતી વાર્તા").strip()
    yt_title = f"{clean_title} | Gujarati Story #Shorts #GujjuToons"
    if len(yt_title) > 98:
        yt_title = f"{clean_title[:72]} | #Shorts #GujjuToons"

    topic_line = f"\n📌 વિષય: {topic.strip()}\n" if topic.strip() else "\n"
    desc = (
        f"✨ {clean_title} — ગુજરાતી 2D એનિમેટેડ વાર્તા (Gujju Toons)\n"
        f"{topic_line}"
        "\nઆવી જ અવનવી, રસપ્રદ અને બોધપાઠ આપતી ગુજરાતી વાર્તાઓ જોવા માટે "
        "આજે જ Gujju Toons ને Like, Share અને Subscribe કરો! 🔔\n\n"
        "#Shorts #GujjuToons #GujaratiStory #GujaratiVarta #GujaratiCartoon "
        "#MoralStory #2DAnimation #Gujarat #DesiStory"
    )

    base_tags = [
        "Gujju Toons",
        "Gujarati Story",
        "Gujarati Varta",
        "Gujarati Cartoon",
        "Gujarati Moral Story",
        "2D Animation Gujarati",
        "YouTube Shorts",
        "Gujarati Shorts",
        "Gujarati Kahani",
        "Gujarat",
        "Kids Story Gujarati",
        "ગુજરાતી વાર્તા",
        "ગુજરાતી કાર્ટૂન",
        "બોધકથા",
    ]
    cat_tags: Dict[str, List[str]] = {
        "vikram_vetal": ["Vikram Vetal Gujarati", "વિક્રમ અને વેતાળ", "Raja Vikram"],
        "devotional": ["Gujarati Bhakti Story", "Bhakti Varta", "ભક્તિ વાર્તા"],
        "mythology": ["Hindu Mythology Gujarati", "Krishna Story Gujarati", "પૌરાણિક કથા"],
        "moral": ["Gujarati Bodhkatha", "Moral Story in Gujarati"],
        "kids": ["Gujarati Kids Cartoon", "Bal Varta Gujarati", "બાળવાર્તા"],
    }
    tags = base_tags + cat_tags.get(category, [])
    return yt_title, desc, tags[:25]
