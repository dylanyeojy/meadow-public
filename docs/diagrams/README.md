# Diagrams

The design diagrams for Meadow, as they appear in the final report. The use case, activity and state diagrams were drawn in Visual Paradigm Community Edition, and `meadow-diagrams.vpp` is the project file they were exported from. It also holds a few earlier drafts that the report does not use.

| File | What it shows | In the report |
| --- | --- | --- |
| [system-architecture.png](system-architecture.png) | The app, the FastAPI backend, the classifier, the safety core, Supabase and the language model, and what passes between them | Figure 3.1 |
| [entity-relationship-diagram.png](entity-relationship-diagram.png) | The five database tables and their relationships | Figure 3.2 |
| [activity-check-in-overview.jpg](activity-check-in-overview.jpg) | The daily check-in from start to response | Figure 3.3 |
| [use-case-diagram.jpg](use-case-diagram.jpg) | The use cases and the actors involved in each | Figure B.1 |
| [activity-authentication-onboarding.jpg](activity-authentication-onboarding.jpg) | F001: registering, signing in and first-time onboarding | Figure B.2 |
| [activity-daily-check-in.jpg](activity-daily-check-in.jpg) | F002: the four mood ratings and the journal entry | Figure B.3 |
| [activity-risk-assessment-response.jpg](activity-risk-assessment-response.jpg) | F003: classification, routing and the AI response | Figure B.4 |
| [activity-classification.jpg](activity-classification.jpg) | F003: splitting a long entry into 128-token chunks and combining their scores | Figure B.5 |
| [activity-response-routing.jpg](activity-response-routing.jpg) | F003: choosing the Standard, Heightened-caution or Crisis path | Figure B.6 |
| [state-safety-escalation.jpg](state-safety-escalation.jpg) | F004: the Crisis path, with and without an API key | Figure B.7 |
| [activity-memory-management.jpg](activity-memory-management.jpg) | F005: editing, archiving, restoring and deleting facts on the Memory screen | Figure B.8 |
