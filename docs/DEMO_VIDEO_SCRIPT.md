# Demo video script

**Length:** 2:48. Hard cap for HETIC is 3:00. Do not add a second feature to fill time.  
**Where:** public YouTube or Vimeo, unlisted is not enough if the page is not public. The Devpost field needs a public URL.  
**What you record:** the deployed Replay build, or `npm run dev` with **no** `.env.local`. Replay must be visibly Replay.  
**Fixture:** `clinic-auto-reports`.  
**On camera:** one person, the founder. No keys, no terminal secrets, no real customer names.  
**Audio:** say the sentences in the SAY column. Click during the DO column. If a control’s label differs slightly, use the control that performs that action. Do not hunt through menus.

Planted facts you may rely on for this pack: compliments that are not behavior, the same speaker `P1` on more than one excerpt, one buried contradiction, and at least one recorded `droppedQuotes` entry. Also turn on `simulateHallucination` so the red drop is unmistakable even if a judge is skimming.

| Time | DO | SAY |
| :--- | :--- | :--- |
| 0:00–0:12 | Face or screen. Title card already in the page header: Evidence Gate. | “This is the hour before I commit a sprint off customer interviews. The agent does not decide the sprint.” |
| 0:12–0:28 | Click the synthetic pack `clinic-auto-reports`. Point at the hypothesis and the six excerpts. Do not scroll the results, because there are none yet. | “Six synthetic clinic interviews. One bet: they will pay for automated reports. I have not seen the grades.” |
| 0:28–0:48 | Pre-commitment only. Set prediction to **survived**. Set confidence to **82**. Lock it. Show `lockedAt` or the locked state. Try to peek at the board; it stays closed. | “I lock it first. I think this survived, and I’m 82% sure. I can’t move that number after I see the compliments.” |
| 0:48–1:08 | Enable the dropped-quote demonstration (`simulateHallucination`). Start the run on **Replay**. Step strip moves: redact, extract, verify, count, critic. | “Replay Mode. Zero keys, zero model calls. I’m still going to show you a quote the model was not allowed to keep.” |
| 1:08–1:28 | Open the red dropped-quote row. Read the drop reason on screen. Show that the string is absent from the excerpt. | “This line is not in the transcript. It renders red and it is out of the evidence count. A citation the checker cannot find is not a customer.” |
| 1:28–1:52 | Composition panel. Point at compliment count versus hard-evidence count. Point at `P1` under duplicate participants: more than one excerpt, one person. Then the calibration headline that mentions the locked 82%. | “Most of what sounded like support is polite. And this stack of quotes is one person, P1, not a crowd. I said 82%. The board is not 82%.” |
| 1:52–2:08 | Critic card: competing explanation and the disconfirming experiment. Do not accept it. | “A second model, on the live path, only sees the verified lines and argues the other side. On Replay this card is recorded, and it is still an argument, not a verdict.” |
| 2:08–2:22 | Click **Export**. Leave the failure reasons visible (`missingReasons` or the disabled control). | “Export is locked. No brief, no ‘send to the team.’ I haven’t ruled.” |
| 2:22–2:40 | Choose **Test next**. Select at least one challenged assumption. Type a falsification sentence you actually write on camera, for example: “I change my mind if two clinics who are not P1 show me the spreadsheet they already use, this month.” Put your first name in the signature. | “Test next, not build. I’m challenging the assumption that praise is demand. I wrote what would change my mind, and I signed it.” |
| 2:40–2:48 | Export enables. Flash the top of the markdown: locked prediction, dropped quote, duplicate speaker, your sentence, your name. End on the frugality line: **0 calls, $0.00** (Replay). If you have five spare seconds at the end of a longer take, cut them. | “That’s the whole product. Two free calls when it’s live, zero on Replay, and the sprint is still mine.” |

## Shot rules

- Browser zoom so the locked button, the red quote, `P1`, and the frugality line are readable on a phone. Judges watch small.
- No typing of API keys. No `.env` file on screen. No DevTools network panel that might show a host you did not mean to show. Replay should show **no** request to `groq.com` or `openrouter.ai`. If you are brave, show the network tab filtered to those hosts and the empty result. If that shot is fiddly, skip it. The frugality line is the required proof.
- Do not open a second product, a homepage generator, or a slide about the market.
- If Live is appended as a blooper reel, it is not in this 2:48. A live 429 during the official take is a failed video. Record Replay.

## What the reviewer should be able to retell

1. The founder committed to 82% before the board.
2. A quote that is not in the text was dropped in red.
3. Compliments and a duplicated `P1` were counted as what they are.
4. Export did not work until a falsification sentence existed.
5. The run cost $0.00.

If take 3 is cleaner but misses item 4, take 3 is unusable. The checkpoint is the point of the video.
