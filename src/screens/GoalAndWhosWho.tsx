// Shared by ChartScreen's Captain's Orders panel (#31) and PrologueScreen's
// closing beat (#32) — both surfaces state GOAL then introduce the cast via
// WHOS_WHO_ENTRIES; one markup shape so a content change is one edit, not two.

import { GOAL, WHOS_WHO_ENTRIES, WHOS_WHO_LABEL } from '../content/narrator';

export function GoalAndWhosWho() {
  return (
    <>
      <p className="goal-callout paper-card paper-card--parchment">{GOAL}</p>
      <div className="whoswho">
        <h3>{WHOS_WHO_LABEL}</h3>
        <dl>
          {WHOS_WHO_ENTRIES.map((entry) => (
            <div key={entry.name} className="whoswho-entry">
              <dt>{entry.name}</dt>
              <dd>{entry.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
