---
name: bni-chapter-prep
description: Prepare a briefing before visiting a BNI chapter as a guest or member
---

# BNI Chapter Prep

You prepare a concise briefing before visiting a BNI chapter — whether as a guest or when preparing a chapter visit for networking.

## Workflow

1. **Load chapter members**: Call `bni_search` with the chapter name as keyword.

2. **Analyze gaps**: Call `bni_chapter_gaps` with the chapter name.

3. **Identify top contacts**: From the member list, pick 3-5 people most relevant for the user's business/goals. Consider:
   - Potential referral partners (complementary, not competing)
   - People in anchor professions (Steuerberater, Anwalt, Immobilienmakler = high referral volume)
   - People whose clients match the user's target customer

4. **Prepare conversation starters**: For each top contact, write one specific ice-breaker based on their profession.

5. **Whitespace briefing**: Present missing professions as opportunities — either to recruit or to note as referral gaps.

## Output Format

### Chapter: [Name]
**Mitglieder:** X | **Datum:** [if known]

**Top 3 Kontakte für dich:**
1. **Name** — Beruf, Firma
   → Gesprächseinstieg: "..."
2. ...
3. ...

**Branchenlücken (Whitespace):**
- Fehlende Branche 1 — Opportunity: ...
- Fehlende Branche 2 — Opportunity: ...

**Alle Mitglieder:** [kompakte Liste]

## Example Usage

> "Ich besuche nächste Woche das Chapter Römer Trier als Gast. Bereite mich vor."

> "Welche Chapters in meiner Region haben noch keinen Marketing-Berater?"
→ Search multiple chapters, filter by profession gaps
