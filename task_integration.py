import re

def extract_and_format_tasks(summary_dict):
    items = []
    for line in summary_dict.get("points", []):
        m = re.match(r"([^:]+):\s*(.*)", line)
        if m:
            who = m.group(1).strip()
            what = m.group(2).strip()
        else:
            who = "Unassigned"
            what = line.strip()
        items.append({"assignee": who, "task": what})
    return items
