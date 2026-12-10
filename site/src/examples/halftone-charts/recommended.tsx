import {
  Donut,
  Mandate,
  Renewals,
  State,
  States,
  Trend,
  Weekly,
  donutStressed,
  donutTypical,
  expiryTypical,
  longSeries,
  trendStressed,
  trendTypical
} from "./parts";

export default function Example() {
  return (
    <States>
      <State caption="line: texture under the primary series only">
        <Trend data={trendTypical} treatment="primary" />
      </State>
      <State caption="line, stressed: four overlapping series">
        <Trend data={trendStressed} series={longSeries} treatment="primary" />
      </State>
      <State caption="donut: density ramp for neutral categories">
        <Donut
          title="By enrollment method"
          label="Enrollment method"
          items={donutTypical}
          texture="density"
        />
      </State>
      <State caption="donut: status tones stay solid">
        <Donut
          title="By time to expiry"
          label="Time to expiry"
          items={expiryTypical}
          texture="density"
        />
      </State>
      <State caption="donut, stressed: five steps, the rest folds into Other">
        <Donut title="By issuing CA" label="Issuing CA" items={donutStressed} texture="density" />
      </State>
      <State caption="donut, empty: halftone track">
        <Donut title="By issuing CA" label="Issuing CA" items={[]} texture="density" />
      </State>
      <State caption="bars: projections in halftone, measured value solid">
        <Renewals active={31} treatment="restrained" />
      </State>
      <State caption="bars: the partial week in halftone">
        <Weekly weeks={[12, 30, 18, 26, 22, 34, 9]} treatment="restrained" />
      </State>
      <State caption="stacked bars: the remainder in halftone">
        <Mandate total={31} within={[31, 22, 4]} treatment="restrained" />
      </State>
    </States>
  );
}
