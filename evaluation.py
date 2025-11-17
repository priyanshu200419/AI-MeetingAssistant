from nltk.translate.bleu_score import sentence_bleu
from rouge_score import rouge_scorer

def word_error_rate(true_text, pred_text):
    true_words = true_text.split()
    pred_words = pred_text.split()
    dp = [[0]*(len(pred_words)+1) for _ in range(len(true_words)+1)]

    for i in range(len(true_words)+1):
        dp[i][0] = i
    for j in range(len(pred_words)+1):
        dp[0][j] = j

    for i in range(1, len(true_words)+1):
        for j in range(1, len(pred_words)+1):
            if true_words[i-1] == pred_words[j-1]:
                dp[i][j] = dp[i-1][j-1]
            else:
                dp[i][j] = 1 + min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])

    return dp[-1][-1] / len(true_words)


def rouge_scores(pred, true):
    scorer = rouge_scorer.RougeScorer(['rouge1', 'rougeL'], use_stemmer=True)
    return scorer.score(true, pred)


def bleu_score(pred, true):
    reference = [true.split()]
    hypothesis = pred.split()
    return sentence_bleu(reference, hypothesis)


def precision_recall_f1(pred_list, true_list):
    pred_set = set(pred_list)
    true_set = set(true_list)

    tp = len(pred_set & true_set)
    fp = len(pred_set - true_set)
    fn = len(true_set - pred_set)

    precision = tp / (tp + fp + 1e-8)
    recall = tp / (tp + fn + 1e-8)
    f1 = (2 * precision * recall) / (precision + recall + 1e-8)

    return precision, recall, f1


def evaluate_system(pred_summary, true_summary, pred_actions, true_actions, true_transcript, pred_transcript):

    wer = word_error_rate(true_transcript, pred_transcript)
    rouge = rouge_scores(pred_summary, true_summary)
    bleu = bleu_score(pred_summary, true_summary)
    precision, recall, f1 = precision_recall_f1(pred_actions, true_actions)

    return {
        "transcription_metrics": {
            "WER": round(wer, 4)
        },
        "summarization_metrics": {
            "ROUGE-1": rouge["rouge1"].fmeasure,
            "ROUGE-L": rouge["rougeL"].fmeasure,
            "BLEU": bleu
        },
        "action_item_extraction_metrics": {
            "precision": precision,
            "recall": recall,
            "f1_score": f1
        }
    }
