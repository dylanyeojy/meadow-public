# Classifier service

Runs MentalHealthBERT, the fine-tuned MentalBERT model [`ourafla/mental-health-bert-finetuned`](https://huggingface.co/ourafla/mental-health-bert-finetuned), and returns the full probability distribution over its four classes: Normal, Anxiety, Depression and Suicidal. It is a separate program the backend calls over HTTP, never a module the backend imports.

This folder also holds the RQ1 evaluation in [evaluation/](evaluation/README.md). It uses the same code and environment as the service, so the evaluation measures exactly what the app does.

## What is where

| File | What |
| --- | --- |
| `main.py` | The service: `POST /classify` and `GET /health` |
| `classify.py` | Loading the model, splitting long entries into chunks, and classifying them |
| `combine.py` | Combining the chunks' probabilities into one result |
| `tests/` | The pytest suite |
| `evaluation/` | The RQ1 evaluation |

## How it classifies an entry

- `POST /classify` receives the journal text and nothing else: no ratings and no user id.
- It returns all four probabilities, the top class and each chunk's probabilities, never only a label.
- The model reads at most 128 tokens at a time, so a longer entry is split into chunks and each chunk is classified on its own. **The probability of Suicidal is the highest across the chunks; the other three are the mean.** The result is not renormalised, since that would scale the Suicidal maximum back down. One worrying sentence late in a long entry is therefore enough.
- `GET /health` reports whether the model is loaded, and on which device.

## Two things the model does not tell you

**Its labels are unnamed.** The model's `config.json` calls the four outputs `LABEL_0` to `LABEL_3`. The mapping appears only in the example code of the model card, and it is alphabetical:

| Output | Class |
| --- | --- |
| 0 | Anxiety |
| 1 | Depression |
| 2 | Normal |
| 3 | Suicidal |

Every probability the routing reads depends on this, so it was checked with [evaluation/label_check.py](evaluation/label_check.py): 7 of 8 obvious sentences landed in the class this table names, with no sign of a swap.

**Its tokenizer allows 512 tokens, but the model was fine-tuned at 128.** Nothing stops a longer input, so the 128-token limit and the chunking are applied by this service's own code.

## Setup

Python 3.13, from this folder. On Windows with an NVIDIA GPU:

```powershell
py -3.13 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -c "import torch; print(torch.cuda.is_available())"
```

`requirements.txt` installs PyTorch's CUDA build. Without an NVIDIA GPU, delete its `--extra-index-url` line and PyTorch runs on the CPU, which is slower but gives the same predictions. The deployed service runs on the server's CPU.

The service loads the model from a local copy in `models/`, which is not in git (about 837 MB). Download it once:

```powershell
.venv\Scripts\python -c "from huggingface_hub import snapshot_download; snapshot_download('ourafla/mental-health-bert-finetuned', local_dir='models/mental-health-bert-finetuned')"
```

Copy `.env.example` to `.env` only to run the evaluation scripts that call an API or to turn on `LOG_RESULTS`. The service itself needs no secrets.

## Running

```powershell
.venv\Scripts\python -m uvicorn main:app --port 8001
```

It loads the model before taking requests, then listens on `127.0.0.1:8001`, this machine only, since the backend is its only caller. `GET /health` returns `{"status": "ok", "model_loaded": true, "device": "cuda"}` once ready (`"cpu"` without a GPU). With `LOG_RESULTS=true`, each request prints the top class, the four probabilities and the number of chunks, never the journal text.

## Tests

```powershell
.venv\Scripts\python -m pytest
```

24 tests. They load the real model and take about two minutes; stop the service first if it is using the same GPU. Every test names the requirement it covers; the full map is in [TESTS.md](../TESTS.md).
