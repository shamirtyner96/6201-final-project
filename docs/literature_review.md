# Literature review

## State-level forecasting and electoral change

Presidential election forecasting often combines the persistence of past voting patterns with information that becomes available during a campaign. Linzer (2013) developed a dynamic Bayesian model that joined historical forecasts with state opinion polls. The model shared information across states and over time and estimated uncertainty around election outcomes. Building on that work, Heidemanns et al. (2020) combined state and national polling with political and economic fundamentals, such as presidential approval and economic growth. Their model also accounted for relationships among states and sources of polling error. Together, these studies show that earlier election results can form part of a forecast, while polling and other information may improve what is known closer to an election.

Other researchers have considered state-level information beyond election returns. Enns and Lagodny (2021) modeled two-party Democratic vote share using state presidential approval and state economic conditions. Their work and the polling-based models address a related forecasting problem, but they use information not included in this project. *Swing or Shift?* instead asks how far a simpler comparison based on previous state margins and the previous swing can go. It compares a previous-margin baseline, a regression using the previous margin, and a regression using both the previous margin and swing. The approach is intentionally narrower than those prior models and does not estimate a candidate's probability of winning.

The project measures each outcome as the Democratic candidate's two-party margin: the Democratic share minus the Republican share among votes for those two candidates. A margin and a vote share are different quantities. For example, a Democratic two-party share of 51% corresponds to a Democratic margin of +2 percentage points. Published forecast errors cannot be compared directly unless the outcome scale, geographic scope, election years, and evaluation methods also match.

The distinction between changes in election results and changes in individual voting behavior is also important. Hill (2017) examined electoral change in Florida House, governor, and Senate races and considered both voters changing their choices and changes in who participated. That study concerns different contests from this project, but it illustrates why a change in an aggregate result does not by itself identify which voters switched parties or why. The statewide returns used here describe changes in margins; they cannot establish individual behavior, causation, or a permanent political realignment.

Evaluation must preserve the order in which information becomes available. Hyndman and Athanasopoulos (2021) explain time-series evaluation using forecasts made from earlier observations. In this project, the initial models are trained on target elections from 1984 through 2016, compared on 2020, and the selected approach is retrained through 2020 and evaluated on 2024. This preserves the temporal order for the reported comparison, but one validation election and one test election provide limited evidence of performance across future elections. State results and forecast errors may also move together, so the 50 states should not be treated as 50 independent national elections. The 2024 outcome has already been examined; models changed in response to that outcome would need a separately described evaluation and should not treat it as an untouched test.

The underlying returns are from the MIT Election Data and Science Lab (2017). This project excludes the District of Columbia, identifies the leading named major-party candidates in each state and year, combines their non-write-in ballot lines by candidate name, and calculates one two-party margin for each state-election. These choices permit a consistent historical comparison but depend on the source's candidate names and the treatment of write-in rows. The results are a retrospective analysis of the 1976–2024 file, not a forecast for a future election.

## References

Enns, P. K., & Lagodny, J. (2021). Forecasting the 2020 Electoral College winner: The state presidential approval/state economy model. *PS: Political Science & Politics, 54*(1), 81–85. https://doi.org/10.1017/S1049096520001407

Heidemanns, M., Gelman, A., & Morris, G. E. (2020). An updated dynamic Bayesian forecasting model for the U.S. presidential election. *Harvard Data Science Review, 2*(4). https://doi.org/10.1162/99608f92.fc62f1e1

Hill, S. J. (2017). Changing votes or changing voters? How candidates and election context swing voters and mobilize the base. *Electoral Studies, 48*, 131–148. https://doi.org/10.1016/j.electstud.2017.06.001

Hyndman, R. J., & Athanasopoulos, G. (2021). *Forecasting: Principles and practice* (3rd ed.). OTexts. https://otexts.com/fpp3/

Linzer, D. A. (2013). Dynamic Bayesian forecasting of presidential elections in the states. *Journal of the American Statistical Association, 108*(501), 124–134. https://doi.org/10.1080/01621459.2012.737735

MIT Election Data and Science Lab. (2017). *U.S. President 1976–2024* [Data set]. Harvard Dataverse. https://doi.org/10.7910/DVN/42MVDX
