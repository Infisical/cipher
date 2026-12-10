import { Donut, State, States, donutStressed, donutTypical, expiryTypical } from "./parts";

export default function Example() {
  return (
    <States>
      <State caption="empty: no certificates">
        <Donut title="By issuing CA" label="Issuing CA" items={[]} texture="remainder" />
      </State>
      <State caption="typical: neutral categories">
        <Donut
          title="By enrollment method"
          label="Enrollment method"
          items={donutTypical}
          texture="remainder"
        />
      </State>
      <State caption="typical: status tones">
        <Donut
          title="By time to expiry"
          label="Time to expiry"
          items={expiryTypical}
          texture="remainder"
        />
      </State>
      <State caption="stressed: one dominant value, ten categories, long labels">
        <Donut title="By issuing CA" label="Issuing CA" items={donutStressed} texture="remainder" />
      </State>
    </States>
  );
}
