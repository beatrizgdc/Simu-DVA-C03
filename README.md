# AWS DVA-C03 Exam Simulator

A browser-based practice simulator for the **AWS Certified Developer – Associate (DVA-C03)** exam. It includes practice questions, study and exam-simulation modes, explanations, and progress saved in your browser. The project is for study purposes and is not affiliated with or endorsed by AWS.

## Project files

- [Open the simulator (`index.html`)](index.html)
- [Read the project prompt](prompt.md)
- [View the DVA-C03 exam guide](developer-associate-03.pdf)
- [Open the standalone simulator](dva-c03-simulator-standalone.html)

## Project structure

- `config/app.config.js` defines global application settings.
- `config/certifications/` contains independent settings for each certification.
- `assets/css/` contains the application stylesheet.
- `assets/js/exam-registry.js` contains the exam registry.
- `assets/js/app.js` contains the simulator application logic.
- `data/certifications/` stores question banks by provider, certification, and modality.
- `build_standalone.py` generates the standalone HTML file.

Certification settings provide exam counts, duration, domain weights, scoring rules, passing thresholds, and storage prefixes. The simulator checks each question bank against those requirements; incomplete banks are identified rather than filled with generated questions. The Warmup modality is configured as informational and has no mandatory passing threshold.

The application navigation is Home → technology → certification → practice mode → domain (for Domain Practice) → exam. Each mode and domain reads its own exam catalog and only loads banks declared for that certification. Full Exam history, Domain Practice history, and Warmup history are kept distinguishable.

To rebuild the standalone HTML after changing source files:

```bash
python3 build_standalone.py
```

## Run it on your computer

1. Clone the repository:

   ```bash
   git clone https://github.com/beatrizgdc/Simu-DVA-C03.git
   ```

2. Go into the project folder:

   ```bash
   cd Simu-DVA-C03
   ```

3. Open `index.html` in your browser. You can usually double-click the file, or use **Open File** in your browser and select it.

If opening the file directly does not work as expected, start a local web server from the project folder:

```bash
python -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000) in your browser.

## Notes

The simulator runs locally in your browser; your progress is stored in browser storage on that device. Questions and explanations are in English. Use your browser's translation feature if you prefer another language.
