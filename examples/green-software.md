# Green Software Engineering

Notes on sustainable software practices, carbon-aware computing, and the Green Software Foundation's principles.

## What is green software?

Green software is software designed and operated to minimise its environmental impact — primarily its carbon emissions and energy consumption.

The Green Software Foundation defines three main levers:

1. **Carbon efficiency** — do more with less carbon
2. **Energy efficiency** — do more with less energy
3. **Carbon awareness** — do things when and where carbon is cheapest

## Key concepts

### Software Carbon Intensity (SCI)

The SCI score measures the carbon emissions per unit of software operation. It accounts for:

- Operational emissions (running the software)
- Embodied emissions (manufacturing the hardware)

Formula: `SCI = (E × I + M) / R`

- E = energy consumed
- I = carbon intensity of the electricity grid
- M = embodied carbon
- R = functional unit (per user, per API call, per hour)

### Carbon-aware computing

Software can shift its compute to times and places where the electricity grid is greener:

- **Temporal shifting**: run batch jobs when renewable energy is abundant
- **Spatial shifting**: route workloads to regions with lower grid carbon intensity

### Embodied carbon

The carbon emitted during the manufacture of hardware. Often overlooked but significant — the majority of a device's lifetime carbon can come from manufacture, not operation.

## Relevance to local-first software

Local-first software like Lacewing has different carbon characteristics:

- **No cloud data centre**: avoids the energy overhead of cloud infrastructure
- **Local compute**: energy comes from the user's local electricity (which may or may not be renewable)
- **Model efficiency**: smaller local models (Ollama) are more carbon-efficient than API calls to large cloud models
- **No data transfer**: eliminates the network transmission energy cost

Running a local Ollama model is typically far more carbon-efficient than API calls to hosted LLMs, particularly when the local machine uses renewable electricity.
