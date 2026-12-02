import ui from "./ui.module.css";

export const WORKFLOW_STEPS = [
  { n: 1, title: "About your organization" },
  { n: 2, title: "Your departments" },
  { n: 3, title: "Roles to train" },
  { n: 4, title: "Your AI experience" },
  { n: 5, title: "A few more questions (optional)" },
];

export default function WorkflowStepper({ current, completed = {} }) {
  return (
    <div className={ui.stepper}>
      {WORKFLOW_STEPS.map((item) => {
        const isOn = item.n === current;
        const done = Boolean(completed[item.n]);
        return (
          <div key={item.n} className={isOn ? ui.stepOn : ui.step}>
            <strong>
              {done ? (
                <span className={ui.stepCheck} aria-label="Completed">
                  ✓
                </span>
              ) : null}
              Step {item.n}
            </strong>
            {item.title}
          </div>
        );
      })}
    </div>
  );
}
