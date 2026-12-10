import {
  Algorithms,
  Mandate,
  Renewals,
  State,
  States,
  Weekly,
  algorithmsStressed,
  algorithmsTypical
} from "./parts";

const quiet = [12, 30, 18, 26, 22, 34, 9];
const spike = [40, 52, 38, 61, 44, 2380, 57, 49, 66, 41, 58, 47, 12];

export default function Example() {
  return (
    <States>
      <State caption="empty: no secrets created">
        <Weekly weeks={[0, 0, 0, 0, 0, 0, 0]} treatment="fade" />
      </State>
      <State caption="typical: projected renewals">
        <Renewals active={31} treatment="fade" />
      </State>
      <State caption="typical: weekly counts, last week partial">
        <Weekly weeks={quiet} treatment="fade" />
      </State>
      <State caption="typical: key algorithms, one post-quantum">
        <Algorithms items={algorithmsTypical} treatment="fade" />
      </State>
      <State caption="typical: within and over each limit">
        <Mandate total={31} within={[31, 22, 4]} treatment="fade" />
      </State>
      <State caption="stressed: eight algorithms, one dominant, long label">
        <Algorithms items={algorithmsStressed} treatment="fade" />
      </State>
      <State caption="stressed: 13 weeks, one spike">
        <Weekly weeks={spike} treatment="fade" />
      </State>
    </States>
  );
}
