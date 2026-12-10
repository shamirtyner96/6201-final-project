# Swing or Shift?

**Shamir Tyner · CSCI 6201**

This project examines how state presidential margins change over time and whether past results can help predict the next election's margin. The analysis covers the 50 states and presidential elections from 1976 through 2024. Washington, D.C., is excluded.

## Research questions

1. How did states' two-party presidential margins change across elections from 1976 through 2024?
2. How accurately can a state's previous margin predict its next margin, and does adding the previous swing improve on the baseline in the 2020 validation?
3. How many competitive states did the approach selected in 2020 identify in the 2024 test?

In the title, a **swing** refers to the change in a state's two-party margin from one election to the next. A **shift** describes a broader pattern of change over time; the project does not use a formal test to establish that a shift is permanent. State-level results do not identify how individual voters changed their votes.

## Data

The input is the MIT Election Data and Science Lab's [U.S. President statewide returns](https://doi.org/10.7910/DVN/42MVDX). Place `1976-2024-president.csv` in `Lab2/`. Each input row is a candidate or ballot-line result; the analysis produces one Democratic and one Republican vote total for each state and year.

For each state and year, the script identifies the leading named candidate on each major-party ballot line, then adds votes for that same candidate on all non-write-in ballot lines. This captures fusion lines, including historical New York returns. Matching depends on the candidate's name being written consistently within that state and year. The script excludes write-in rows: in this file, Maryland's 2016 party-labeled write-ins are separate from the presidential slate totals on its [certificate of ascertainment](https://www.archives.gov/files/electoral-college/2016/ascertainment-maryland.pdf).

The file is a historical data snapshot. Published returns can be revised: for example, the file's 2020 New York totals agree with the state's [original certificate](https://www.archives.gov/files/electoral-college/2020/ascertainment-new-york.pdf), while a later [FEC compilation](https://www.fec.gov/resources/cms-content/documents/federalelections2020.pdf) reports different totals. This project reports the values in the input file.

## Run the project

From the project folder, install the dependencies and run the script:

```powershell
python -m pip install -r docs/requirements.txt
python analysis.py
```

The script reads the CSV without changing it, prints validation and model results, and writes analysis outputs and interactive charts in `results/`. The charts bundle Plotly's JavaScript, but the map's geographic basemap may require an internet connection.

## Measures and models

Let `D` and `R` be the Democratic and Republican candidate vote totals. The two-party Democratic margin is:

```text
100 × (D − R) / (D + R)
```

A positive value favors the Democratic candidate; a negative value favors the Republican candidate. A swing is the change in this margin between consecutive elections, measured in percentage points. Simple regression uses the previous margin; multiple regression also uses the previous swing. For example, predicting 2024 can use the 2020 margin and the change from 2016 to 2020. Observations start in 1984 because calculating the previous swing requires two preceding elections.

The program compares a previous-margin baseline, simple linear regression using the previous margin, and multiple linear regression using previous margin and previous swing. It trains on 1984–2016, compares mean absolute error on 2020, then retrains the selected approach through 2020 and evaluates it on 2024. Lower mean absolute error is better; its units are percentage points. Competitive states have an absolute two-party margin of at most 5 points, a project definition rather than a universal threshold.

## Results

On 2020 validation, mean absolute error was 3.96 points for the baseline, 3.50 for simple regression, and 4.64 for multiple regression. The simple regression was selected because it had the lowest validation error.

On the 2024 test, the selected regression's mean absolute error was 5.27 points, compared with 4.42 for the previous-margin baseline. The regression correctly identified 6 of 8 competitive states, while predicting 9 states as competitive. In this test, adding a regression model did not improve on the baseline's margin accuracy.

The `results/` folder contains the full margins, modeling data, predictions, and metrics. It also contains three interactive charts: `2024_margin_map.html`, `historical_margins.html`, and `predicted_vs_actual.html`.

The [exploratory analysis](docs/exploratory_analysis.md) describes the data, distributions, and historical changes. Its [year-by-year summary](results/eda_summary.csv) and two static figures—the [2024 margin distribution](figures/eda_2024_margin_distribution.png) and [selected-state trends](figures/eda_state_margin_trends.png)—are included. The [literature review](docs/literature_review.md) places the project alongside related studies.

## Explaining the code

1. `raw_data` holds the source rows. `voter_data` narrows them to rows labeled for the two major parties so the script can identify their leading named candidates.
2. `candidates[year][state][party]` remembers each candidate's name. A second loop uses those names to add the candidates' votes from all eligible ballot lines into `groupedData`.
3. `state_margins[year][state]` stores the calculated margin. The script checks the number of years and states and looks for missing or impossible margins.
4. `model_data` contains one row per state and target year, with the previous margin, previous swing, and actual margin. Separate training, validation, and test subsets preserve time order.
5. The models produce predictions. The script compares their errors, selects a model using 2020, and evaluates the selection on 2024. Finally, it saves the results and charts.

## Interpretation and limitations

The 2020 validation contains one election across 50 states, and states' errors may be correlated. The initial 450 training observations cover nine election years, not 450 independent national elections. The final test contains one later election. Historical voting patterns can change, so a model that performed well in one election may not generalize to the next. The trend charts describe changes in margins; they do not establish why state-level margins changed or whether a shift will persist. The 2024 results are a retrospective test, not a forecast for a future election. Those results have now been inspected; if they are used to change a model, 2024 can no longer serve as an untouched test of that revised model.
