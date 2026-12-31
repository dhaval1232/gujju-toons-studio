"""Shared YouTube Shorts & Reels SEO Metadata Builder for Gujju Toons."""

from __future__ import annotations

from typing import Dict, List, Tuple


def _smart_truncate(text: str, max_len: int) -> str:
    """Truncate on a clean word boundary without leaving dangling '#' or '|' symbols."""
    cleaned = " ".join((text or "").split())
    if len(cleaned) <= max_len:
        return cleaned
    cut = cleaned[:max_len]
    if " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    cut = cut.rstrip(" |•-–—#,:")
    return cut


def build_youtube_metadata(
    title: str,
    topic: str = "",
    category: str = "devotional",
) -> Tuple[str, str, List[str]]:
    clean_title = (title or "ગુજરાતી વાર્તા").strip()
    # Strip trailing #Shorts variants so we never duplicate or chop them mid-word.
    base_title = clean_title
    for suffix in ("#Shorts", "#shorts", "#SHORTS"):
        if base_title.endswith(suffix):
            base_title = base_title[: -len(suffix)].rstrip(" |•-–—")

    full_suffix = " | Gujarati Story #Shorts #GujjuToons"
    short_suffix = " | #Shorts #GujjuToons"
    if len(base_title) + len(full_suffix) <= 98:
        yt_title = f"{base_title}{full_suffix}"
    elif len(base_title) + len(short_suffix) <= 98:
        yt_title = f"{base_title}{short_suffix}"
    else:
        allowed = 98 - len(short_suffix)
        yt_title = f"{_smart_truncate(base_title, allowed)}{short_suffix}"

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
