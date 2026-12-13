# Builds index.html from src/: app.html with solver.js, duo.js and gift.js inlined.
import pathlib
src = pathlib.Path(__file__).parent / 'src'
html = (src / 'app.html').read_text()
html = html.replace('/*SOLVER*/', (src / 'solver.js').read_text())
html = html.replace('/*DUO*/', (src / 'duo.js').read_text() + '\n' + (src / 'gift.js').read_text())
(pathlib.Path(__file__).parent / 'index.html').write_text(html)
