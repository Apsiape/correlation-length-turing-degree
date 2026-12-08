# The Turing degree of a correlation length depends on the readout

Seth Douglas and Nidhal Mghirbi. Preprint, version 1.0.0, December 2026. [Archive DOI](https://doi.org/10.5281/zenodo.24967773) (all versions); version 1.0.0: [10.5281/zenodo.24967774](https://doi.org/10.5281/zenodo.24967774).

## Abstract

What can a correlation length encode when finite correlations are analytic in the interaction and computable for computable interactions and probes? For computable translation-invariant planar finite-range interactions in Dobrushin's uniqueness regime, the sharp upper Turing degree depends on the measurement. Along a fixed lattice direction, take the kth root of the absolute covariance at separation k. For a computable probe pair, one Turing jump suffices for its limit when it exists and two for its limsup; three suffice for the supremum of these limsups over finite probes. A separate fixed computable interaction realizes each degree. In the three-jump example every finite pair has limsup root strictly below the all-local supremum. For computable inputs, all the uncomputability enters in taking a limit, a limsup or a supremum of limsups. A computable convex body bounds the directional mass from below. Equality holds at a smooth interior optimum. Dobrushin's condition alone gives a two-particle threshold: in every transverse Fourier fibre of the band transfer operator the essential spectral radius is at most the squared band radius, and a positive band radius is attained in some fibre by an isolated mode that two finite probes detect. A common criterion makes the directional all-local mass computable for the attractive ordered spins, time-reflection-positive laws, zero-field ferromagnetic Potts models and linear and subgroup cluster models treated here. In these models, products of dominating correlations can be repeated along the measured column whenever their transverse displacements sum to zero. Because the convex bound is computable, every noncomputable mass exceeds it, and in full dimension such a gap requires a unique maximizing corner. For each hard material constructed here, arbitrarily small computable changes within its stated class make the all-local mass computable.

## Results

- **Theorem A.** The measurement, not the material alone, sets the Turing degree of a correlation length. At a computable interaction in the stated regime, one jump suffices for the ordinary decay root of a computable probe pair when the limit exists, two for its limsup root, and three for the supremum of limsup roots over finite probes. Each bound is sharp in a separate fixed computable material. In the three-jump material every finite pair has strictly smaller limsup root.
- **Theorem 2.1.** A fixed computable table at inverse temperature one has strictly positive rational factors, graph range at most five and Dobrushin row sum at most 5/64. Its vertical all-local mass has halting degree and is upper semicomputable only. No finite pair attains its all-local root.
- **Theorem 2.2.** In another planar material every pair of full one-site letters has an ordinary mass of halting degree. A two-site probe detects the slower decay that sets the computable all-local mass, log 16.
- **Theorem B.** A computable convex body bounds the directional mass from below, with equality at a differentiable interior optimum. Under domination, the ability to repeat every balanced finite product also gives equality. The attractive ordered spins, time-reflection-positive laws, zero-field ferromagnetic Potts models, and linear and subgroup cluster models treated here have uniformly computable roots, with root zero at infinite mass. A separate return formula computes the mass of communicating positive vertices.
- **Theorem C.** In full dimension a mass strictly above the convex bound requires a unique maximizing corner. Every noncomputable mass at a computable table exceeds the bound. In the three-jump material, successively larger probes approach the hard all-local root and no finite pair attains it.
- **Lemma A.2.** Dobrushin’s condition gives a two-particle threshold in every transverse Fourier fibre of the band transfer operator. Writing r for the centered band radius, each fibre has essential spectral radius at most r². When r > 0, some fibre has an isolated eigenvalue of modulus r and finite algebraic multiplicity that two fixed finite row probes detect.
- **Theorem 6.1.** Every full interaction ball meeting the specified finite row-presentation class contains a material with strictly positive rational Boltzmann factors and computable all-local mass. For each hard material constructed here, arbitrarily small computable changes within its stated class make the all-local mass computable. The labeled material has the eraser given in Section 7.3.
- **Theorem 7.1.** In a fixed rational planar material with observable iid instructions, two fixed single-site characters have an ordinary covariance root equal to the noncomputable all-local root. A successful history prescribes at most a linear number of labels in the lag. Under finite energy, records prescribing superlinearly many sites with subexponential multiplicity in that number contribute zero root.

Dobrushin and Shlosman proved analyticity of finite correlations in the uniqueness regime. Campanino, Ioffe and Velenik obtained an analytic directional law for Ising ferromagnets and identify Paes-Leme’s earlier weak-coupling result. Pemantle and Wilson developed the smooth-point mechanism used at an optimizing tilt. Kanter obtained incomputable correlation functions for particular classical observables. Gu, Weedbrook, Perales and Nielsen obtained undecidable ground-state correlation length in periodic Ising encodings. For positive-rate probabilistic cellular automata with a stationary Bernoulli measure, Marcovici and Taati proved exponential ergodicity. They also proved a computable inseparability result in spatial dimension at least two.

## Scope

- The interactions are planar and translation invariant, with a finite alphabet, finite range and a strict single-site Dobrushin bound.
- Where a bound asserts the existence of constants, their numerical values need not be computed. The general verifier is proved at the level of a specified table. The two-tick toy instance is the complete example.
- Whether every hard material admits an eraser and whether computable masses are dense throughout the Dobrushin region remain open.

## Archive contents

- `paper/main.pdf` is the manuscript. `paper/` also contains its LaTeX sources, both forms of the abstract, the portable builder and a plain-text description.
- `paper/programs/` contains two programs for the finite two-tick example, its complete table and a `README.txt`.
- From the archive root, verify all entries in `SHA256SUMS` with `sha256sum -c SHA256SUMS`.

## Build the paper

From `paper/`, with Python 3.9 or later and pdfLaTeX installed, run

```sh
python build.py
```

The script builds in a fresh temporary directory, rejects final warnings and box defects, and copies the PDF to `main.pdf`.

To build directly, run three passes from `paper/`:

```sh
pdflatex -no-shell-escape -interaction=nonstopmode -halt-on-error main.tex
pdflatex -no-shell-escape -interaction=nonstopmode -halt-on-error main.tex
pdflatex -no-shell-escape -interaction=nonstopmode -halt-on-error main.tex
```

## Run the programs

From the repository root, run each command with Python 3.10 or later and Node.js 18 or later installed.

```sh
python -I -B paper/programs/check_table.py
node paper/programs/check_table.js
```

Both programs read `compiler-table.json` beside the script, print its SHA-256 digest, and evaluate the finite table identities and toy return times with exact arithmetic. No theorem relies on executing either program. See [the program description](paper/programs/README.txt).

## Note on AI assistance

The language models Claude Opus 5.5, Claude Fable 5.2, GPT-6.2 Sol and GPT-6.2 Astra assisted with this work; the authors take responsibility for every claim (see "How this work was done" in the paper).

## Citation and license

Douglas, Seth, and Nidhal Mghirbi (2026). *The Turing degree of a correlation length depends on the readout*. Version 1.0.0. Zenodo. https://doi.org/10.5281/zenodo.24967774. [Citation metadata](CITATION.cff)

The paper and documentation are licensed under CC BY 4.0. The build script and the contents of `paper/programs/` are available under MIT or Apache-2.0, at your option. [Licensing details](RIGHTS.md)
