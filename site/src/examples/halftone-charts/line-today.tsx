import { State, States, Trend, longSeries, trendEmpty, trendStressed, trendTypical } from "./parts";

export default function Example() {
  return (
    <States>
      <State caption="empty: all zero, unchanged empty state">
        <Trend data={trendEmpty} treatment="none" />
      </State>
      <State caption="typical: 30 days, sparse activity">
        <Trend data={trendTypical} treatment="none" />
      </State>
      <State caption="stressed: 6 months, four overlapping series, one dominant spike, long labels">
        <Trend data={trendStressed} series={longSeries} treatment="none" />
      </State>
    </States>
  );
}
