import React, { useState } from "react";
import {
  transcribeText,
  summarizeTranscript,
  indexMeeting,
  searchKB,
  scheduleEvent,
  evaluateSystem,
  uploadZoomAudio,         
} from "./api";

import jsPDF from "jspdf";
import "jspdf-autotable";

import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export default function App() {
  const [rawTranscript, setRawTranscript] = useState("");
  const [processedTranscript, setProcessedTranscript] = useState("");
  const [summary, setSummary] = useState("");
  const [highlights, setHighlights] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [actionItems, setActionItems] = useState([]);

  const [audioFile, setAudioFile] = useState(null);      
  const [docId, setDocId] = useState("meeting-001");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);

  const [eventTitle, setEventTitle] = useState("");
  const [eventDesc, setEventDesc] = useState("");
  const [eventDue, setEventDue] = useState("");
  const [eventAttendees, setEventAttendees] = useState("");

  const [trueTranscript, setTrueTranscript] = useState("");
  const [trueSummary, setTrueSummary] = useState("");
  const [trueActions, setTrueActions] = useState("");

  const [metrics, setMetrics] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [predictedSummary, setPredictedSummary] = useState("");
  const [predictedActions, setPredictedActions] = useState("");


  async function handleAudioUpload() {
    try {
      if (!audioFile) {
        alert("Please upload a Zoom audio file (.mp3, .m4a, .wav...).");
        return;
      }

      setStatusMsg("Uploading audio & transcribing...");

      const res = await uploadZoomAudio(audioFile);
      setProcessedTranscript(res.transcript);
      setRawTranscript(res.transcript);

      setStatusMsg("Audio transcription complete ✔");
    } catch (err) {
      console.error(err);
      setStatusMsg("Error during audio transcription ❌");
    }
  }

  
  async function handleTranscribe() {
    try {
      setStatusMsg("Assigning speakers...");
      const data = await transcribeText(rawTranscript);
      setProcessedTranscript(data.transcript || "");
      setStatusMsg("Transcript processed ✔");
    } catch (err) {
      console.error(err);
      setStatusMsg("Error during transcription ❌");
    }
  }

 
  async function handleSummarize() {
    try {
      const text = processedTranscript || rawTranscript;
      if (!text.trim()) {
        alert("Please paste a transcript first.");
        return;
      }
      setStatusMsg("Summarizing meeting...");

      const data = await summarizeTranscript(text);

      setSummary(data.summary || "");
      setHighlights(data.highlights || []);
      setDecisions(data.decisions || []);
      setActionItems(data.action_items || []);

      setStatusMsg("Summarization complete ✔");
    } catch (err) {
      console.error(err);
      setStatusMsg("Error during summarization ❌");
    }
  }

 
  async function handleIndex() {
    try {
      const text = processedTranscript || rawTranscript;
      if (!text.trim()) {
        alert("Nothing to index — please provide a transcript.");
        return;
      }
      setStatusMsg("Indexing meeting into KB...");
      await indexMeeting(docId || "meeting-001", text, { title: docId });
      setStatusMsg("Indexed in KB ✔");
    } catch (err) {
      console.error(err);
      setStatusMsg("Error while indexing ❌");
    }
  }

 
  async function handleSearch() {
    try {
      if (!searchQuery.trim()) {
        alert("Enter a search query.");
        return;
      }
      setStatusMsg("Searching KB...");
      const data = await searchKB(searchQuery, 5);
      setSearchResults(data.results || []);
      setStatusMsg("Search complete ✔");
    } catch (err) {
      console.error(err);
      setStatusMsg("Error while searching ❌");
    }
  }

  
  async function handleSchedule() {
    try {
      if (!eventTitle.trim()) {
        alert("Event title is required.");
        return;
      }
      const attendees = eventAttendees
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      setStatusMsg("Scheduling event...");
      const data = await scheduleEvent({
        title: eventTitle,
        description: eventDesc,
        due_iso: eventDue || null,
        attendees,
      });

      setStatusMsg(`Event scheduled ✔ (ID: ${data.event_id})`);
    } catch (err) {
      console.error(err);
      setStatusMsg("Error scheduling event ❌");
    }
  }

  
  async function runEvaluation() {
    try {
      const predictedTranscript = processedTranscript || rawTranscript;

      if (!predictedTranscript.trim() || !summary.trim()) {
        alert("Please generate a summary before evaluation.");
        return;
      }
      if (!trueTranscript.trim() || !trueSummary.trim()) {
        alert("Please provide ground truth transcript & summary.");
        return;
      }

      const formattedTrueActions = trueActions
        .split("\n")
        .map((t) => t.trim())
        .filter(Boolean);

      const formattedPredicted = actionItems.map(
        (item) => `${item.assignee}: ${item.task}`
      );

      const payload = {
        predicted_summary: summary,
        true_summary: trueSummary,
        predicted_action_items: formattedPredicted,
        true_action_items: formattedTrueActions,
        ground_truth_transcript: trueTranscript,
        predicted_transcript: predictedTranscript,
      };

      setStatusMsg("Evaluating...");
      const result = await evaluateSystem(payload);
      setMetrics(result);
      setStatusMsg("Evaluation complete ✔");
    } catch (err) {
      console.error(err);
      setStatusMsg("Error during evaluation ❌");
    }
  }

  
  const exportPDF = () => {
    try {
      const doc = new jsPDF();

      doc.setFontSize(18);
      doc.text("GenAI Meeting Assistant - Evaluation Report", 14, 20);

      doc.setFontSize(12);
      doc.text("Generated Summary:", 14, 35);
      doc.text(summary || "No summary", 14, 43, { maxWidth: 180 });

      doc.text("Extracted Action Items:", 14, 60);
      doc.text(
        actionItems.map((a) => `${a.assignee}: ${a.task}`).join("\n") ||
        "No actions",
        14,
        68,
        { maxWidth: 180 }
      );

      doc.text("Evaluation Metrics:", 14, 90);

      doc.autoTable({
        startY: 100,
        head: [["Metric", "Value"]],
        body: [
          ["ROUGE-1", metrics?.summarization_metrics?.["ROUGE-1"] || "N/A"],
          ["ROUGE-L", metrics?.summarization_metrics?.["ROUGE-L"] || "N/A"],
          ["BLEU", metrics?.summarization_metrics?.BLEU || "N/A"],
          ["Precision", metrics?.action_item_extraction_metrics?.precision || "N/A"],
          ["Recall", metrics?.action_item_extraction_metrics?.recall || "N/A"],
          ["F1 Score", metrics?.action_item_extraction_metrics?.f1_score || "N/A"],
          ["WER", metrics?.transcription_metrics?.WER || "N/A"],
        ],
      });

      doc.save("evaluation_report.pdf");
    } catch (err) {
      console.error(err);
      alert("PDF export failed ❌");
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <h1 className="text-3xl font-bold text-center mb-1">
        Business Meeting Assistant
      </h1>
      <p className="text-center text-slate-400 mb-4">
        Transcript → Summary → KB → Calendar → Evaluation
      </p>
      <p className="text-center text-indigo-300 text-sm mb-4">{statusMsg}</p>

      <div className="grid gap-6 md:grid-cols-3">

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4 shadow-xl">
          <h2 className="text-xl font-semibold mb-3">1. Meeting Transcript</h2>

          <h3 className="text-sm font-semibold mb-1">Upload Zoom Recording</h3>
          <input
            type="file"
            accept="audio/*"
            className="mb-2 w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm"
            onChange={(e) => setAudioFile(e.target.files[0])}
          />
          <button
            onClick={handleAudioUpload}
            className="w-full bg-blue-600 hover:bg-blue-700 rounded-full py-2 text-sm mb-4"
          >
            Transcribe Audio
          </button>

          <textarea
            className="w-full min-h-[150px] rounded-lg bg-slate-900 border border-slate-700 p-3 text-sm mb-3"
            placeholder="Paste raw transcript here..."
            value={rawTranscript}
            onChange={(e) => setRawTranscript(e.target.value)}
          />

          <button
            onClick={handleTranscribe}
            className="w-full bg-blue-600 hover:bg-blue-700 rounded-full py-2 text-sm mb-3"
          >
            Auto-Assign Speakers
          </button>

          <textarea
            className="w-full min-h-[120px] rounded-lg bg-slate-900 border border-slate-700 p-3 text-sm"
            value={processedTranscript}
            onChange={(e) => setProcessedTranscript(e.target.value)}
            placeholder="Speaker1: ...\nSpeaker2: ..."
          />
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4 shadow-xl">
          <h2 className="text-xl font-semibold mb-3">
            2. Summary & Action Items
          </h2>

          <button
            onClick={handleSummarize}
            className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-full py-2 text-sm mb-3"
          >
            Summarize Meeting
          </button>

          <h3 className="text-sm font-semibold mb-1">Summary</h3>
          <p className="bg-slate-900 border border-slate-700 rounded-lg p-3 min-h-[70px] text-sm mb-3">
            {summary || "No summary yet."}
          </p>

          <h3 className="text-sm font-semibold">Decisions</h3>
          <ul className="list-disc list-inside text-sm mb-3">
            {decisions.length === 0 && (
              <li className="text-slate-400">No decisions detected.</li>
            )}
            {decisions.map((d, idx) => (
              <li key={idx}>{d}</li>
            ))}
          </ul>

          <h3 className="text-sm font-semibold">Highlights</h3>
          <ul className="list-disc list-inside text-sm mb-3">
            {highlights.length === 0 && (
              <li className="text-slate-400">No highlights detected.</li>
            )}
            {highlights.map((h, idx) => (
              <li key={idx}>{h}</li>
            ))}
          </ul>

          <h3 className="text-sm font-semibold">Action Items</h3>
          <ul className="list-disc list-inside text-sm">
            {actionItems.length === 0 && (
              <li className="text-slate-400">No action items extracted.</li>
            )}
            {actionItems.map((a, idx) => (
              <li key={idx}>
                <span className="font-bold">{a.assignee}:</span> {a.task}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4 shadow-xl space-y-4">
          <div>
            <h2 className="text-xl font-semibold mb-3">
              3. Knowledge Base & Calendar
            </h2>

            <h3 className="text-sm font-semibold mb-1">Index Meeting</h3>
            <input
              className="w-full mb-2 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm"
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
            />
            <button
              onClick={handleIndex}
              className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-full py-2 text-sm mb-3"
            >
              Index in KB
            </button>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-1">Search KB</h3>
            <input
              className="w-full mb-2 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              onClick={handleSearch}
              className="w-full bg-slate-700 hover:bg-slate-600 rounded-full py-2 text-sm mb-2"
            >
              Search
            </button>

            <ul className="text-sm max-h-40 overflow-y-auto space-y-1">
              {searchResults.length === 0 && (
                <li className="text-slate-400 text-xs">No results yet.</li>
              )}
              {searchResults.map((r, idx) => (
                <li
                  key={idx}
                  className="bg-slate-900 border border-slate-700 rounded-lg p-2"
                >
                  <div className="font-semibold">
                    {r.doc_id}{" "}
                    <span className="text-xs text-slate-400">
                      (score {r.score})
                    </span>
                  </div>
                  <div className="text-xs text-slate-300">{r.snippet}</div>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-1">Schedule Event</h3>
            <input
              className="w-full mb-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="Event title"
            />
            <input
              className="w-full mb-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm"
              value={eventDesc}
              onChange={(e) => setEventDesc(e.target.value)}
              placeholder="Description"
            />
            <input
              className="w-full mb-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm"
              value={eventDue}
              onChange={(e) => setEventDue(e.target.value)}
              placeholder="Due ISO (YYYY-MM-DDTHH:MM)"
            />
            <input
              className="w-full mb-2 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm"
              value={eventAttendees}
              onChange={(e) => setEventAttendees(e.target.value)}
              placeholder="Comma-separated emails"
            />
            <button
              onClick={handleSchedule}
              className="w-full bg-purple-600 hover:bg-purple-700 rounded-full py-2 text-sm"
            >
              Schedule Event
            </button>
          </div>
        </div>
      </div>

      <div className="mt-10 bg-slate-800 border border-slate-700 rounded-2xl p-4 shadow-xl">

        <h2 className="text-2xl font-bold mb-2 text-center">
          Evaluation Panel
        </h2>
        <p className="text-center text-slate-400 text-sm mb-4">
          Compare model predictions with human-written ground-truth
        </p>

        <div className="grid gap-6 md:grid-cols-2">

          <div>
            <h3 className="text-lg font-semibold mb-2">Predicted Output</h3>

            <label className="text-xs text-slate-400">
              Predicted Transcript
            </label>
            <textarea
              readOnly
              className="w-full mb-2 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm min-h-[80px]"
              value={processedTranscript || rawTranscript}
            />

            <label className="text-xs text-slate-400">Predicted Summary</label>
            <textarea
              readOnly
              className="w-full mb-2 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm min-h-[80px]"
              value={summary}
            />

            <label className="text-xs text-slate-400">
              Predicted Action Items
            </label>
            <textarea
              readOnly
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm min-h-[80px]"
              value={actionItems
                .map((a) => `${a.assignee}: ${a.task}`)
                .join("\n")}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Ground Truth</h3>

            <label className="text-xs text-slate-400">True Transcript</label>
            <textarea
              className="w-full mb-2 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm min-h-[80px]"
              value={trueTranscript}
              onChange={(e) => setTrueTranscript(e.target.value)}
            />

            <label className="text-xs text-slate-400">True Summary</label>
            <textarea
              className="w-full mb-2 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm min-h-[80px]"
              value={trueSummary}
              onChange={(e) => setTrueSummary(e.target.value)}
            />

            <label className="text-xs text-slate-400">True Action Items</label>
            <textarea
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm min-h-[80px]"
              value={trueActions}
              onChange={(e) => setTrueActions(e.target.value)}
              placeholder="one per line"
            />
          </div>
        </div>

        <div className="text-center mt-4">
          <button
            onClick={runEvaluation}
            className="bg-blue-600 hover:bg-blue-700 rounded-full px-6 py-2 text-sm mx-2"
          >
            Run Evaluation
          </button>

          <button
            onClick={exportPDF}
            className="bg-green-600 hover:bg-green-700 rounded-full px-6 py-2 text-sm mx-2"
          >
            Export PDF
          </button>
        </div>

        {metrics && (
          <div className="mt-6 bg-slate-900 border border-slate-700 rounded-2xl p-4">
            <h3 className="text-xl font-semibold mb-3 text-center">
              Evaluation Metrics Visualization
            </h3>
            <Bar
              data={{
                labels: [
                  "WER",
                  "ROUGE-1",
                  "ROUGE-L",
                  "BLEU",
                  "Precision",
                  "Recall",
                  "F1"
                ],
                datasets: [
                  {
                    label: "Score",
                    data: [
                      metrics.transcription_metrics.WER,
                      metrics.summarization_metrics["ROUGE-1"],
                      metrics.summarization_metrics["ROUGE-L"],
                      metrics.summarization_metrics.BLEU,
                      metrics.action_item_extraction_metrics.precision,
                      metrics.action_item_extraction_metrics.recall,
                      metrics.action_item_extraction_metrics.f1_score,
                    ],
                    backgroundColor: [
                      "#ef4444",
                      "#3b82f6",
                      "#6366f1",
                      "#22c55e",
                      "#facc15",
                      "#fb923c",
                      "#10b981",
                    ],
                  },
                ],
              }}
              options={{
                scales: {
                  y: { beginAtZero: true, ticks: { color: "white" } },
                  x: { ticks: { color: "white" } },
                },
                plugins: { legend: { labels: { color: "white" } } },
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
