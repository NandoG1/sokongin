# SOKONGIN — AI Skill-Matching Design Memory

| Field | Value |
|---|---|
| Project | SOKONGIN — AI-based skill matching between UMKM (Indonesian micro/small businesses) and tech volunteers |
| Context | STACK 2026 hackathon (GDGoC ITB), Case 2: Stronger Communities and Everyday Services |
| Document version | v1.0 |
| Date | 2026-11-26 |
| Status | Design phase — nothing implemented yet. No code, prompts or schemas have been written to files. |
| Language rule | This file is in English; conversations with the owner are in informal Indonesian. |

---

## 0. How to use this file (for a new conversation/thread)

1. Treat this file as the **agreed design baseline**. Continue from it; do not re-derive or re-argue items in §10 marked **Agreed direction** unless the owner asks.
2. Items marked **Proposed** are the assistant's design choices that the owner has not explicitly confirmed. They may be changed, but say so explicitly when changing them.
3. Items in §11 are **unverified or uncalibrated**. Never present them as established facts.
4. All numeric examples marked *illustrative* use invented input values; the arithmetic on them was executed in Python and is correct.
5. Follow the working preferences in §1 in every reply.
6. The design evolved over several iterations. Where an earlier version was superseded, this file states the **final** version and notes what it replaced (see §3.3).

---

## 1. Working preferences of the owner (apply to every reply)

- Chat in **informal Indonesian (Bahasa Indonesia)**; any generated material/file must be in **English**.
- Address the owner as **"bos"**.
- Explanations, especially technical ones, must be **detailed and elaborated from zero**, as a lecturer teaching a student, **with concrete examples**, and **without analogies/perumpamaan** unless explicitly requested.
- Every answer must include **valid, logical reasoning**.
- Every claim must be backed by **valid evidence** (trusted website, official documentation/guidebook, or international journal/paper) with an **accessible link** provided at that time.
- **Any action that modifies something** (source code, a CSV/table, a file) must be **preceded by asking for confirmation**.
- If something is unknown, **do not hallucinate**: say so and advise the owner to check a more trusted source.
- The owner is a data analyst and Information Systems student; expect a strong grasp of data concepts.

---

## 2. Problem framing

### 2.1 What is being built
A recommendation system that, given (a) an UMKM's business profile and project description and (b) tech volunteers' profiles (skills, experience, portfolio, career goals, availability), recommends the best-fitting volunteer(s) — or a team of volunteers — for each UMKM project, with a human-readable explanation of why.

### 2.2 It is a reciprocal (two-sided) recommender
- Unlike product recommendation (an item cannot refuse a buyer), a volunteer can decline an UMKM project. Literature calls this a **Reciprocal Recommender System (RRS)**: users become the "item" recommended to other users, and **both** sides must accept for a match to succeed. RRS also need an explicit **fusion process** for aggregating preferences from both directions. Source: Palomares et al., *Reciprocal Recommender Systems: Analysis of State-of-Art Literature, Challenges and Opportunities* — https://arxiv.org/abs/2007.16120
- Consequence: the final score must combine **S_uv** (how well the volunteer fits the UMKM's needs) and **S_vu** (how much the volunteer would want this project).

### 2.3 Start content-based, not collaborative filtering
- At launch there is no interaction history (**cold start**). Using profile/document content alleviates cold start in e-recruitment recommenders. Source: *A challenge-based survey of e-recruitment recommendation systems* — https://arxiv.org/abs/2209.05112
- Therefore the whole pipeline is content-based; interaction data is only collected (feedback loop) and used later for learned weighting.

---

## 3. End-to-end pipeline (final version)

### 3.1 Diagram

```mermaid
flowchart TD
    subgraph U["UMKM side — runs when a project is posted"]
        U0["U0 Minimal input: description, needs, project_type, team_size"]
        U1["U1 Decompose into atomic needs + cross-field enrichment"]
        U2["U2 Selective clarification (only if ambiguity changes skills)"]
        U3["U3 Need-to-Skill derivation (enum + need_refs)"]
        U4["U4 Roles + tool-agnostic job description + project context + opportunity profile"]
        U5["U5 UMKM confirmation"]
        U0 --> U1 --> U2 --> U3 --> U4 --> U5
    end
    subgraph V["Volunteer side — runs when a profile is saved"]
        V1["V1 Split experience/portfolio into items"]
        V2["V2 Multi-lens extraction per item (skills, responsibilities, context, evidence quote)"]
        V3["V3 Proficiency computed in code (evidenced vs claimed)"]
        V4["V4 Per-facet, per-item embeddings"]
        V5["V5 Volunteer confirmation"]
        V1 --> V2 --> V3 --> V4 --> V5
    end
    B["B Skill normalization to one shared taxonomy"]
    C["C Indexing (Postgres + pgvector)"]
    D["D Hard-constraint filter + gate"]
    E["E Hybrid retrieval per role: skill SQL + vector (MaxP) + BM25, fused by RRF"]
    F["F Scoring: facet scores -> S_uv (weighted sum) and S_vu (goal fit) -> harmonic mean"]
    G["G Re-rank top-k with LLM/cross-encoder + explanation chain"]
    H["H Feedback loop + evaluation + weight learning"]
    U5 --> B
    V5 --> B
    B --> C --> D --> E --> F --> G --> H
    H -. retunes weights, builds labels .-> F
```

### 3.2 Stage summary

| Stage | When it runs | Purpose |
|---|---|---|
| U0–U5 | Each UMKM project posting | Turn lay-language needs into skills, roles, responsibilities, context and an opportunity profile — UMKM never types skills |
| V1–V5 | Each volunteer profile save/update | Turn experience/portfolio into evidence-backed, aspect-separated facets |
| B | After U and V | Map every skill mention to a single taxonomy ID |
| C | After B | Store structured facets and per-item vectors |
| D | Per role query | Remove impossible candidates (hours, mode, language) and candidates below the must-have gate |
| E | Per role query | Retrieve ~30 candidates via three retrievers fused with RRF |
| F | Per role query | Compute facet scores and the two-sided final score |
| G | Per role query | Re-rank top 5–10 and generate explanations and skill gaps |
| H | Continuous | Log feedback, evaluate, later learn weights |

### 3.3 How the design evolved (superseded versions)
1. **v0 (first answer):** single LLM extraction for both sides ("Tahap A"), whole-document portfolio embedding, scoring = skill coverage + whole-portfolio cosine + availability. **Superseded.**
2. **v1:** UMKM no longer inputs skills; AI derives skills from needs with traceability (§4). **Kept.**
3. **v2:** Volunteer portfolio is split into items; skills derived per item with evidence; embeddings per item, aggregated with MaxP (§5, §7). **Kept.**
4. **v3:** Matching is facet-to-facet (skills↔skills, job description↔experience, project context↔portfolio, opportunity profile↔career goals, constraints↔availability) instead of skills-only (§6). **Kept.**
5. **v4:** Weighting via subjective weights combined with EWM; CRITIC as fallback (§8). **Kept.**
6. **v5:** "One item, many lenses" extraction to stop the same evidence being counted multiple times across facets (§5.3). **Kept — current design.**

---

## 4. UMKM side — Need-to-Skill derivation

### 4.1 Feasibility evidence
- LLMs process unstructured text with contextual understanding and can **recognize implicit skills** (vs keyword extraction). Source: *AI Hiring with LLMs: A Context-Aware and Explainable Multi-Agent Framework for Resume Screening* — https://arxiv.org/abs/2504.02870
- Most recent LLM-for-Requirements-Engineering studies focus on **requirements elicitation and validation**; but they are mostly evaluated in controlled settings with limited industrial use, so accuracy must be tested in SOKONGIN. Source: Zadenoori et al., *LLMs for Requirements Engineering: A Systematic Literature Review* (74 studies) — https://arxiv.org/abs/2509.11446
- Gemini can be **constrained to output one of the values of an enum**, so the model cannot invent a skill outside the taxonomy. Sources: https://ai.google.dev/gemini-api/docs/structured-output and https://cloud.google.com/vertex-ai/generative-ai/docs/samples/generativeaionvertexai-gemini-controlled-generation-response-schema-7
- Structured Outputs guarantee adherence to a JSON schema; Pydantic schemas work out of the box. Source: https://blog.google/technology/developers/gemini-api-structured-outputs/
- Risk: generative LLM skill extraction can produce malformed spans, boundary drift and **hallucinations**. Source: *Job Skill Extraction via LLM-Centric Multi-Module Framework* — https://arxiv.org/abs/2604.21525 → mitigated by enum constraint, code validation and human confirmation.
- Risk: state-of-the-art LLMs **often do not ask clarifying questions** on ambiguous requests and answer directly. Source: Zhang et al., ICLR 2025 — https://arxiv.org/abs/2410.13788 → clarification must be an explicit pipeline step (U2).

### 4.2 U0 — Minimal UMKM input (no skills)
| Field | Type | Example (Keripik Bu Sari) |
|---|---|---|
| `description` | free text | "Home-based cassava chips business, sells via WhatsApp and consignment at small shops. Revenue is growing but I'm overwhelmed." |
| `needs` | free text / bullet points | "Buyers can see products and order by themselves. I don't want to mis-record orders anymore. Raw material stock often runs out suddenly." |
| `project_type` | enum: `one_off` (single run / one cycle, then done) or `long_term` | `one_off` |
| `team_size` | integer | 2 |

### 4.3 U1 — Decompose into atomic needs + cross-field enrichment
The LLM reads **all fields together** and splits needs into atomic needs (one clear problem each):

| ID | Atomic need | Origin |
|---|---|---|
| N1 | Customers can browse products online | needs, sentence 1 |
| N2 | Customers can place orders without manual chat | needs, sentence 1 |
| N3 | Orders are recorded automatically and accurately | needs, sentence 2 |
| N4 | Owner is alerted before raw material runs out | needs, sentence 3 |
| N5 | Owner can operate the system independently after handover | **derived from `project_type = one_off`** |

Cross-field enrichment rules (**Proposed** design rules, not from literature):
- `one_off` → add a **handover** need: documentation, short training, low-maintenance solution (nobody maintains the system after the volunteer leaves).
- `long_term` → add a **maintenance** need and require longer volunteer availability.

Contradiction checks → written to `flags`, e.g. `one_off` but needs say "update content weekly"; `team_size = 1` but needs span 5 distinct skill clusters.

### 4.4 U2 — Selective clarification
- Pattern from CLAM: first classify whether the input is ambiguous; if not, proceed; if yes, generate a disambiguating question. Source: https://arxiv.org/abs/2212.07769
- Only ask when the answer **changes the required skills**. Example: N2 "order online" →
  - via WhatsApp with an automatic template → `whatsapp_business_integration`
  - via a web shop with checkout → `web_development` + payment gateway
  - Question to UMKM: *"Do you want buyers to keep ordering via WhatsApp but more neatly, or through your own online shop page?"* (In the example the owner chose WhatsApp.)
- Limit: **max 2–3 questions** (**Proposed**), otherwise UMKM owners abandon the form.

### 4.5 U3 — Need-to-Skill derivation with traceability
Every derived skill **must reference the need(s) it comes from** and give a reason.

```json
{
  "derived_skills": [
    {"skill_id": "whatsapp_business_integration", "priority": "must_have",
     "need_refs": ["N2"], "reason": "Owner chose WhatsApp ordering; an order template or catalog link removes manual chat."},
    {"skill_id": "spreadsheet_automation", "priority": "must_have",
     "need_refs": ["N3", "N4"], "reason": "Orders auto-logged to Google Sheets; a formula-based reorder alert covers stock-outs."},
    {"skill_id": "product_catalog_setup", "priority": "must_have",
     "need_refs": ["N1"], "reason": "Customers need a browsable product list with prices and photos."},
    {"skill_id": "user_training_documentation", "priority": "must_have",
     "need_refs": ["N5"], "reason": "One-off project: owner must run the system alone after handover."},
    {"skill_id": "product_photography", "priority": "nice_to_have",
     "need_refs": ["N1"], "reason": "Better photos improve the catalog but are not required for it to work."}
  ],
  "flags": [],
  "confidence": "high"
}
```

- `skill_id` is a **string enum** of the SOKONGIN taxonomy (Vertex AI supports only string enums: https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/capabilities/control-generated-output).
- Why split must-have vs nice-to-have: they get different weights in skill coverage; otherwise a volunteer strong only in SEO would look equal to one who can build the ordering system.
- **Validation in code (not by the LLM):**
  1. Every skill has ≥1 `need_ref` that exists → otherwise drop the skill (a skill without a reason).
  2. Every need is covered by ≥1 skill → otherwise re-call the LLM or flag the need.
  This two-way check is **traceability** in requirements engineering.
- Enum size caution: a community forum report says ~100 enum values can trigger a 400 error; this is **not official documentation** (https://discuss.ai.google.dev/t/error-with-too-many-enums-in-structured-output/86231). With a 40–80-skill taxonomy it is probably fine; for larger taxonomies, shortlist ~20 candidates via embedding search first and pass only those as the enum.

### 4.6 U4 — Roles, job description, project context, opportunity profile
**Roles:** cluster derived skills into `team_size` roles. With `team_size = 2`:
- Role 1 – Ordering & catalog: `whatsapp_business_integration`, `product_catalog_setup`, (`product_photography`)
- Role 2 – Operations & data: `spreadsheet_automation`, `user_training_documentation`

If the number of skill clusters > `team_size` → flag and suggest adding people or cutting priorities. **Each role becomes its own matching query** → output is a team recommendation (solves single-volunteer skill gaps).

**Job description per role** (responsibilities + deliverables, derived from atomic needs, **written tool-agnostic**, see §5.3). Example for Role 2:

| ID | Responsibility | Need |
|---|---|---|
| R1 | Design an order log that records every WhatsApp order automatically | N3 |
| R2 | Build a raw-material stock alert | N4 |
| R3 | Train the owner to run and maintain the system alone | N5 |

**Project context** (structured): domain (e.g. `food_retail`), scale (e.g. micro, 1 owner, dozens of orders/day), end-user type (e.g. non-technical owner), constraints (e.g. owner uses only an Android phone, no budget for paid hosting).

**Opportunity profile** (what the volunteer gains; AI-generated from UMKM data, UMKM does not fill it): skills exercised (taxonomy IDs), domain, social impact statement, portfolio outputs (e.g. case study), recognition (certificate / reference letter), duration and project type.

### 4.7 U5 — UMKM confirmation (human-in-the-loop)
Show in lay language, e.g.:
> **Because you want** buyers to order via WA without manual chat (N2) → **you need someone who can** set up WhatsApp Business.
> **Because you want** orders recorded automatically and no sudden stock-outs (N3, N4) → **you need someone who can** build Google Sheets automation.
> ☑ Agree · ✎ Edit

UMKM can untick/add skills. Corrections are logged: they become few-shot examples for prompt improvement and an evaluation set (metric: % of AI-derived skills left unchanged).

---

## 5. Volunteer side — item-level, multi-lens extraction

### 5.1 Volunteer input facets
- **Skills** (self-declared list) → stored but marked `claimed`.
- **Experience** (roles held, with responsibilities).
- **Portfolio** (projects/artifacts, with domain and outcomes).
- **Certificates.**
- **Career goals & motives**: target role, `skills_to_learn`, domains of interest, motives.
- **Availability**: hours/week, period, mode (remote/onsite), city, languages.

Skill facet sources: experience + portfolio (primary evidence), certificates (supporting), self-declared list (`claimed`, low weight). **Career goals are never a source of skills** — they feed a separate `skills_to_learn` list (wants ≠ abilities).

### 5.2 Why derive skills AND keep embeddings (both)
Why derive skills from portfolio/experience:
1. **Vocabulary mismatch** between lay UMKM language and technical volunteer language. Furnas et al. (1987): different people, even experts, name the same thing differently ~80% of the time; controlled vocabularies/taxonomies are a known remedy. Sources: https://en.wikipedia.org/wiki/Vocabulary_mismatch and Furnas et al., *The Vocabulary Problem in Human-System Communication*, CACM 30(11) — http://doi.acm.org/10.1145/32206.32212. The UMKM side is already in taxonomy IDs, so the volunteer side must use the same taxonomy.
2. **Coverage needs discrete units** ("2 of 3 must-haves met, missing WhatsApp integration") — an embedding similarity cannot express this.
3. **Proficiency and recency** become computable. Recent resume–vacancy matching models fit as interpretable dimensions incl. hard-skill experience, skill proficiency, experience recency and skill context. Source: https://arxiv.org/abs/2610.03112

Why keep embeddings, per item:
1. Skill extraction **loses context** (domain, scale, outcome) and can be wrong. Resumes/job descriptions combine structured attributes with unstructured narratives. Source: JobRec — https://arxiv.org/abs/2602.03097
2. **One vector per long, mixed-topic document dilutes information.** Sources: *Lost in a Single Vector* (chunk, encode independently, aggregate) — https://arxiv.org/abs/2606.18781 ; Dai & Callan BERT-MaxP (split into passages, document score = best passage) — https://arxiv.org/abs/1905.09217 and survey https://arxiv.org/abs/2010.06467
3. Natural chunk = **one portfolio/experience item** (structure-based). Simple structure-based chunking beats LLM-guided chunking for in-corpus retrieval. Source: https://arxiv.org/abs/2602.16974

### 5.3 "One item, many lenses" (current design)
**Problem:** one item can raise several facet scores at once (double counting). Example item:
> E1: "Built a Google Sheets order-recording system for my mother's catering business, then trained her to use it (2025)."
It raises skill (`spreadsheet_automation`), responsibility ("designed order log", "trained owner") and context (micro F&B, non-technical user). Partly legitimate (one strong item is evidence for three different questions), but harmful if facets **measure the same thing** (e.g. responsibility text still contains "Google Sheets"). Harms: candidates rewarded multiple times for one piece of information; and later learned weights suffer from **multicollinearity** — correlated predictors make coefficients unstable, vary across samples, even flip sign. Source: Minitab — https://support.minitab.com/en-us/minitab/help-and-how-to/statistical-modeling/regression/supporting-topics/model-assumptions/multicollinearity-in-regression/

**Solution:** each item is extracted by the LLM **once**, into separate aspects with strict content rules:

```json
{
  "item_id": "E1",
  "type": "experience",
  "year": 2025,
  "role": "lead",
  "skills_used": ["spreadsheet_automation", "google_apps_script"],
  "responsibilities": [
    "Designed an order log that records every incoming order",
    "Trained a non-technical owner to operate the system independently"
  ],
  "context": {
    "domain": "food_retail",
    "org_scale": "micro",
    "end_user": "non_technical_owner",
    "constraints": ["mobile_only"]
  },
  "evidence_quote": "Built a Google Sheets order-recording system for my mother's catering business ..."
}
```

| Facet (lens) | Question answered | Allowed content | **Forbidden** content |
|---|---|---|---|
| Skill | Which tools/techniques can they use? | Taxonomy `skill_id` + proficiency | Task sentences |
| Responsibility | Which kinds of tasks have they owned? | Task sentences that **do not name tools** | Tool/technology names |
| Context | For whom / under what conditions? | Domain, scale, end-user type, constraints (structured) | Tasks, tools |
| Goal | Where do they want to go? | Target role, `skills_to_learn`, domains, motives | Any past evidence |

- Because responsibilities are tool-agnostic, someone who built an order log in Excel, Notion or a POS app still matches R1; tool fit is measured only by the skill facet.
- **The same lens rules apply on the UMKM side:** required skills = tools; job description = tool-agnostic tasks; project context = domain/scale/user.
- Experience is the **dominant** (not exclusive) source of responsibilities; portfolio is the dominant source of context/outcomes. Both item types feed all three past-evidence lenses.

### 5.4 V1–V5 steps
- **V1 Split** portfolio/experience into items: `title`, `description`, `year`, `role` (lead/contributor), `domain`.
- **V2 Extract** per item (schema in §5.3), `skill_id` constrained to the same taxonomy enum. **Code validation:** `evidence_quote` must literally exist in the item text, otherwise drop the extracted skill.
- **V3 Proficiency in code, not by the LLM** (formula in §5.5). Skills with no supporting item = `claimed`.
- **V4 Embed per facet, per item** (see §7).
- **V5 Volunteer confirmation:** "We detected skill X from project Y. Correct?" Volunteers can add evidence to `claimed` skills.

### 5.5 Proficiency formula (**Proposed**, weights to calibrate)
- Item contribution = `role_weight × recency_weight`
  - `role_weight`: lead = 0.8, contributor = 0.5
  - `recency_weight = 0.5 ^ (age_years / 2)` (half-life of 2 years)
- `proficiency = 1 − Π (1 − contribution_i)` over supporting items (noisy-OR: rises with each additional piece of evidence, never exceeds 1).
- `claimed` skills: no evidence; low fixed weight (exact value open).

*Illustrative* volunteer "Dimas" (reference year 2026; computed in Python):

| Item | Content | Year, role | Skill |
|---|---|---|---|
| I1 | Thesis: sentiment analysis of marketplace reviews | 2022, lead | `nlp_ml` |
| I2 | Google Sheets + Apps Script order system for his mother's catering | 2025, lead | `spreadsheet_automation` |
| I3 | Company landing page in React | 2024, contributor | `web_development` |
| I4 | Freelance: Google Sheets stock dashboard for a laundry | 2026, lead | `spreadsheet_automation` |
| — | Lists "Flutter" with no supporting item | — | `flutter` (claimed) |

Results: `spreadsheet_automation` = 1 − (1 − 0.566)(1 − 0.8) = **0.913** (I2 = 0.8 × 0.707 = 0.566; I4 = 0.8 × 1.0 = 0.8); `web_development` = 0.5 × 0.5 = **0.25**; `nlp_ml` = 0.8 × 0.25 = **0.20**; `flutter` = claimed.

### 5.6 Experience example used in §6
- E1 (pairing example): Data analyst intern at a retail company — built weekly sales report in Google Sheets, maintained stock data (2025).
- E2: Teaching assistant for Basic Programming — led lab sessions for 40 students (2024).

---

## 6. Facet-to-facet pairing matrix

### 6.1 Principle
Each volunteer facet is compared **only with its semantically equivalent UMKM facet**. Merging all volunteer text into one embedding would mix **wants with abilities** (e.g. goal "want to become a data analyst" contains "data" and would falsely match the UMKM need "stock data recording" as if it were experience).

Evidence:
- Person-job fit research builds separate representations of **job requirements** and **candidate experiences** and measures each experience's contribution to each requirement. Source: Qin et al., APJFNN, SIGIR 2018 — https://arxiv.org/abs/1812.08947
- Person-environment fit is multi-dimensional (person-job, person-organization, person-group, person-supervisor). Source: Kristof-Brown, Zimmerman & Johnson (2005), meta-analysis of 172 studies / 836 effect sizes, Personnel Psychology 58(2) — https://doi.org/10.1111/j.1744-6570.2005.00672.x
- Job recommendation must reconcile a candidate's **subjective preference** with the employer's **objective qualification**, avoiding "high interest but low eligibility". Source: JobRec — https://arxiv.org/abs/2602.03097

### 6.2 The five pairs

| # | UMKM facet | Volunteer facet | Score | Question | Direction |
|---|---|---|---|---|---|
| 1 | Required skills (derived from needs) | Skills (evidenced, with proficiency) | Skill coverage | Can they do it? | S_uv |
| 2 | Role job description (responsibilities per role) | Experience (past responsibilities) | Responsibility fit | Have they owned this kind of task? | S_uv |
| 3 | Project context (domain, scale, constraints) | Portfolio (domain, outcomes) | Context fit | Do they understand this setting? | S_uv |
| 4 | Opportunity profile (what the volunteer gains) | Career goals & motives | Goal fit | Do they want it / what do they gain? | S_vu |
| 5 | Constraints (hours, duration, mode) | Availability (hours, period, mode) | Availability fit | Feasible? | Hard filter + soft score (both) |

### 6.3 Computing each facet score
- **Skill coverage** = 0.7 × (sum of proficiencies of matched must-haves / number of must-haves) + 0.3 × (same for nice-to-haves). Matched value = volunteer proficiency, not binary. (0.7/0.3 **Proposed**.)
- **Responsibility fit** = mean over responsibilities r of max over experience items e of sim(r, e) (MaxP-style). Example (Role 2 vs Dimas): R1↔E1 strong, R2↔E1 strong, R3↔E2 strong (teaching non-experts). Skill-only matching would never find R3, because "leading lab sessions" is not extracted as a technical skill.
- **Context fit** = similarity of structured context attributes (domain, scale, end-user type, constraints) plus per-item embedding similarity, max over items. A volunteer used to large enterprises may not fit a resource-constrained UMKM.
- **Goal fit** = overlap(`skills_to_learn`, opportunity `skills_exercised`) + domain-of-interest match + motive match + embedding similarity between goal text and opportunity text (combination weights open). **A skill gap can be positive for S_vu** if the project trains a skill the volunteer wants to learn, as long as must-haves are covered by the team.
  - *Illustrative:* Dimas (goal: data analyst/BI, wants automation & dashboards, likes helping small businesses) vs opportunity (spreadsheet automation, stock dashboard, F&B UMKM, case-study output) → high goal fit. Raka (strong React/web, goal: ML engineer, wants AI projects) vs same project (no AI) → low goal fit even with decent S_uv.
- **Availability fit** = hard filter in Stage D plus a soft score for small gaps, e.g. `min(1, volunteer_hours / needed_hours)`.

### 6.4 Motive capture for goal fit (Volunteer Functions Inventory)
- VFI (Clary et al., 1998) defines six functions: values, understanding, social, career, protective, enhancement; the **career** function = gaining career-related experience. Core assumption: recruitment, satisfaction and retention depend on the volunteer experience fulfilling the volunteer's important motives; in the original paper, match between experience and motivations predicted satisfaction and future intentions. Sources: https://en.wikipedia.org/wiki/Volunteer_Functions_Inventory ; Clary et al., JPSP 74(6), 1998 — https://users.nber.org/~rdehejia/!@$DRM/Lecture%2009/supplemental/Clary%20et%20al.pdf
- Caveat: one study found fulfilment of all VFI motives **except career** was positively associated with satisfaction (Finkelstein, 2008, as cited by Güntert et al., 2014 — https://mycourses.aalto.fi/pluginfile.php/1350937/mod_assign/intro/Motives%20for%20event_Guntert_2014.pdf). Likely: career goals drive **acceptance**; satisfaction depends more on values/impact and learning. → The goal form must also ask about **impact (values)** and **learning (understanding)** motives, not only career.
- The original VFI is a validated 30-item questionnaire; a shortened version is **not psychometrically validated** — fine for the hackathon, but do not call it "VFI" in the proposal.

### 6.5 Explanation chain (output for users)
Because every score keeps its `item_id` and `need_refs`, the explanation is a verifiable chain:
> **N3** "orders recorded automatically" → needs **spreadsheet_automation** → Dimas has evidence in **I2** (catering order system, 2025) and **I4** (laundry stock dashboard, 2026).

And it openly shows when one item supports several facets:
> Project **E1** (catering order system, 2025) shows Dimas **can** build spreadsheet automation, **has** designed an order log and trained a business owner, and **is used to** micro F&B businesses.

Per-dimension breakdown shown to users, e.g. *"Skill 0.9 · Responsibility 0.8 · Context 0.6 · Goal fit 0.85"*.

---

## 7. Data model, indexing and retrieval

### 7.1 Shared skill taxonomy (Stage B)
- Every skill on both sides maps to one taxonomy ID ("React", "ReactJS", "React.js" → one ID).
- Reference taxonomy: **ESCO** (European Commission); its API is used to build job matching, skills intelligence and career guidance apps. Source: https://esco.ec.europa.eu/en/use-esco/use-esco-services-api . ESCO targets Europe → for the hackathon build an **internal taxonomy of ~40–80 tech skills relevant to UMKM**, hierarchy inspired by ESCO (**Proposed**).
- Mapping technique: embed the phrase, retrieve top-5 nearest taxonomy entries, let an LLM pick (similarity retriever + LLM re-ranker). Source: *LLMs as Batteries-Included Zero-Shot ESCO Skills Matchers* — https://arxiv.org/abs/2307.03539

### 7.2 Embeddings
- Foundation: Sentence-BERT — semantically meaningful sentence embeddings comparable with cosine similarity; reduced finding the most similar pair from 65 hours (BERT) to ~5 seconds. Source: https://arxiv.org/abs/1908.10084
- Indonesian requires multilingual models. Gemini Embedding was evaluated on MMTEB (100+ tasks, 250+ languages). Source: https://arxiv.org/abs/2503.07891
- Use **different task types** for queries and corpus: UMKM needs/responsibilities/opportunity → `RETRIEVAL_QUERY`; volunteer items → `RETRIEVAL_DOCUMENT`. Source: https://docs.cloud.google.com/vertex-ai/docs/generative-ai/embeddings/task-types
- Vector size is configurable via `outputDimensionality`; `gemini-embedding-001` accepts one input text per request. Source: https://docs.cloud.google.com/vertex-ai/docs/generative-ai/model-reference/text
- Model/stack choice (Gemini) is **Proposed** (fits the GDGoC context), not mandatory.

### 7.3 Storage (Postgres + pgvector)
pgvector stores vectors with the rest of the data; supports exact/approximate nearest-neighbour search and cosine distance. Source: https://github.com/pgvector/pgvector

Proposed tables (illustrative, dimension 768 as an example):

```sql
-- Volunteer side
volunteers            (volunteer_id, name, city, mode, hours_per_week, languages[], is_active, ...)
volunteer_skills      (volunteer_id, skill_id, proficiency, status /* evidenced|claimed */, evidence_item_ids[])
volunteer_items       (item_id, volunteer_id, type /* experience|portfolio|certificate */, title, text, year, role, evidence_quote)
item_responsibilities (resp_id, item_id, text_tool_agnostic, embedding vector(768))
item_context          (item_id, domain, org_scale, end_user, constraints[], context_embedding vector(768))
volunteer_goals       (volunteer_id, target_role, skills_to_learn[], domains_of_interest[], motives[], goal_embedding vector(768))

-- UMKM side
projects              (project_id, umkm_id, description, needs_raw, project_type, team_size, status)
atomic_needs          (need_id, project_id, text, origin)
project_skills        (project_id, role_id, skill_id, priority /* must_have|nice_to_have */, need_refs[], reason)
roles                 (role_id, project_id, name)
role_responsibilities (resp_id, role_id, text_tool_agnostic, need_refs[], embedding vector(768))
project_context       (project_id, domain, scale, end_user, constraints[], context_embedding vector(768))
opportunity_profile   (project_id, skills_exercised[], domain, impact_statement, outputs[], recognition, opportunity_embedding vector(768))

-- Feedback
match_events          (event_id, project_id, role_id, volunteer_id, event /* shown|clicked|invited|accepted|declined|completed|rated */, value, ts)
```

Rule: a facet's vectors are only searched against its paired facet (responsibilities ↔ item_responsibilities; context ↔ item_context; opportunity ↔ volunteer_goals).

### 7.4 Stage D — hard-constraint filter and gate
```sql
SELECT v.volunteer_id FROM volunteers v
WHERE v.is_active = true
  AND (v.mode = 'remote' OR v.city = :umkm_city)
  AND v.hours_per_week >= :hours_needed * 0.5   -- tolerance; soft-scored later
  AND :lang = ANY(v.languages);
```
- Runs **before** expensive steps (LLM) and prevents impossible recommendations.
- **Gate:** drop candidates whose must-have skill coverage < 0.5 (**Proposed** threshold). Reason: weighted sum is compensatory; without a gate, perfect context fit could compensate for missing core skills.

### 7.5 Stage E — hybrid retrieval per role
- Lexical (BM25) and semantic retrievers are complementary: BM25 is strong on exact terms ("WooCommerce", "Midtrans"); vectors capture meaning ("toko online" ≈ "e-commerce"). Source: Elastic — https://www.elastic.co/blog/improving-information-retrieval-elastic-stack-hybrid
- Three ranked lists: (1) structured skill match via SQL on `volunteer_skills`; (2) vector search on item vectors aggregated per volunteer with **MaxP**; (3) BM25 on item text.
- **Reciprocal Rank Fusion:** BM25 scores are unbounded while cosine is in [-1, 1], so raw scores cannot be summed (source: https://arxiv.org/abs/2601.20131). RRF uses ranks: `RRF(d) = Σ_r 1 / (k + rank_r(d))`, `k = 60`. Example: rank 3 in BM25 and rank 7 in dense → 1/63 + 1/67 ≈ **0.0308**. Source: https://arxiv.org/abs/2606.24937
- Keep ~**top-30** candidates for scoring (**Proposed**).
- Note: MaxP is the simplest aggregation; PARADE reports that learned aggregation of passage signals can outperform max-passage, but requires a trained model. Source: https://arxiv.org/abs/2008.09093 → MaxP for the hackathon, upgrade later.

---

## 8. Scoring and aggregation

### 8.1 Four layers
| Layer | Operation | Why |
|---|---|---|
| 0 — Gate | Hard availability filter + must-have coverage ≥ 0.5 | Non-compensatory requirements must not be offset by other facets |
| 1 — Facet scores | Each pair scored separately in [0, 1] (§6.3) | Different facets need different computations |
| 2 — Within-direction | `S_uv = w1·skill + w2·responsibility + w3·context + w4·availability`; `S_vu = goal fit` | Weighted sum (Simple Additive Weighting) is decomposable → explanations ("0.68 = skill 0.30 + responsibility 0.17 + ...") |
| 3 — Across directions | `H = 2·S_uv·S_vu / (S_uv + S_vu)` (harmonic mean) | A match only succeeds if both sides fit; harmonic mean is low if either side is low and 0 if either is 0 (arithmetic mean of 1.0 and 0.0 = 0.5, which is wrong). No weights/EWM here, to avoid re-introducing compensation between sides |

EWM is applied only at **Layer 2 for S_uv** (S_vu has one feature).

### 8.2 Historical v0 example (shows the harmonic-mean effect) — *illustrative*
v0 scoring (superseded): `S_uv = 0.5·coverage + 0.3·whole-portfolio cosine + 0.2·availability`, coverage = 0.7·must + 0.3·nice (binary).

| | Relevant skills | Coverage | Portfolio | Avail. | S_uv | S_vu | **H** |
|---|---|---|---|---|---|---|---|
| A | Web dev, SEO | 0.383 | 0.71 | 1.0 | 0.605 | 0.9 | **0.723** |
| B | Web dev (WooCommerce), WA integration, Google Sheets | 0.700 | 0.82 | 0.6 | 0.716 | 0.5 | 0.589 |
| C | Spreadsheet, product photo | 0.383 | 0.55 | 1.0 | 0.557 | 0.8 | 0.657 |

B fits best on skills but has low interest in F&B (0.5) → A ranks first because both sides are balanced. A's gaps (WA integration, spreadsheet) motivated **team recommendation** (e.g. A + C).

### 8.3 Weighting with EWM (Entropy Weight Method)
**Idea:** EWM measures value dispersion; greater dispersion = greater differentiation = more information = higher weight. Source: Zhu, Tian & Yan (2020), *Effectiveness of Entropy Weight Method in Decision-Making* — https://doi.org/10.1155/2020/3564835

**Applied per project/role query** on the retrieved candidates (e.g. top-30) → weights can differ per project.

**Steps** (m candidates, n benefit-type criteria in [0, 1]):
1. Decision matrix X (m × n).
2. Proportion normalization: `p_ij = x_ij / Σ_i x_ij`.
3. Entropy: `e_j = −(1 / ln m) · Σ_i p_ij · ln p_ij` (with `0·ln 0 = 0`). Dividing by ln m bounds e_j to [0, 1]: if all candidates are equal, p_ij = 1/m, Σ p ln p = −ln m, so e_j = 1 (no discriminating information).
4. Diversification: `d_j = 1 − e_j`.
5. Weight: `w_j = d_j / Σ_j d_j`.

*Illustrative* decision matrix (5 candidates after the gate; values invented, arithmetic executed in Python):

| | Skill | Responsibility | Context | Availability | Goal fit (S_vu) |
|---|---|---|---|---|---|
| A | 0.38 | 0.60 | 0.70 | 1.00 | 0.90 |
| B | 0.70 | 0.75 | 0.55 | 0.90 | 0.50 |
| C | 0.38 | 0.80 | 0.85 | 1.00 | 0.85 |
| D | 0.85 | 0.50 | 0.40 | 0.95 | 0.40 |
| E | 0.55 | 0.65 | 0.60 | 1.00 | 0.70 |

EWM results (proportion normalization, m = 5, ln 5 ≈ 1.609):

| | Skill | Responsibility | Context | Availability |
|---|---|---|---|---|
| Entropy e_j | 0.9684 | 0.9917 | 0.9815 | 0.9995 |
| d_j | 0.0316 | 0.0083 | 0.0185 | 0.0005 |
| **EWM weight** | **0.537** | **0.140** | **0.314** | **0.009** |

Reading: skill has the widest spread (0.38–0.85) → largest weight; availability is nearly uniform (0.90–1.00) → weight ≈ 0. Mathematically sound: a criterion equal for all candidates cannot change the ranking, whatever its weight.

### 8.4 EWM limitations (must be stated in any proposal)
1. **Dispersion ≠ importance.** Zhu et al. (2020) conclude the rationality of EWM in decision-making is questionable and that it cannot correctly reflect index importance, possibly distorting decisions (https://doi.org/10.1155/2020/3564835). In SOKONGIN: a noisy embedding-based facet with wide spread would get a large weight — EWM cannot tell information from noise.
2. **Sensitive to normalization.** Two EWM variants exist in the literature (https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11120506/). Same data, min-max before proportion:

| | Skill | Responsibility | Context | Availability |
|---|---|---|---|---|
| EWM (proportion) | 0.537 | 0.140 | 0.314 | **0.009** |
| EWM (min-max) | 0.403 | 0.209 | 0.211 | **0.177** |

   Min-max stretched the tiny 0.90 vs 1.00 gap to 0 vs 1 → availability weight ×~20. **Decision: use proportion normalization** (features are already on a meaningful 0–1 scale).
3. **Unstable with few candidates.** With < ~10 candidates, use subjective weights only (**Proposed** threshold).
4. **Ignores inter-criteria correlation** → see CRITIC (§8.6).

### 8.5 Combined subjective + EWM weights (current design)
- Combining subjective and objective weights is standard practice, e.g. AHP-entropy (Al-Aomar, 2010 — https://repository.adu.ac.ae/items/a61b71af-1ff3-4420-abba-fc841f836c49 ; Chen, 2020, Entropy-AHP weighted TOPSIS — https://pmc.ncbi.nlm.nih.gov/articles/PMC7516705). AHP is goal/policy-driven, entropy is preference-free/data-driven; they are complementary (https://arxiv.org/abs/2511.00439).
- Formula: `w_j = α · w_subjective_j + (1 − α) · w_EWM_j`, **α = 0.5** starting point (**Proposed**).
- Subjective weights: set by the team with mentors who understand UMKM (direct rating; AHP if more formality is needed). Example: skill 0.40, responsibility 0.30, context 0.20, availability 0.10 (**Proposed**).

| | Skill | Responsibility | Context | Availability |
|---|---|---|---|---|
| Subjective | 0.400 | 0.300 | 0.200 | 0.100 |
| EWM | 0.537 | 0.140 | 0.314 | 0.009 |
| **Combined (α = 0.5)** | **0.4685** | **0.220** | **0.257** | **0.0545** |

Final result with combined weights (*illustrative*):

| Candidate | S_uv | S_vu | **H** | Rank |
|---|---|---|---|---|
| C | 0.627 | 0.85 | **0.722** | 1 |
| A | 0.544 | 0.90 | **0.679** | 2 |
| E | 0.609 | 0.70 | **0.652** | 3 |
| B | 0.683 | 0.50 | **0.578** | 4 |
| D | 0.663 | 0.40 | **0.499** | 5 |

Honest finding: the ranking (C, A, E, B, D) was **identical** under subjective-only, EWM-only and combined weights, because the harmonic mean with goal fit dominates and S_uv differences were small. Weighting matters most when candidates are close. Possible proposal argument: "the system is not fragile to the weighting choice" — **must be re-tested on real data**.

### 8.6 CRITIC as fallback when facets are correlated
- CRITIC (Diakoulaki, Mavrotas & Papayannakis, 1995, Computers & Operations Research 22(7):763–770) weights criteria using each criterion's standard deviation **and** pairwise correlations, so a criterion whose information is already captured by others gets less weight. Sources: https://arxiv.org/abs/2410.05713 ; https://arxiv.org/abs/2407.09931
- Formula: min-max normalize, `C_j = σ_j · Σ_k (1 − r_jk)`, `w_j = C_j / Σ C_j`.
- Like EWM, CRITIC weights depend on the normalization method (https://arxiv.org/abs/2407.09931).
- Trigger: if pilot data shows high correlation between facet scores even after lens rules, replace EWM with CRITIC as the objective component. (In the invented matrix above, r(responsibility, context) = 0.70 — the data is invented, so the number is meaningless; it only shows how to read the check.)

---

## 9. Stage G, evaluation and feedback loop

### 9.1 Stage G — re-rank and explain
- Two-stage pattern: fast retrieval for many candidates, then a slower, more accurate re-ranker (cross-encoder) for precision. Source: https://www.sbert.net/examples/sparse_encoder/applications/retrieve_rerank (and https://www.sbert.net/examples/applications/retrieve_rerank/README.html)
- Send only the **top 5–10** to an LLM (or cross-encoder): re-order, produce reasons and skill gaps as structured JSON, following the explanation chain (§6.5).

### 9.2 Human-in-the-loop
UMKM chooses/invites; volunteer accepts/declines. All events go to `match_events`.

### 9.3 Offline evaluation — NDCG@k
- DCG sums the gain of results discounted by position; NDCG normalizes by the ideal DCG. Sources: Järvelin & Kekäläinen (2002), ACM TOIS 20(4) — https://www.fi.muni.cz/~xkohout7/Research/clanky_cizi/evaluation/p422-jarvelin.pdf ; https://en.wikipedia.org/wiki/Discounted_cumulative_gain
- Graded labels (**Proposed**): 3 = project completed, 2 = accepted, 1 = invited, 0 = ignored.

### 9.4 Two-sided evaluation
- Evaluating each side separately is insufficient; both sides' rankings jointly determine RRS effectiveness (Yang et al., *Revisiting Reciprocal Recommender Systems: Metrics, Formulation, and Method* — https://aitopics.org/tag/reciprocal%20recommender%20system).
- Most honest online metric: **mutual acceptance rate** (% of recommendations accepted by both sides).
- Derivation-quality metric: % of AI-derived skills the UMKM left unchanged (§4.7).

### 9.5 Weight-learning roadmap
1. **Hackathon (no data):** combined subjective + EWM (proportion normalization) per project; subjective-only when < ~10 candidates; CRITIC if facets correlate.
2. **After feedback data:** learn weights from outcomes (accept/decline/completion). Start with **logistic regression** (coefficients readable as weights); check multicollinearity with **VIF** (≥ 5 is a concern — https://blog.minitab.com/blog/adventures-in-statistics/what-are-the-effects-of-multicollinearity-and-when-can-i-ignore-them); Ridge regularization can suppress unstable weights (https://arxiv.org/abs/2606.16013).
3. **Large data:** learning-to-rank, e.g. **LambdaMART** (boosted-tree version of LambdaRank; an ensemble of LambdaMART rankers won Track 1 of the 2010 Yahoo! Learning to Rank Challenge). Source: Burges (2010) — https://www.microsoft.com/en-us/research/publication/from-ranknet-to-lambdarank-to-lambdamart-an-overview/
4. Also log `match_events` from day one; later add collaborative signals once interaction data exists.

---

## 10. Decision log

| # | Decision | Rationale | Status |
|---|---|---|---|
| D1 | Treat SOKONGIN as a reciprocal recommender (S_uv and S_vu) | Volunteers can decline; both sides must accept (§2.2) | Agreed direction |
| D2 | Content-based first; collaborative later | Cold start (§2.3) | Agreed direction |
| D3 | UMKM does **not** input skills; AI derives skills from needs with `need_refs` | Owner's idea; UMKM owners know problems, not technical terms (§4) | Agreed direction (owner-initiated) |
| D4 | Selective clarification step, max 2–3 questions | LLMs rarely ask on their own (§4.4) | Proposed |
| D5 | `one_off` → handover need; `long_term` → maintenance need | Cross-field enrichment (§4.3) | Proposed |
| D6 | Roles = `team_size`; each role is its own matching query → team recommendation | Covers single-volunteer skill gaps (§4.6) | Proposed |
| D7 | Volunteer skills derived from experience/portfolio/certificates with evidence; self-declared = `claimed` | Evidence-based proficiency (§5) | Agreed direction (owner confirmed question) |
| D8 | Career goals never feed skills; separate `skills_to_learn` | Wants ≠ abilities (§5.1, §6.1) | Agreed direction |
| D9 | Embed per item (not whole document), aggregate with MaxP | Single-vector dilution (§5.2) | Proposed |
| D10 | Facet-to-facet pairing (5 pairs) instead of skills-only | Owner's idea; person-job fit literature (§6) | Agreed direction (owner-initiated) |
| D11 | "One item, many lenses" with tool-agnostic responsibilities; same rules on UMKM side | Prevent double counting/multicollinearity (§5.3) | Proposed |
| D12 | Shared internal taxonomy (~40–80 skills), ESCO-inspired, enum-constrained | Vocabulary mismatch; enum safety (§7.1) | Proposed |
| D13 | Postgres + pgvector; Gemini models for LLM and embeddings | Single DB for SQL + vectors; GDGoC fit (§7) | Proposed |
| D14 | Hybrid retrieval (skill SQL + vector + BM25) fused by RRF, k = 60, top-30 | Complementary retrievers; rank-based fusion (§7.5) | Proposed |
| D15 | 4-layer aggregation: gate → facet scores → weighted sum → harmonic mean | §8.1 | Proposed |
| D16 | Gate: must-have coverage ≥ 0.5 | Non-compensatory requirement | Proposed (threshold uncalibrated) |
| D17 | Weights = α·subjective + (1−α)·EWM, α = 0.5, proportion normalization | Owner asked for EWM; EWM limitations require a subjective anchor (§8.3–8.5) | Agreed direction (EWM owner-initiated); α and values Proposed |
| D18 | CRITIC replaces EWM objective part if facets correlate | EWM ignores correlation (§8.6) | Proposed |
| D19 | Proficiency = noisy-OR of role × recency (lead 0.8, contributor 0.5, half-life 2 years) | §5.5 | Proposed |
| D20 | Evaluation: NDCG@k with graded labels + mutual acceptance rate | §9 | Proposed |
| D21 | Weight learning roadmap: logistic regression → LambdaMART | §9.5 | Proposed |

---

## 11. Open questions and unverified items

| Item | Status | What to do |
|---|---|---|
| RECON (Pizzato et al., RecSys 2010) uses a harmonic mean of the two directional scores | **Not verified** by the assistant from the original paper | Check the paper before citing; harmonic mean is currently justified by its mathematical property only |
| ~100 enum values cause a 400 error in Gemini structured output | Community forum report, **not official docs** | Test with the real taxonomy size |
| Shortened VFI questions | **Not psychometrically validated** | Do not call it "VFI" in the proposal |
| All weights (0.7/0.3 coverage; 0.40/0.30/0.20/0.10 subjective; α = 0.5), thresholds (gate 0.5; < 10 candidates; 2–3 questions; top-30; top 5–10 re-rank) | **Uncalibrated design choices** | Calibrate with pilot data / NDCG |
| Proficiency parameters (0.8/0.5; half-life 2 years; weight for `claimed`) | **Uncalibrated**; `claimed` weight undecided | Decide and calibrate |
| Goal-fit sub-component weights | **Open** | Define |
| Whether facets remain correlated after lens rules | **Unknown** until pilot data | Compute correlation matrix / VIF |
| LLM derivation accuracy in Indonesian UMKM language | **Unknown**; literature mostly controlled settings | Measure % unchanged skills at U5 |
| Gemini model names/versions | Change frequently | Check current docs at implementation time |

---

## 12. Next steps (pending offers, not started)
1. Pydantic schemas: atomic needs, derived skills, roles + responsibilities, project context, opportunity profile (UMKM); item multi-lens extraction (volunteer); shared taxonomy enum.
2. Prompts for U1–U4 and V2, including lens rules and few-shot examples.
3. Python functions: proficiency (noisy-OR), EWM (proportion normalization), CRITIC, combined weights, harmonic-mean ranking (the EWM/CRITIC computations in §8 already exist as scratch scripts).
4. Draft the initial ~40–80-skill taxonomy.
5. Rule: show every draft to the owner and **ask for confirmation before writing any file**.

---

## 13. Glossary
| Term | Meaning |
|---|---|
| UMKM | Usaha Mikro, Kecil, dan Menengah (Indonesian micro, small and medium enterprises) |
| RRS | Reciprocal Recommender System — recommends people to people; both must accept |
| S_uv | Score of how well volunteer v fits UMKM u's needs (skill, responsibility, context, availability) |
| S_vu | Score of how much volunteer v would want UMKM u's project (goal fit) |
| H | Harmonic mean of S_uv and S_vu — final score |
| Atomic need | One clear problem extracted from UMKM needs (N1, N2, ...) |
| `need_refs` | Links from a derived skill/responsibility back to the atomic needs that justify it |
| Lens | One aspect extracted from an item (skill, responsibility, context) with strict content rules |
| Evidenced / claimed | Skill supported by a portfolio/experience item vs only self-declared |
| Noisy-OR | `1 − Π(1 − c_i)`: combines evidence; rises with each item, capped at 1 |
| MaxP | Document score = best passage/item score |
| BM25 | Lexical (keyword) ranking function |
| RRF | Reciprocal Rank Fusion: `Σ 1/(k + rank)`, k = 60 |
| EWM | Entropy Weight Method: weights from dispersion/information of each criterion |
| CRITIC | Criteria Importance Through Intercriteria Correlation: weights from std. dev. and correlation |
| AHP | Analytic Hierarchy Process: subjective pairwise-comparison weighting |
| SAW | Simple Additive Weighting (weighted sum) |
| NDCG@k | Normalized Discounted Cumulative Gain at rank k |
| VIF | Variance Inflation Factor (multicollinearity check) |
| VFI | Volunteer Functions Inventory (Clary et al., 1998) |
| LambdaMART | Boosted-tree learning-to-rank algorithm |

---

## 14. References
- Palomares et al. — Reciprocal Recommender Systems survey: https://arxiv.org/abs/2007.16120
- Yang et al. — Revisiting Reciprocal Recommender Systems: Metrics, Formulation, and Method: https://aitopics.org/tag/reciprocal%20recommender%20system
- Pizzato et al. (2010) — RECON: A reciprocal recommender for online dating, RecSys 2010 (cited via https://link.springer.com/chapter/10.1007/978-1-0716-2197-4_11 ; harmonic-mean claim unverified)
- A challenge-based survey of e-recruitment recommendation systems: https://arxiv.org/abs/2209.05112
- Gemini API structured outputs: https://ai.google.dev/gemini-api/docs/structured-output
- Improving Structured Outputs in the Gemini API (blog): https://blog.google/technology/developers/gemini-api-structured-outputs/
- Vertex AI controlled generation, enum sample: https://cloud.google.com/vertex-ai/generative-ai/docs/samples/generativeaionvertexai-gemini-controlled-generation-response-schema-7
- Supported schema fields (string enums only): https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/capabilities/control-generated-output
- Forum: error with too many enums: https://discuss.ai.google.dev/t/error-with-too-many-enums-in-structured-output/86231
- ESCO API: https://esco.ec.europa.eu/en/use-esco/use-esco-services-api
- LLMs as Zero-Shot ESCO Skills Matchers: https://arxiv.org/abs/2307.03539
- Job Skill Extraction via LLM-Centric Multi-Module Framework: https://arxiv.org/abs/2604.21525
- AI Hiring with LLMs (multi-agent resume screening): https://arxiv.org/abs/2504.02870
- LLMs for Requirements Engineering: SLR: https://arxiv.org/abs/2509.11446
- Zhang et al. — Teaching LLMs to Ask Clarifying Questions (ICLR 2025): https://arxiv.org/abs/2410.13788
- CLAM — Selective Clarification for Ambiguous Questions: https://arxiv.org/abs/2212.07769
- Sentence-BERT: https://arxiv.org/abs/1908.10084
- Gemini Embedding: https://arxiv.org/abs/2503.07891
- Vertex AI Text embeddings API: https://docs.cloud.google.com/vertex-ai/docs/generative-ai/model-reference/text
- Embeddings task types: https://docs.cloud.google.com/vertex-ai/docs/generative-ai/embeddings/task-types
- pgvector: https://github.com/pgvector/pgvector
- Elastic — Hybrid retrieval (BM25 + semantic, RRF): https://www.elastic.co/blog/improving-information-retrieval-elastic-stack-hybrid
- The Hitchhiker's Guide to Agentic AI (RRF formula, k = 60): https://arxiv.org/abs/2606.24937
- Taxonomy of the Retrieval System Framework (score-scale mismatch): https://arxiv.org/abs/2601.20131
- Sentence-Transformers Retrieve & Re-Rank: https://www.sbert.net/examples/applications/retrieve_rerank/README.html
- Furnas et al. (1987) — The Vocabulary Problem: http://doi.acm.org/10.1145/32206.32212 ; https://en.wikipedia.org/wiki/Vocabulary_mismatch
- Interpretable Resume-Vacancy Matching (8 dimensions): https://arxiv.org/abs/2610.03112
- JobRec (preference vs qualification): https://arxiv.org/abs/2602.03097
- Lost in a Single Vector (DICE): https://arxiv.org/abs/2606.18781
- Dai & Callan (2019) — BERT-MaxP: https://arxiv.org/abs/1905.09217
- Pretrained Transformers for Text Ranking: https://arxiv.org/abs/2010.06467
- PARADE: https://arxiv.org/abs/2008.09093
- Beyond Chunk-Then-Embed (chunking strategies): https://arxiv.org/abs/2602.16974
- Qin et al. (2018) — APJFNN Person-Job Fit: https://arxiv.org/abs/1812.08947
- Kristof-Brown et al. (2005) — Consequences of Individuals' Fit at Work: https://doi.org/10.1111/j.1744-6570.2005.00672.x
- Clary et al. (1998) — Volunteer Functions Inventory: https://users.nber.org/~rdehejia/!@$DRM/Lecture%2009/supplemental/Clary%20et%20al.pdf ; https://en.wikipedia.org/wiki/Volunteer_Functions_Inventory
- Güntert et al. (2014), citing Finkelstein (2008): https://mycourses.aalto.fi/pluginfile.php/1350937/mod_assign/intro/Motives%20for%20event_Guntert_2014.pdf
- Zhu, Tian & Yan (2020) — Effectiveness of EWM: https://doi.org/10.1155/2020/3564835
- Impact of Normalization on Entropy-Based Weights: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11120506/
- Al-Aomar (2010) — Combined AHP-entropy method: https://repository.adu.ac.ae/items/a61b71af-1ff3-4420-abba-fc841f836c49
- Chen (2020) — Entropy-AHP weighted TOPSIS: https://pmc.ncbi.nlm.nih.gov/articles/PMC7516705
- COHERE (AHP vs entropy as complementary): https://arxiv.org/abs/2511.00439
- Diakoulaki et al. (1995) — CRITIC (described in): https://arxiv.org/abs/2410.05713 ; https://arxiv.org/abs/2407.09931
- Minitab — Multicollinearity in regression: https://support.minitab.com/en-us/minitab/help-and-how-to/statistical-modeling/regression/supporting-topics/model-assumptions/multicollinearity-in-regression/
- Minitab blog — VIF ≥ 5: https://blog.minitab.com/blog/adventures-in-statistics/what-are-the-effects-of-multicollinearity-and-when-can-i-ignore-them
- The limits of interpretability in multiple linear regression (Ridge): https://arxiv.org/abs/2606.16013
- Järvelin & Kekäläinen (2002) — Cumulated gain-based evaluation: https://www.fi.muni.cz/~xkohout7/Research/clanky_cizi/evaluation/p422-jarvelin.pdf
- Burges (2010) — From RankNet to LambdaRank to LambdaMART: https://www.microsoft.com/en-us/research/publication/from-ranknet-to-lambdarank-to-lambdamart-an-overview/
