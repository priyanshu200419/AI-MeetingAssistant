import os
import tempfile
import assemblyai as aai

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from dotenv import load_dotenv

from .transcription import transcribe_text
from .summarizer import summarize_segments
from .task_integration import extract_and_format_tasks
from .knowledge_base import KB
from .calendar_integration import CalendarClient
from .evaluation import evaluate_system

load_dotenv()
aai.settings.api_key = os.getenv("ASSEMBLYAI_API_KEY")

app = FastAPI(title="Business Meeting Assistant", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

kb = KB(index_name="meetings_kb")
cal = CalendarClient()


class TranscriptInput(BaseModel):
    transcript: str

class IndexInput(BaseModel):
    doc_id: str
    text: str
    metadata: Optional[Dict[str, Any]] = None

class SearchInput(BaseModel):
    query: str
    k: int = 5

class EvalInput(BaseModel):
    predicted_summary: str
    true_summary: str
    predicted_action_items: List[str]
    true_action_items: List[str]
    ground_truth_transcript: str
    predicted_transcript: str


@app.post("/transcribe_audio")
async def transcribe_audio(file: UploadFile = File(...)):

    with tempfile.NamedTemporaryFile(delete=False, suffix=file.filename) as temp:
        temp.write(await file.read())
        temp_path = temp.name

    upload_url = aai.Transcription.upload_file(temp_path)

    config = aai.TranscriptionConfig(
        speaker_labels=True
    )

    transcriber = aai.Transcriber()
    transcript = transcriber.transcribe(upload_url, config=config)

    final_text = ""
    for utt in transcript.utterances:
        final_text += f"{utt.text}\n"

    return {"transcript": final_text}



@app.get("/")
def root():
    return {"service": "BMA", "status": "ok"}

@app.post("/transcribe")
def transcribe(inp: TranscriptInput):
    diarized = transcribe_text(inp.transcript)
    return {"transcript": diarized}

@app.post("/summarize")
def summarize(inp: TranscriptInput):
    s = summarize_segments(inp.transcript)
    tasks = extract_and_format_tasks(s)
    return {
        "summary": s["summary"],
        "highlights": s["highlights"],
        "decisions": s["decisions"],
        "action_items": tasks,
    }

@app.post("/index")
def index(inp: IndexInput):
    kb.index(inp.doc_id, inp.text, inp.metadata or {})
    return {"indexed": inp.doc_id}

@app.post("/search")
def search(inp: SearchInput):
    return {"results": kb.search(inp.query, inp.k)}

@app.post("/schedule")
def schedule_event_route(payload: dict):
    try:
        event_id = cal.schedule_event(payload)
        return {"status": "scheduled", "event_id": event_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/evaluate")
def evaluate_model(inp: EvalInput):
    return evaluate_system(
        inp.predicted_summary,
        inp.true_summary,
        inp.predicted_action_items,
        inp.true_action_items,
        inp.ground_truth_transcript,
        inp.predicted_transcript
    )
