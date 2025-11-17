import uuid

class CalendarClient:
    def __init__(self):
        self.events = {}

    def create_event(self, title, description, due_iso, attendees):
        eid = str(uuid.uuid4())
        self.events[eid] = {
            "title": title,
            "description": description,
            "due": due_iso,
            "attendees": attendees,
        }
        return eid