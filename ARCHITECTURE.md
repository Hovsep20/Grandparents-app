# Frontend and backend architecture

```mermaid
flowchart TD
  Touch["Touch or microphone"] --> UI["React elder app"]
  UI --> Shared["Shared strings and design tokens"]
  UI --> API["Express mock API"]
  API --> Health["Simulated health response"]
```

## Planned voice flow

```mermaid
flowchart TD
  Record["Record on demand"] --> STT["Speech recognition"]
  STT --> Parse["Normalize and classify"]
  Parse --> Dialogue["Dialogue state machine"]
  Dialogue --> Output["Large text and speech"]
  STT -->|Unavailable| Fallback["Typed input or tiles"]
```

The first diagram shows the intended app boundary. The mock API health route is independent of Home, which uses local defaults.
