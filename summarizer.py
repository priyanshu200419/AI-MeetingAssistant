from typing import Dict, List
import re

def _sentences(t: str) -> List[str]:
    s = re.split(r'(?<=[.!?])\s+', t.strip())
    return [x for x in s if x]

def summarize_segments(transcript: str) -> Dict:
    points = []
    decisions = []
    highlights = []
    for line in transcript.splitlines():
        low = line.lower()
        if any(k in low for k in ["decide", "decision", "final", "approve"]):
            decisions.append(line)
        if any(k in low for k in ["assign", "task", "todo", "action", "create", "prepare", "schedule"]):
            points.append(line)
        if any(k in low for k in ["ship", "deadline", "next week", "deliver", "milestone", "eta"]):
            highlights.append(line)
    summary = "; ".join(_sentences(transcript)[:3]) if transcript else ""
    return {
        "summary": summary,
        "decisions": decisions,
        "highlights": highlights,
        "points": points,
    }
