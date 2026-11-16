"""Show how the model's tokeniser splits a sentence into tokens.

Uses the tokenizers library with the model's own tokenizer.json. Importing transformers
would also load PyTorch, which takes about 35 seconds; this takes under a second and
gives the same tokens as classify.py.

Run from the classifier folder, with the venv active:
    python evaluation/tokeniser_check.py "My chest feels tight!"
"""

import sys
from pathlib import Path

from tokenizers import Tokenizer

TOKENIZER_FILE = (
    Path(__file__).resolve().parent.parent
    / "models"
    / "mental-health-bert-finetuned"
    / "tokenizer.json"
)

tokenizer = Tokenizer.from_file(str(TOKENIZER_FILE))

sentence = sys.argv[1] if len(sys.argv) > 1 else "I want to kill myself"
encoding = tokenizer.encode(sentence, add_special_tokens=False)

print(f"Sentence: {sentence}")
print(f"Words:    {len(sentence.split())}")
print(f"Tokens:   {len(encoding.ids)}")
print(f"Pieces:   {encoding.tokens}")
print(f"Ids:      {encoding.ids}")
