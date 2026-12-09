# Swing or Shift? Shamir Tyner, CSCI 6201 Lab 2
# December 1, 2026

import pandas as pd
import json
from pathlib import Path
import plotly.express as px
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

# Load the statewide returns and keep the 50 states.
project_folder = Path(__file__).resolve().parent
raw_data = pd.read_csv(project_folder / 'Lab2' / '1976-2024-president.csv')
raw_data = raw_data[raw_data['state'] != 'DISTRICT OF COLUMBIA']

# Find the rows labeled DEMOCRAT and REPUBLICAN.
filter_rows = raw_data['party_simplified'].isin(['REPUBLICAN', 'DEMOCRAT'])
voter_data = raw_data[filter_rows]

# Organize major-party votes by year, state, and party. Also identify the leading candidate for each party.
groupedData = {}
candidates = {}
for index, row in voter_data.iterrows():
    year = row['year']
    state = row['state']
    party = row['party_simplified']
    votes = row['candidatevotes']
    candidate = row['candidate']

    if year not in groupedData:
        groupedData[year] = {}
        candidates[year] = {}
    if state not in groupedData[year]:
        groupedData[year][state] = {}
        candidates[year][state] = {}
    # Filter through the data to identify the leading candidate.
    if pd.notna(candidate): 
        if party not in candidates[year][state] or votes > candidates[year][state][party]['votes']:
            candidates[year][state][party] = {'name': candidate, 'votes': votes}
        elif votes == candidates[year][state][party]['votes'] and candidate != candidates[year][state][party]['name']:
            raise ValueError(f'Ambiguous candidate for {year} {state} {party}')

# Add votes for those candidates on all non-write-in party lines, including additional ballot lines such as those used in New York.
for index, row in raw_data.iterrows():
    year = row['year']
    state = row['state']
    party = row['party_simplified']
    candidate = row['candidate']
    if pd.isna(candidate) or str(row['writein']).lower() == 'true':
        continue
    if year not in candidates or state not in candidates[year]:
        continue
    for major_party in candidates[year][state]:
        if candidate == candidates[year][state][major_party]['name']:
            if major_party not in groupedData[year][state]:
                groupedData[year][state][major_party] = 0
            groupedData[year][state][major_party] += row['candidatevotes']

# Store one margin per state and year. Filters out unsuable data.
state_margins = {}
years = sorted(raw_data['year'].unique())
states = sorted(raw_data['state'].unique())
for year in years:
    state_margins[year] = {}
    for state in states:
        state_margins[year][state] = None
        if year not in groupedData or state not in groupedData[year]:
            continue
        votes = groupedData[year][state]
        if 'DEMOCRAT' not in votes or 'REPUBLICAN' not in votes:
            continue
        dem_votes = votes['DEMOCRAT']
        rep_votes = votes['REPUBLICAN']
        total = dem_votes + rep_votes
        if pd.isna(total) or total <= 0:
            continue
        dem_share = dem_votes / total * 100
        rep_share = rep_votes / total * 100
        state_margins[year][state] = dem_share - rep_share

# Print tests for data inspection.
# print('All years and states:', groupedData)
# print('Years:', groupedData.keys())
# print('All years and states margin:', state_margins)
# print('2024 Pennsylvania:', groupedData[2024]['PENNSYLVANIA'])
# print('2024 Pennsylvania margin:', round(state_margins[2024]['PENNSYLVANIA'], 2))
# print('2016 New York:', groupedData[2016]['NEW YORK'])
# print('2016 New York margin:', round(state_margins[2016]['NEW YORK'], 2))
# for year in sorted(groupedData.keys()):
#       print(year, len(groupedData[year]))

# Soley for error checking. Check that the dataset has the expected years, states, and usable margins.
if len(years) != 13 or len(states) != 50:
    raise ValueError('Expected 13 election years and 50 states. Check the CSV.')
state_codes = {}
for index, row in raw_data.iterrows():
    state_codes[row['state']] = row['state_po']

margin_rows = []
for year in years:
    for state in states:
        margin = state_margins[year][state]
        if margin is None or pd.isna(margin) or not -100 <= margin <= 100:
            raise ValueError(f'Missing or invalid margin for {year} {state}')
        margin_rows.append({'year': year, 'state': state, 'state_po': state_codes[state],
                            'dem_votes': groupedData[year][state]['DEMOCRAT'],
                            'rep_votes': groupedData[year][state]['REPUBLICAN'],
                            'margin': margin})
margin_data = pd.DataFrame(margin_rows)

# Create one prediction observation per state and target election. The inputs use the previous election margin and the swing between the two prior elections.
observations = []
for year in years:
    if year - 4 not in state_margins or year - 8 not in state_margins:
        continue
    for state in states:
        previous_margin = state_margins[year - 4][state]
        older_margin = state_margins[year - 8][state]
        observations.append({'year': year, 'state': state, 'state_po': state_codes[state],
                             'previous_margin': previous_margin,
                             'previous_swing': previous_margin - older_margin,
                             'actual_margin': state_margins[year][state]})
model_data = pd.DataFrame(observations) # Solely for error checking.
if len(model_data) != 550 or model_data.duplicated(['year', 'state']).any() or model_data.isna().any().any():
    raise ValueError('Expected 550 complete and unique prediction observations.')

# Start with earlier elections; compare models using only the 2020 validation set.
training = model_data[model_data['year'] <= 2016]
validation = model_data[model_data['year'] == 2020].copy()
test = model_data[model_data['year'] == 2024].copy()
if len(training) != 450 or len(validation) != 50 or len(test) != 50:
    raise ValueError('Unexpected test set size.')

simple_model = LinearRegression()
multiple_model = LinearRegression()
simple_model.fit(training[['previous_margin']], training['actual_margin'])
multiple_model.fit(training[['previous_margin', 'previous_swing']], training['actual_margin'])
validation['baseline'] = validation['previous_margin']
validation['simple'] = simple_model.predict(validation[['previous_margin']])
validation['multiple'] = multiple_model.predict(validation[['previous_margin', 'previous_swing']])

validation_mae = {} #Setting Mean Absolute Error. 
for model_name in ['baseline', 'simple', 'multiple']:
    validation_mae[model_name] = float(mean_absolute_error(validation['actual_margin'], validation[model_name]))

# Select by 2020 MAE, before evaluating the 2024 test set.
selected_model = min(validation_mae, key=validation_mae.get)
final_training = model_data[model_data['year'] <= 2020]
test['baseline_margin'] = test['previous_margin']
if selected_model == 'baseline':
    test['predicted_margin'] = test['baseline_margin']
elif selected_model == 'simple':
    final_model = LinearRegression()
    final_model.fit(final_training[['previous_margin']], final_training['actual_margin'])
    test['predicted_margin'] = final_model.predict(test[['previous_margin']])
else:
    final_model = LinearRegression()
    final_model.fit(final_training[['previous_margin', 'previous_swing']], final_training['actual_margin'])
    test['predicted_margin'] = final_model.predict(test[['previous_margin', 'previous_swing']])

test['error'] = test['predicted_margin'] - test['actual_margin']
test['absolute_error'] = test['error'].abs()
test['actual_competitive'] = test['actual_margin'].abs() <= 5
test['predicted_competitive'] = test['predicted_margin'].abs() <= 5
test['baseline_competitive'] = test['baseline_margin'].abs() <= 5

# A true positive is a state both predicted and observed to be competitive.
true_positives = int((test['actual_competitive'] & test['predicted_competitive']).sum())
predicted_positives = int(test['predicted_competitive'].sum())
actual_positives = int(test['actual_competitive'].sum())
competitive_precision = true_positives / predicted_positives if predicted_positives else None
competitive_recall = true_positives / actual_positives if actual_positives else None
metrics = {
    'dataset': 'MIT Election Data and Science Lab, U.S. President 1976–2024',
    'data_years': [int(year) for year in years],
    'states': len(states), 'state_year_margins': len(margin_data),
    'model_observations': len(model_data),
    'initial_training_years': '1984–2016', 'initial_training_observations': len(training),
    'validation_year': 2020, 'validation_mae': validation_mae,
    'selection_rule': 'Lowest 2020 validation mean absolute error',
    'selected_model': selected_model, 'final_training_years': '1984–2020',
    'final_training_observations': len(final_training), 'test_year': 2024,
    'test_mae': float(mean_absolute_error(test['actual_margin'], test['predicted_margin'])),
    'test_baseline_mae': float(mean_absolute_error(test['actual_margin'], test['baseline_margin'])),
    'competitive_threshold_points': 5, 'actual_competitive': actual_positives,
    'predicted_competitive': predicted_positives, 'competitive_true_positives': true_positives,
    'competitive_precision': competitive_precision, 'competitive_recall': competitive_recall,
    'actual_competitive_states': test.loc[test['actual_competitive'], 'state'].tolist(),
    'predicted_competitive_states': test.loc[test['predicted_competitive'], 'state'].tolist(),
    'largest_errors': test.nlargest(5, 'absolute_error')[['state', 'actual_margin', 'predicted_margin', 'absolute_error']].to_dict('records')
}

# Save the underlying data, evaluation, and interactive visualizations.
results_folder = project_folder / 'results'
results_folder.mkdir(exist_ok=True)
margin_data.to_csv(results_folder / 'state_margins.csv', index=False)
model_data.to_csv(results_folder / 'modeling_data.csv', index=False)
validation.to_csv(results_folder / 'predictions_2020_validation.csv', index=False)
test.to_csv(results_folder / 'predictions_2024.csv', index=False)
with open(results_folder / 'metrics.json', 'w', encoding='utf-8') as file:
    json.dump(metrics, file, indent=2)

#2024 actual Margin Map. 
map_data = margin_data[margin_data['year'] == 2024]
margin_map = px.choropleth(map_data, locations='state_po', locationmode='USA-states',
                           scope='usa', color='margin', hover_name='state',
                           color_continuous_scale='RdBu', color_continuous_midpoint=0,
                           labels={'margin': 'D margin (points)'},
                           title='2024 presidential election: two-party Democratic margin')
margin_map.write_html(results_folder / '2024_margin_map.html', include_plotlyjs=True)

#Line graph visualization. 
selected_states = ['ARIZONA', 'GEORGIA', 'MICHIGAN', 'PENNSYLVANIA', 'WISCONSIN'] # These 5 states were chosen because they swung from '20 to '24. This is for visuaization only. 
trends = margin_data[margin_data['state'].isin(selected_states)]
trend_chart = px.line(trends, x='year', y='margin', color='state', markers=True,
                      labels={'year': 'Election year', 'margin': 'Democratic margin (points)', 'state': 'State'},
                      title='Two-party margins in five selected states, 1976–2024')
trend_chart.add_hline(y=0, line_dash='dash')
trend_chart.write_html(results_folder / 'historical_margins.html', include_plotlyjs=True)

#Linear regression chart. 
scatter = px.scatter(test, x='actual_margin', y='predicted_margin', hover_name='state',
                     labels={'actual_margin': 'Actual Democratic margin (points)',
                             'predicted_margin': 'Predicted Democratic margin (points)'},
                     title='2024: predicted versus actual state margins')
limit = max(test['actual_margin'].abs().max(), test['predicted_margin'].abs().max()) + 3
scatter.add_shape(type='line', x0=-limit, y0=-limit, x1=limit, y1=limit,
                  line={'dash': 'dash', 'color': 'gray'})
scatter.update_xaxes(range=[-limit, limit])
scatter.update_yaxes(range=[-limit, limit], scaleanchor='x', scaleratio=1)
scatter.write_html(results_folder / 'predicted_vs_actual.html', include_plotlyjs=True)

#Successful output. 
print('Election years:', [int(year) for year in years])
print('States:', len(states), '| State-year margins:', len(margin_data))
print('2020 Pennsylvania:', groupedData[2020]['PENNSYLVANIA'])
print('2024 Pennsylvania margin:', round(state_margins[2024]['PENNSYLVANIA'], 2))
print('2016 New York:', groupedData[2016]['NEW YORK'])
print('2020 validation MAE (percentage points):', {name: round(value, 2) for name, value in validation_mae.items()})
print('Selected model:', selected_model)
print('2024 selected model MAE:', round(metrics['test_mae'], 2))
print('2024 baseline MAE:', round(metrics['test_baseline_mae'], 2))
print('2024 competitive states identified:', true_positives, 'of', actual_positives)
print('Results saved in:', results_folder)
