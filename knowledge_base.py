from typing import List, Dict
from collections import defaultdict

class KB:
    def __init__(self, index_name: str):
        self.index_name = index_name
        self.docs = {}
        self.inverted = defaultdict(set)

    def index(self, doc_id: str, text: str, metadata: Dict):
        self.docs[doc_id] = {"text": text, "metadata": metadata}
        for tok in set(text.lower().split()):
            self.inverted[tok].add(doc_id)

    def search(self, query: str, k: int = 5) -> List[Dict]:
        toks = query.lower().split()
        scores = {}
        for t in toks:
            for d in self.inverted.get(t, set()):
                scores[d] = scores.get(d, 0) + 1
        ranked = sorted(scores.items(), key=lambda x: -x[1])[:k]
        return [
            {
                "doc_id": d,
                "score": s,
                "snippet": self.docs[d]["text"][:200],
                "metadata": self.docs[d]["metadata"],
            }
            for d, s in ranked
        ]
