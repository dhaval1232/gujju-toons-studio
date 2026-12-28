"""Structured Gujarati Story & Screenplay Generator for Gujju Toons.

Converts any Gujarati story script or topic into a deterministic multi-scene
screenplay JSON compatible with the Remotion 2D animation engine.
"""

from __future__ import annotations

import json
import re
import uuid
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional

STORY_CATEGORIES = [
    "devotional",
    "mythology",
    "historical",
    "vikram_vetal",
    "moral",
    "kids",
    "village",
    "inspirational",
    "real_life",
    "suspense",
    "comedy",
]

CATEGORY_DEFAULTS: Dict[str, Dict[str, Any]] = {
    "devotional": {
        "environment": "temple",
        "timeOfDay": "dawn",
        "weather": "petals",
        "mood": "devotional",
        "voiceStyle": "devotional",
        "defaultCharacters": ["sadhu", "village_woman", "boy"],
    },
    "mythology": {
        "environment": "temple",
        "timeOfDay": "divine",
        "weather": "sparkles",
        "mood": "devotional",
        "voiceStyle": "devotional",
        "defaultCharacters": ["krishna", "sadhu"],
    },
    "historical": {
        "environment": "palace",
        "timeOfDay": "day",
        "weather": "dust",
        "mood": "historical",
        "voiceStyle": "storyteller",
        "defaultCharacters": ["king_vikram", "village_man"],
    },
    "vikram_vetal": {
        "environment": "night_jungle",
        "timeOfDay": "night",
        "weather": "fireflies",
        "mood": "suspense",
        "voiceStyle": "suspense",
        "defaultCharacters": ["king_vikram", "vetal"],
    },
    "moral": {
        "environment": "village",
        "timeOfDay": "day",
        "weather": "dust",
        "mood": "emotional",
        "voiceStyle": "storyteller",
        "defaultCharacters": ["boy", "elder_woman"],
    },
    "kids": {
        "environment": "village",
        "timeOfDay": "day",
        "weather": "petals",
        "mood": "happy",
        "voiceStyle": "kids",
        "defaultCharacters": ["boy", "girl"],
    },
    "village": {
        "environment": "village",
        "timeOfDay": "dawn",
        "weather": "dust",
        "mood": "emotional",
        "voiceStyle": "storyteller",
        "defaultCharacters": ["farmer", "village_woman"],
    },
    "inspirational": {
        "environment": "farm",
        "timeOfDay": "dawn",
        "weather": "sparkles",
        "mood": "inspirational",
        "voiceStyle": "storyteller",
        "defaultCharacters": ["boy", "village_man"],
    },
    "real_life": {
        "environment": "village",
        "timeOfDay": "day",
        "weather": "clear",
        "mood": "emotional",
        "voiceStyle": "emotional",
        "defaultCharacters": ["village_man", "village_woman"],
    },
    "suspense": {
        "environment": "forest",
        "timeOfDay": "night",
        "weather": "rain",
        "mood": "suspense",
        "voiceStyle": "suspense",
        "defaultCharacters": ["village_man", "king_vikram"],
    },
    "comedy": {
        "environment": "market",
        "timeOfDay": "day",
        "weather": "clear",
        "mood": "happy",
        "voiceStyle": "storyteller",
        "defaultCharacters": ["village_man", "boy"],
    },
}

CHARACTER_PRESETS: Dict[str, Dict[str, Any]] = {
    "sadhu": {
        "id": "sadhu",
        "name": "સંત મહારાજ",
        "archetype": "sadhu",
        "skinTone": "#d99b6c",
        "hairColor": "#2a1b12",
        "primaryColor": "#e67e22",
        "secondaryColor": "#d35400",
        "accentColor": "#f7dc6f",
        "hasBeard": False,
        "hasTurban": True,
        "hasTilak": True,
        "hasMala": True,
        "accessory": "staff",
        "ageGroup": "elder",
        "scale": 1.05,
    },
    "village_man": {
        "id": "village_man",
        "name": "ગામવાસી ભાઈ",
        "archetype": "village_man",
        "skinTone": "#d69464",
        "hairColor": "#1f1510",
        "primaryColor": "#f4f1ea",
        "secondaryColor": "#1e7e4f",
        "accentColor": "#1b6b43",
        "hasBeard": False,
        "hasMustache": True,
        "hasTurban": True,
        "hasTilak": True,
        "ageGroup": "adult",
        "scale": 1.0,
    },
    "village_woman": {
        "id": "village_woman",
        "name": "ગામવાસી બહેન",
        "archetype": "village_woman",
        "skinTone": "#d8986b",
        "hairColor": "#1b120e",
        "primaryColor": "#8b3a3a",
        "secondaryColor": "#c9a86a",
        "accentColor": "#e74c3c",
        "hasSari": True,
        "hasBindi": True,
        "hasJewelry": True,
        "ageGroup": "adult",
        "scale": 0.96,
    },
    "elder_woman": {
        "id": "elder_woman",
        "name": "વૃદ્ધ માજી",
        "archetype": "village_woman",
        "skinTone": "#cf8e63",
        "hairColor": "#c8c4bc",
        "primaryColor": "#d7ccc8",
        "secondaryColor": "#8d6e63",
        "accentColor": "#b71c1c",
        "hasSari": True,
        "hasBindi": True,
        "accessory": "pot",
        "ageGroup": "elder",
        "scale": 0.93,
    },
    "boy": {
        "id": "boy",
        "name": "નાનો બાળક",
        "archetype": "boy",
        "skinTone": "#d99a6c",
        "hairColor": "#1d140f",
        "primaryColor": "#efe6d5",
        "secondaryColor": "#8d7b68",
        "accentColor": "#d35400",
        "ageGroup": "child",
        "scale": 0.74,
    },
    "girl": {
        "id": "girl",
        "name": "નાની બાળકી",
        "archetype": "girl",
        "skinTone": "#dda073",
        "hairColor": "#1d140f",
        "primaryColor": "#e91e63",
        "secondaryColor": "#ffd54f",
        "accentColor": "#ff8f00",
        "hasBindi": True,
        "ageGroup": "child",
        "scale": 0.72,
    },
    "farmer": {
        "id": "farmer",
        "name": "ખેડૂત",
        "archetype": "village_man",
        "skinTone": "#c68255",
        "hairColor": "#211712",
        "primaryColor": "#f5efe6",
        "secondaryColor": "#b9770e",
        "accentColor": "#7e5109",
        "hasMustache": True,
        "hasTurban": True,
        "accessory": "staff",
        "ageGroup": "adult",
        "scale": 1.0,
    },
    "king_vikram": {
        "id": "king_vikram",
        "name": "રાજા વિક્રમ",
        "archetype": "king",
        "skinTone": "#d8986a",
        "hairColor": "#1a110d",
        "primaryColor": "#8e1c24",
        "secondaryColor": "#f1c40f",
        "accentColor": "#d4ac0d",
        "hasCrown": True,
        "hasMustache": True,
        "accessory": "sword",
        "ageGroup": "adult",
        "scale": 1.06,
    },
    "vetal": {
        "id": "vetal",
        "name": "વેતાળ",
        "archetype": "vetal",
        "skinTone": "#8e9aaf",
        "hairColor": "#cfd8dc",
        "primaryColor": "#37474f",
        "secondaryColor": "#90a4ae",
        "accentColor": "#ff5252",
        "ageGroup": "adult",
        "scale": 0.95,
    },
    "krishna": {
        "id": "krishna",
        "name": "ભગવાન શ્રીકૃષ્ણ",
        "archetype": "deity",
        "skinTone": "#5dade2",
        "hairColor": "#14141c",
        "primaryColor": "#f4d03f",
        "secondaryColor": "#8e44ad",
        "accentColor": "#2ecc71",
        "hasCrown": True,
        "hasPeacockFeather": True,
        "hasTilak": True,
        "hasMala": True,
        "accessory": "flute",
        "ageGroup": "adult",
        "scale": 1.08,
    },
    "hanuman": {
        "id": "hanuman",
        "name": "શ્રી હનુમાનજી",
        "archetype": "hanuman",
        "skinTone": "#e59866",
        "hairColor": "#2c1810",
        "primaryColor": "#f39c12",
        "secondaryColor": "#c0392b",
        "accentColor": "#f7dc6f",
        "hasCrown": True,
        "hasTilak": True,
        "hasMala": True,
        "accessory": "gada",
        "ageGroup": "adult",
        "scale": 1.12,
    },
}

GUJARATI_TEMPLATE_STORIES: Dict[str, List[Dict[str, str]]] = {
    "devotional": [
        {
            "title": "ગામની ભક્તિ",
            "environment": "village",
            "timeOfDay": "dawn",
            "weather": "dust",
            "camera": "wide_reveal",
            "emotion": "sad",
            "action": "praying",
            "narration": "એક નાનકડા ગામમાં ભારે દુષ્કાળ પડ્યો હતો અને સૌ ગ્રામજનો ચિંતામાં હતા.",
            "sfx": "wind",
        },
        {
            "title": "મંદિરે પ્રાર્થના",
            "environment": "temple",
            "timeOfDay": "dawn",
            "weather": "petals",
            "camera": "slow_zoom_in",
            "emotion": "devotion",
            "action": "praying",
            "narration": "સૌ ભક્તો મંદિરના પ્રાંગણમાં એકઠા થયા અને સાચા હૃદયથી પ્રભુને પ્રાર્થના કરી.",
            "sfx": "temple_bell",
        },
        {
            "title": "સંતનો આશીર્વાદ",
            "environment": "temple",
            "timeOfDay": "divine",
            "weather": "sparkles",
            "camera": "closeup",
            "emotion": "happy",
            "action": "blessing",
            "narration": "ત્યારે સંત મહારાજે સૌને ધીરજ અને શ્રદ્ધા રાખવાનો દિવ્ય સંદેશ આપ્યો.",
            "sfx": "sparkle",
        },
        {
            "title": "પ્રભુની કૃપા",
            "environment": "farm",
            "timeOfDay": "day",
            "weather": "rain",
            "camera": "pan_right",
            "emotion": "happy",
            "action": "standing",
            "narration": "થોડા જ સમયમાં આકાશમાંથી અમૃત સમાન વરસાદ વરસ્યો અને ગામમાં ખુશી છવાઈ ગઈ.",
            "sfx": "rain",
        },
    ]
}


def _detect_environment(text: str, default_env: str) -> str:
    lowered = text.lower()
    if any(k in text for k in ["જંગલ", "વૃક્ષ", "સિંહ", "અંધારી રાત", "વન"]):
        return "night_jungle" if any(k in text for k in ["રાત", "વેતાળ", "અંધાર"]) else "forest"
    if any(k in text for k in ["મંદિર", "દર્શન", "આરતી", "પૂજા", "દેવ", "હનુમાન", "કૃષ્ણ", "અંબા"]):
        return "temple"
    if any(k in text for k in ["ખેતર", "વરસાદ", "પાક", "દુષ્કાળ", "સીમા", "જમીન"]):
        return "farm"
    if any(k in text for k in ["દરબાર", "સિંહાસન", "મહેલ", "રાજમહેલ", "ન્યાય"]):
        return "palace"
    if any(k in text for k in ["નદી", "પાણી", "તળાવ", "કૂવો"]):
        return "river"
    if any(k in text for k in ["બજાર", "દુકાન", "શેઠ"]):
        return "market"
    if "ashram" in lowered or "આશ્રમ" in text:
        return "ashram"
    if "વેતાળ" in text:
        return "night_jungle"
    if any(k in text for k in ["રાજા", "રાજકુમાર"]):
        return "palace"
    return default_env


def _detect_emotion(text: str) -> str:
    if any(k in text for k in ["ભૂખ", "દુઃખ", "દુષ્કાળ", "રડ", "ચિંતા", "બિચાર", "હાલત"]):
        return "sad"
    if any(k in text for k in ["પ્રાર્થના", "ભગવાન", "દિવ્ય", "આશીર્વાદ", "શ્રદ્ધા", "ભક્તિ", "પ્રભુ"]):
        return "devotion"
    if any(k in text for k in ["અચાનક", "ચમત્કાર", "ડર", "ભય", "જોખમ", "સાપ", "સિંહ"]):
        return "surprise"
    if any(k in text for k in ["ખુશ", "આનંદ", "હસ", "સ્મિત", "મિત્ર"]):
        return "happy"
    if any(k in text for k in ["ગુસ્સો", "ક્રોધ"]):
        return "anger"
    return "smiling"


def _detect_action(text: str, emotion: str) -> str:
    if any(k in text for k in ["પ્રાર્થના", "નમન", "પ્રણામ", "હાથ જોડી"]):
        return "praying"
    if any(k in text for k in ["ચાલ", "જાય", "પહોંચ", "નીકળ", "આવ"]):
        return "walking"
    if any(k in text for k in ["આશીર્વાદ", "પ્રગટ", "વરદાન"]):
        return "blessing"
    if any(k in text for k in ["બોલ", "કહ", "પૂછ", "સંભળાવ"]):
        return "speaking"
    if any(k in text for k in ["બેઠો", "બેસી"]):
        return "sitting"
    return "praying" if emotion == "devotion" else "standing"


def _detect_props(text: str) -> List[str]:
    props: List[str] = []
    prop_map = [
        (["મરઘી", "મરઘા"], "hen"),
        (["ઈંડું", "ઈંડા", "સોનાનું ઈંડું"], "golden_egg"),
        (["કૂતર", "શ્વાન"], "dog"),
        (["ગાય", "ગૌમાતા"], "cow"),
        (["સાપ", "નાગ"], "snake"),
        (["રોટલી", "ભોજન", "ખાવાનું"], "roti"),
        (["ખજાનો", "ધન", "સિક્કા", "સોનાના"], "pot_gold"),
        (["અરીસ", "દર્પણ"], "magic_mirror"),
        (["દીવો", "આરતી", "પૂજા"], "diya"),
    ]
    for keywords, prop_id in prop_map:
        if any(k in text for k in keywords) and prop_id not in props:
            props.append(prop_id)
    return props[:2]


def _detect_characters(text: str, fallback_ids: List[str]) -> List[str]:
    found: List[str] = []
    mapping = [
        (["સંત", "સાધુ", "મહારાજ", "ગુરુ"], "sadhu"),
        (["શ્રીકૃષ્ણ", "કૃષ્ણ", "ભગવાન"], "krishna"),
        (["હનુમાન", "કષ્ટભંજન"], "hanuman"),
        (["વિક્રમ", "રાજા", "રાજકુમાર"], "king_vikram"),
        (["વેતાળ"], "vetal"),
        (["માજી", "વૃદ્ધ મહિલા", "ડોસી"], "elder_woman"),
        (["બાળકી", "છોકરી", "દીકરી"], "girl"),
        (["બાળક", "છોકરો", "દીકરો"], "boy"),
        (["ખેડૂત"], "farmer"),
        (["પત્ની", "ઘરવાળી", "મહિલા", "સ્ત્રી", "માતા", "બહેન", "રાજકુમારી"], "village_woman"),
        (["માણસ", "ગામલોક", "મિત્ર", "અજય", "વિજય"], "village_man"),
    ]
    for keywords, char_id in mapping:
        if any(k in text for k in keywords) and char_id not in found:
            found.append(char_id)
    if not found:
        found = list(fallback_ids[:2])
    return found[:3]


def _split_script_into_clauses(script: str, target_scenes: int) -> List[str]:
    raw_lines = [ln.strip() for ln in re.split(r"[\n]+", script) if ln.strip()]
    cleaned: List[str] = []
    for ln in raw_lines:
        # Strip markdown headers/scene labels if user pasted formatted script
        if ln.startswith("#") or ln.lower().startswith("visual:") or ln.lower().startswith("duration:"):
            continue
        ln = re.sub(r"^(?:🎙️|🎥)?\s*(?:Voice Over|Narrator|સૂત્રધાર|વોઇસઓવર)\s*:\s*", "", ln, flags=re.I)
        ln = ln.strip(' "“”')
        if ln:
            cleaned.append(ln)

    if len(cleaned) >= 2:
        return cleaned

    # Split single paragraph by Gujarati danda / punctuation
    sentences = [s.strip() for s in re.split(r"[।.!?]+", script) if s.strip()]
    if len(sentences) >= 2:
        return sentences

    # Fallback: repeat or expand single topic
    return [script.strip()] * max(1, target_scenes)


def generate_story_spec(
    *,
    title: str,
    topic: str = "",
    script: str = "",
    category: str = "devotional",
    target_duration_sec: int = 60,
    selected_characters: Optional[List[str]] = None,
    aspect_ratio: str = "9:16",
    fps: int = 30,
    voice_id: str = "gu-IN-NiranjanNeural",
    voice_speed: str = "+22%",
    include_outro: bool = True,
    show_corner_logo: bool = True,
    subtitle_config: Optional[Dict[str, Any]] = None,
    custom_characters: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Build a complete structured StorySpec dictionary ready for TTS + Remotion."""
    cat = category if category in STORY_CATEGORIES else "devotional"
    defaults = CATEGORY_DEFAULTS[cat]

    outro_reserve = 10 if include_outro else 0
    story_budget = max(15, target_duration_sec - outro_reserve)
    approx_scenes = max(4, min(10, round(story_budget / 8.5)))

    if script.strip():
        clauses = _split_script_into_clauses(script.strip(), approx_scenes)
        use_templates = False
    else:
        use_templates = True
        clauses = []

    char_registry: Dict[str, Dict[str, Any]] = {}
    for cid, cdata in CHARACTER_PRESETS.items():
        char_registry[cid] = dict(cdata)
    if custom_characters:
        for custom in custom_characters:
            cid = custom.get("id") or f"custom_{uuid.uuid4().hex[:6]}"
            base = dict(CHARACTER_PRESETS.get(custom.get("archetype", "village_man"), CHARACTER_PRESETS["village_man"]))
            base.update(custom)
            base["id"] = cid
            char_registry[cid] = base

    scenes: List[Dict[str, Any]] = []
    camera_cycle = ["wide_reveal", "slow_zoom_in", "pan_right", "closeup", "pan_left", "slow_zoom_out"]

    if use_templates:
        template_list = GUJARATI_TEMPLATE_STORIES.get(cat, GUJARATI_TEMPLATE_STORIES["devotional"])
        topic_prefix = f"{topic.strip()} — " if topic.strip() else ""
        for idx in range(approx_scenes):
            tpl = template_list[idx % len(template_list)]
            narration = tpl["narration"]
            if idx == 0 and topic.strip():
                narration = f"{topic.strip()}ની આ પાવન કથામાં, {narration}"
            char_ids = selected_characters if selected_characters else defaults["defaultCharacters"]
            scene_chars = []
            for pos_i, cid in enumerate(char_ids[:3]):
                x_positions = [540] if len(char_ids[:3]) == 1 else ([360, 720] if len(char_ids[:3]) == 2 else [270, 540, 810])
                scene_chars.append(
                    {
                        "characterId": cid,
                        "x": x_positions[pos_i],
                        "y": 1290,
                        "scale": char_registry.get(cid, {}).get("scale", 1.0),
                        "view": "threeQuarter" if pos_i % 2 == 0 else "front",
                        "action": tpl["action"] if pos_i == 0 else "standing",
                        "expression": tpl["emotion"],
                        "flipX": pos_i == 1 and len(char_ids[:3]) >= 2,
                    }
                )
            scenes.append(
                {
                    "id": f"scene_{idx + 1}",
                    "title": f"{topic_prefix}{tpl['title']}" if idx == 0 else tpl["title"],
                    "durationSec": round(story_budget / approx_scenes, 2),
                    "environment": tpl["environment"],
                    "timeOfDay": tpl["timeOfDay"],
                    "weather": tpl["weather"],
                    "camera": tpl["camera"],
                    "emotion": tpl["emotion"],
                    "narration": narration,
                    "characters": scene_chars,
                    "sfx": [{"type": tpl["sfx"], "atSec": 0.4, "volume": 0.45}],
                    "transition": "crossfade" if idx > 0 else "none",
                }
            )
    else:
        per_scene_sec = round(story_budget / max(1, len(clauses)), 2)
        active_chars: List[str] = list(selected_characters) if selected_characters else list(defaults["defaultCharacters"])
        for idx, clause in enumerate(clauses):
            env = _detect_environment(clause, defaults["environment"])
            emo = _detect_emotion(clause)
            act = _detect_action(clause, emo)
            props = _detect_props(clause)
            char_ids = _detect_characters(clause, active_chars)
            active_chars = char_ids
            scene_chars = []
            if len(char_ids) == 1 and props:
                x_positions = [340]
            else:
                x_positions = [540] if len(char_ids) == 1 else ([350, 730] if len(char_ids) == 2 else [250, 540, 830])
            for pos_i, cid in enumerate(char_ids):
                scene_chars.append(
                    {
                        "characterId": cid,
                        "x": x_positions[pos_i],
                        "y": 1290,
                        "scale": char_registry.get(cid, {}).get("scale", 1.0),
                        "view": "threeQuarter" if pos_i == 0 else "front",
                        "action": act if pos_i == 0 else ("praying" if emo == "devotion" else "standing"),
                        "expression": emo,
                        "flipX": pos_i == 1 and len(char_ids) >= 2,
                    }
                )
            time_of_day = defaults["timeOfDay"]
            if "પ્રગટ" in clause or "દિવ્ય" in clause:
                time_of_day = "divine"
            elif any(k in clause for k in ["રાત", "અંધાર", "રાત્રે"]):
                time_of_day = "night"
            elif any(k in clause for k in ["સાંજ", "સૂર્યાસ્ત"]):
                time_of_day = "sunset"
            elif idx >= len(clauses) - 1 and defaults["timeOfDay"] == "day":
                time_of_day = "sunset"
            sfx_type = "temple_bell" if env == "temple" else ("rain" if "વરસાદ" in clause else ("sparkle" if emo == "devotion" else "wind"))
            scenes.append(
                {
                    "id": f"scene_{idx + 1}",
                    "title": f"દૃશ્ય {idx + 1}",
                    "durationSec": per_scene_sec,
                    "environment": env,
                    "timeOfDay": time_of_day,
                    "weather": "rain" if "વરસાદ" in clause else ("sparkles" if ("દિવ્ય" in clause or "સોનાનું" in clause) else defaults["weather"]),
                    "camera": camera_cycle[idx % len(camera_cycle)],
                    "emotion": emo,
                    "narration": clause,
                    "characters": scene_chars,
                    "props": props,
                    "sfx": [{"type": sfx_type, "atSec": 0.35, "volume": 0.42}],
                    "transition": "crossfade" if idx > 0 else "none",
                }
            )

    res_map = {
        "9:16": {"width": 1080, "height": 1920},
        "16:9": {"width": 1920, "height": 1080},
        "1:1": {"width": 1080, "height": 1080},
    }
    dims = res_map.get(aspect_ratio, res_map["9:16"])

    return {
        "id": f"story_{uuid.uuid4().hex[:8]}",
        "title": title.strip() or "ગુજરાતી વાર્તા",
        "topic": topic.strip(),
        "category": cat,
        "mood": defaults["mood"],
        "aspectRatio": aspect_ratio,
        "width": dims["width"],
        "height": dims["height"],
        "fps": fps,
        "targetDurationSec": target_duration_sec,
        "voice": {
            "voiceId": voice_id,
            "rate": voice_speed,
            "style": defaults["voiceStyle"],
        },
        "branding": {
            "brandName": "Gujju Toons",
            "handle": "@GujjuToons",
            "logoPath": "logo.png",
            "showCornerLogo": show_corner_logo,
            "cornerPosition": "top-right",
            "includeOutro": include_outro,
            "outroNarration": "આવી જ અવનવી અને રસપ્રદ વાર્તાઓ જોવા માટે આજે જ Gujju Toons ને ફોલો કરો. અને હા, વાર્તા ગમી હોય તો લાઈક અને શેર કરવાનું ભૂલતા નહીં.",
        },
        "subtitles": subtitle_config
        or {
            "backgroundColor": "#f6e7c8",
            "borderColor": "#c9a86a",
            "textColor": "#24160e",
            "highlightColor": "#c62828",
            "fontSize": 48,
            "bottomOffset": 230,
            "maxLines": 2,
        },
        "characters": char_registry,
        "scenes": scenes,
    }


def save_story_spec(spec: Dict[str, Any], out_path: Path) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(spec, ensure_ascii=False, indent=2), encoding="utf-8")
    return out_path
