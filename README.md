# Bol-Khata: voice bookkeeping for kirana shops

A voice first prototype for the Scaler x Wispr Flow "India Runs on Voice"
hackathon, Round 2. A kirana shopkeeper speaks each sale aloud in Hindi or
Hinglish, and the app keeps the books. No typing, no English, no training.

## What it does

One core flow, end to end:

1. Tap the big mic button and speak a sale, for example:
   "Ramesh ko do kilo aata udhaar, assi rupaye"
2. The app parses the speech into a clean ledger entry: customer, item,
   quantity, amount, and cash or credit. It understands Hindi number words
   (ek, do, teen, assi, sau), digits, quantities (kilo, litre, packet,
   piece, dozen), and cash vs credit (udhaar vs nagad).
3. It shows the entry as a draft with the customer's new balance and reads
   it back aloud in Hindi.
4. The shopkeeper confirms by tapping "Haan, save karo" or by saying
   "haan". Saying "galat hai" lets them correct the draft and hear the
   readback again. Nothing is saved without confirmation.
5. Confirmed entries update the customer's balance and the item's stock.
   Data is stored only in the browser (localStorage).

It also answers spoken questions: today's total (cash vs credit), a named
customer's balance ("Ramesh ka kitna bacha?"), the top 3 items sold today,
and a spoken closing summary with the customers who owe the most.

The page has four sections: Home (mic, today's total, last 3 entries),
Ledger (today's entries), Customers (balances), and Stock (with low stock
marks). Demo customers (Ramesh, Suresh, Priya) and demo stock are seeded
so the first screen is never empty.

## How to run

```bash
docker compose up
```

Then open http://localhost:8080

No secret keys, no .env file, no accounts. The app must start with
`docker compose up` and show its main screen with zero configuration.
A `.env.example` is included that states no keys are needed.

## Voice notes

Use Google Chrome (desktop or Android) for the best voice support: the app
uses the Web Speech API (SpeechRecognition with hi-IN, en-IN fallback, and
speechSynthesis in Hindi). If voice is not available in the browser, type
the sale in the box instead; the same parser runs on typed text.

## Tech

Static HTML, CSS, and JavaScript only. No backend, no paid APIs, no keys.
Served by nginx in Docker. The parser is rule based and runs entirely in
the browser.
