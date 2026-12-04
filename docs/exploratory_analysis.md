# Exploratory data analysis

## Question and data

The project examines how state presidential election margins change over time and how useful previous margins and changes are for predicting a state's next margin. The figures in this document describe election results; they are not forecasts and cannot establish whether a change will persist.

The source is the [MIT Election Data and Science Lab statewide presidential returns](https://doi.org/10.7910/DVN/42MVDX), stored locally as `Lab2/1976-2024-president.csv`. The file contains **4,822 rows and 15 columns**, including the District of Columbia. Each raw row is a candidate or ballot-line result, not an independent state-election observation. Excluding D.C. leaves 4,729 raw rows for the 50 states.

The processed file, `results/state_margins.csv`, contains **650 state-election observations**: one for each of 50 states in each of 13 elections, from 1976 through 2024. The processed columns include `year`, `state`, postal abbreviation, Democratic and Republican candidate vote totals, and the margin. There are no duplicate state-year combinations or missing processed margins in this output. The margin range is approximately −55.93 to +45.99 percentage points across all 650 observations.

The model data begin in 1984, once the preceding two elections exist for calculating a prior margin and swing. The initial training set has 450 state-year observations from nine target elections. Those 450 rows are **not 450 independent national election cycles**; states in the same election can move together.

## Definitions and preparation

The Democratic two-party margin is `100 × (D − R) / (D + R)`, where `D` and `R` are the candidate vote totals. A positive margin means the Democratic candidate led, while a negative margin means the Republican candidate led. Votes for other candidates are not in the denominator. Margin units are **percentage points**, not votes or probabilities.

Swing is the change in the margin between consecutive presidential elections: `current margin − previous margin`. A positive swing is toward Democrats and a negative swing is toward Republicans. It is a change in the **two-party margin**, not the change in one party's vote share; in a two-party measure the margin change is twice the change in the Democratic share. A competitive result is defined for this project as an absolute margin of **at most 5 percentage points**.

The existing analysis identifies the leading named candidate on each major-party line for each state and year, and sums that candidate's non-write-in lines. This includes additional ballot lines where candidate names match, while excluding write-in rows. Candidate-name matching assumes consistent names within a state and year; it may miss a differently spelled line. Published returns can be revised, so the analysis reflects the local file's snapshot.

## Data quality and missing values

Before excluding D.C., the raw file has **287 missing candidate names**, **623 missing detailed-party labels**, and **3 missing write-in flags**; candidate vote counts have no missing values. These counts describe raw candidate/ballot-line rows, not missing state-election margins. Some unnamed records are write-in totals, while others have party labels, so missingness should be described and inspected rather than assumed to be uniformly invalid or harmless. The separate `notes` column is empty in this file.

The processed data checks establish complete coverage of the expected state-year margins. They do not by themselves prove that every vote was assigned correctly. In particular, candidate-name matching, fusion ballot lines, and excluded write-in rows remain data-processing limitations. The main project README describes source checks for selected elections.

## 2024 distribution

The following statistics summarize **50 equally weighted states** in 2024. They are not the national popular-vote margin: each state counts once regardless of population or turnout.

| State margin statistic | Value |
|---|---:|
| Number of states | 50 |
| Mean | −6.81 points |
| Median | −4.42 points |
| Sample standard deviation | 20.45 points |
| 25th percentile | −21.87 points |
| 75th percentile | +10.12 points |
| Minimum | −46.96 points |
| Maximum | +32.77 points |
| Competitive states under the five-point rule | 8 |

In these 50 state results, **19 margins are positive and 31 are negative**. The sample standard deviation describes how dispersed the state margins are around their equally weighted mean. Percentiles use pandas' default linear interpolation; values in this document are rounded to two decimal places.

![Histogram of 2024 state presidential margins](../figures/eda_2024_margin_distribution.png)

**Figure 1.** Distribution of Democratic two-party presidential margins across the 50 states in 2024. The horizontal axis gives margin in percentage points and the vertical axis counts states. Bars below zero indicate Republican leads; bars above zero indicate Democratic leads. Source: MIT Election Data and Science Lab, processed statewide returns. **Observation:** more states fall below zero than above it. **Limitation:** every state is counted equally and the histogram does not show the number of votes or the geography within each state.

## Changes over time

![Historical margins for Pennsylvania, Georgia, and Arizona](../figures/eda_state_margin_trends.png)

**Figure 2.** Democratic two-party presidential margins in Pennsylvania, Georgia, and Arizona, 1976–2024. The horizontal axis gives election year and the vertical axis gives margin in percentage points. Line colors identify states, not parties; the dashed line marks an even two-party margin. Source: MIT Election Data and Science Lab, processed statewide returns. **Observation:** the three states have different histories, and all three moved from slightly positive margins in 2020 to negative margins in 2024. **Limitation:** these states were selected as examples and do not represent every state or establish a lasting shift.

Across all 50 states, the 2024 margin was lower than the 2020 margin. The average change was **−4.42 margin points** and the median was **−4.05 points**; changes ranged from approximately **−10.74 to −0.82 points**. Each state contributes equally to these summaries. A declining Democratic margin does not imply that every state voted Republican, nor does it establish that individual voters changed their votes. Turnout, voter composition, third-party choices, and other factors can affect aggregated results.

The 2024 observations and outcomes have already been inspected. These descriptions are retrospective and should not be presented as a new blind test. If model choices are changed in response to 2024, that election is no longer untouched for those revised choices.

## Summary output and how the numbers are calculated

`results/eda_summary.csv` contains one row for each election year. It summarizes the 50 state margins using the count, mean, median, sample standard deviation, minimum, 25th percentile, 75th percentile, maximum, and count of margins within ±5 points. The two figures use this same processed state-year file. Figure 1 groups the 2024 margins into 10-point bins from −50 through +40. Figure 2 plots the 13 margins for the three named states.

The year-by-year summary can be recreated from the existing processed data without changing the main analysis program:

```python
import pandas as pd

margins = pd.read_csv('results/state_margins.csv')
summary = margins.groupby('year')['margin'].agg(
    states='count', mean='mean', median='median',
    standard_deviation='std', minimum='min',
    q1=lambda values: values.quantile(0.25),
    q3=lambda values: values.quantile(0.75), maximum='max'
).reset_index()

close_counts = margins.assign(
    competitive=margins['margin'].abs() <= 5
).groupby('year')['competitive'].sum()
summary['competitive_states'] = summary['year'].map(close_counts)
summary.round(4).to_csv('results/eda_summary.csv', index=False)
```

The two static figures were created from `results/state_margins.csv` with Matplotlib 3.11.2. Matplotlib is an **additional, optional dependency** for recreating these PNGs and is not included in the current `requirements.txt`; the existing analysis uses Plotly for its own interactive figures. The existing `analysis.py` produces the processed margins and model outputs. It does not automatically regenerate the two static EDA figures, and a reusable figure-generation script has not been added.
