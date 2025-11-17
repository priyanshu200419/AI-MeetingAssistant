def transcribe_text(raw: str):
    lines = [l.strip() for l in raw.splitlines() if l.strip()]
    out = []
    for i, l in enumerate(lines):
        if ":" in l:
            out.append(l)
        else:
            speaker = f"Speaker{i%3+1}"
            out.append(f"{speaker}: {l}")
    return "\n".join(out)
