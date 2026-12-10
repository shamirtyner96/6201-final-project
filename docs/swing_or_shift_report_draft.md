# Swing or Shift?

Shamir Tyner   
 CSCI 6201

## Abstract

This study examines changes in U.S. presidential election margins and tests whether past state results can predict the next election. MIT statewide returns for 1976–2024 were converted into Democratic two-party margins for 50 states. A previous-margin baseline and two linear regressions were trained on 1984–2016 and compared on 2020. The simple regression had the lowest validation mean absolute error (3.50 percentage points). Retrained through 2020, it had a 2024 error of 5.27 points, while the baseline had an error of 4.42 points. The findings show both the value of historical comparisons and the limits of a model evaluated on one later election.

## Introduction and research questions

Presidential margins can move sharply between elections, but a close result and a continuing partisan change are not the same thing. This project asks: How did states' two-party margins change from 1976 through 2024? How accurately did previous margins predict the next state margin, and did adding the previous swing help in 2020 validation? How many competitive states did the selected approach identify in 2024? Here, swing is an election-to-election change in margin. Shift describes a broader pattern, not a formally established permanent realignment.

## Related work

Linzer (2013) combined historical forecasts and state polls in a dynamic Bayesian model. Heidemanns et al. (2020) extended related forecasting work with state and national polling, political and economic fundamentals, and correlated state errors. Enns and Lagodny (2021) used state approval and economic conditions. These approaches use information beyond the previous results considered here. This study instead asks whether simple historical predictors improve on a repeat-the-previous-margin benchmark; the studies' results are not directly comparable because their data, outcomes, and evaluations differ.

## Data and exploratory analysis

The source is the MIT Election Data and Science Lab's statewide presidential returns (2017). The local file contains 4,822 candidate or ballot-line records and 15 columns, including the District of Columbia. After excluding D.C., the analysis creates 650 state-election observations: 50 states across 13 elections. The raw file contains 287 missing candidate names and 623 missing detailed-party labels; these are not missing state-election margins. The processed output has no missing margins or duplicate state-year pairs.

For each state and election, the program identifies the leading named Democratic and Republican candidates and sums their matching non-write-in ballot lines. It computes the Democratic two-party margin as 100 × (D - R) / (D + R), where D and R are their vote totals. Positive values favor Democrats, negative values favor Republicans, and other candidates are outside the denominator. The five-point competitiveness rule is a project definition.

Figure 1 compares three selected states rather than the full nation. Pennsylvania, Georgia, and Arizona each had a slightly positive margin in 2020 and a negative margin in 2024, but their earlier paths differ. Across all 50 equally weighted states, the average change from 2020 to 2024 was -4.42 margin points. This is not the national popular-vote change and does not identify individual voters' choices.

![Chart](../figures/eda_state_margin_trends.png)

*Figure 1. Democratic two-party presidential margins in Pennsylvania, Georgia, and Arizona, 1976–2024. Points are percentage-point margins; colors identify states. The dashed line marks an even two-party result. Source: MIT Election Data and Science Lab (2017), processed statewide returns. The selected states illustrate different histories and do not establish a lasting shift.*

## Models and evaluation

Each modeling row contains a state, target election, previous margin, previous swing, and actual target margin. The baseline repeats the previous margin. Simple linear regression uses the previous margin; multiple regression also uses the previous swing. Initial training uses 450 state-year observations from the nine target elections in 1984–2016. All 50 states in 2020 form the validation set; the lowest mean absolute error (MAE) selects the approach. The selected model is then retrained through 2020 (500 rows) and evaluated on the 50 states in 2024. This time order prevents later elections from entering the initial training data (Hyndman & Athanasopoulos, 2021).

MAE averages the absolute differences between predicted and actual margins, in percentage points; lower values are better. Table 1 shows that simple regression led validation, but its 2024 test MAE exceeded the previous-margin baseline. Multiple regression was not the selected approach for the final 2024 evaluation.

| Approach | 2020 validation MAE | 2024 test MAE |
|---|---:|---:|
| Previous-margin baseline | 3.96 | 4.42 |
| Simple regression | 3.50 | 5.27 |
| Multiple regression | 4.64 | Not selected |

*Table 1. Mean absolute error across the 50 states, in percentage points. The 2020 selection compares all three approaches; the 2024 test compares the selected simple regression with the baseline.*

![Chart](../figures/report_2024_predictions.png)

*Figure 2. Actual and predicted 2024 Democratic two-party margins for 50 states. The dashed line represents equal predicted and actual values; points above it are more Democratic than the actual outcome. Source: project predictions derived from MIT Election Data and Science Lab (2017).*

## Results and discussion

The 2020 validation MAE was 3.96 points for the baseline, 3.50 for simple regression, and 4.64 for multiple regression. Simple regression was selected by this validation result. In 2024, its MAE was 5.27 points compared with 4.42 for the baseline. Figure 2 shows that many predictions lay above the perfect-prediction line: the predicted Democratic margin was higher than the actual margin in 46 of 50 states. The average signed prediction error, calculated as predicted minus actual margin, was +5.15 points.

The selected model also identified competitive states using an absolute actual or predicted margin of at most five points. It correctly identified six of the eight actually competitive states, a recall of 75%. It predicted nine states to be competitive, so six of those nine predictions were correct, a precision of 66.7%. Correctly identifying a close state does not necessarily mean predicting its winning party correctly.

The 2024 comparison is a retrospective held-out evaluation under the recorded selection procedure, not a real-time future forecast. Its result illustrates the value of a straightforward baseline: a regression that performed better in one validation election did not necessarily improve on repeating the last margin in the next election. Although the 2024 decline in Democratic margins offers descriptive context for the positive errors, these data do not determine a cause.

## Limitations and conclusion

The evaluation has one validation election and one final test election. The 450 initial training rows represent only nine target elections; state errors within the same election can be correlated. Older elections may be less representative of present conditions. Candidate-name matching may miss differently spelled ballot lines, and excluding write-ins and using a particular published data snapshot can affect totals. The selected-state trend figure does not represent every state.

Statewide totals also cannot show whether particular people switched votes or whether changes arose from turnout or composition; Hill's (2017) Florida precinct-level research illustrates the distinction between electoral change and its possible sources. The 2024 outcome has already been inspected: if a model is revised using those results, that year is not an untouched test of the revised model. Overall, historical margins provide useful context, but the observed 2024 result supports a cautious conclusion about predictive accuracy and does not establish a permanent shift.

## References

Enns, P. K., & Lagodny, J. (2021). Forecasting the 2020 Electoral College winner: The state presidential approval/state economy model. PS: Political Science & Politics, 54(1), 81–85. https://doi.org/10.1017/S1049096520001407

Heidemanns, M., Gelman, A., & Morris, G. E. (2020). An updated dynamic Bayesian forecasting model for the U.S. presidential election. Harvard Data Science Review, 2(4). https://doi.org/10.1162/99608f92.fc62f1e1

Hill, S. J. (2017). Changing votes or changing voters? How candidates and election context swing voters and mobilize the base. Electoral Studies, 48, 131–148. https://doi.org/10.1016/j.electstud.2017.06.001

Hyndman, R. J., & Athanasopoulos, G. (2021). Forecasting: Principles and practice (3rd ed.). OTexts. https://otexts.com/fpp3/

Linzer, D. A. (2013). Dynamic Bayesian forecasting of presidential elections in the states. Journal of the American Statistical Association, 108(501), 124–134. https://doi.org/10.1080/01621459.2012.737735

MIT Election Data and Science Lab. (2017). U.S. President 1976–2024 [Data set]. Harvard Dataverse. https://doi.org/10.7910/DVN/42MVDX
