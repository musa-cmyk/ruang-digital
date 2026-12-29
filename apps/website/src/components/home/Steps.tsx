import { Sign, type SignName } from '@/components/layout/Sign';

export function Steps({ steps }: { steps: { icon: SignName; title: string }[] }) {
  return <ol className="steps">{steps.map((step) => <li key={step.title}><span className="step-icon"><Sign name={step.icon} size={26} /></span><h3>{step.title}</h3></li>)}</ol>;
}
