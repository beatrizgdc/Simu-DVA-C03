# AWS DVA-C03 Exam Simulator

A browser-based practice simulator for the **AWS Certified Developer – Associate (DVA-C03)** exam. It includes practice questions, study and exam-simulation modes, explanations, and progress saved in your browser. The project is for study purposes and is not affiliated with or endorsed by AWS.

## Project files

- [Open the simulator (`index.html`)](index.html)
- [Read the project prompt](prompt.md)
- [View the DVA-C03 exam guide](developer-associate-03.pdf)
- [Open the standalone simulator](dva-c03-simulator-standalone.html)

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
