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
        <Weekly weeks={[0, 0, 0, 0, 0, 0, 0]} treatment="restrained" />
      </State>
      <State caption="typical: projected renewals">
        <Renewals active={31} treatment="restrained" />
      </State>
      <State caption="typical: weekly counts, last week partial">
        <Weekly weeks={quiet} treatment="restrained" />
      </State>
      <State caption="typical: key algorithms, one post-quantum">
        <Algorithms items={algorithmsTypical} treatment="restrained" />
      </State>
      <State caption="typical: within and over each limit">
        <Mandate total={31} within={[31, 22, 4]} treatment="restrained" />
      </State>
      <State caption="stressed: eight algorithms, one dominant, long label">
        <Algorithms items={algorithmsStressed} treatment="restrained" />
      </State>
      <State caption="stressed: 13 weeks, one spike">
        <Weekly weeks={spike} treatment="restrained" />
      </State>
    </States>
  );
}
